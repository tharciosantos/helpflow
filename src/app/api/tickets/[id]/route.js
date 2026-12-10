import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { updateTicketStatusSchema, updateTicketSchema } from '@/lib/schemas';
import { parseJsonBody } from '@/lib/requestBody';
import { checkRateLimit, buildRateLimitHeaders } from '@/lib/rateLimiter';
import { buildHistoryEntries } from '@/lib/ticketHistory';
import { computeDueAt, parseDueAtInput, resolveDueAtUpdate } from '@/lib/sla';
import { resolveNotificationRecipients, buildNotificationMessage } from '@/lib/notifications';
import {
  buildAssignableMemberWhere,
  canDeleteTicket,
  canEditTicketContent,
  canViewTicket,
  getEditDenialMessage,
  getForbiddenTicketFields,
  isSameTenantScope,
} from '@/lib/ticketAuthorization';
import {
  buildOptimisticWhere,
  isUpdatedAtCurrent,
  CONFLICT_MESSAGE,
} from '@/lib/ticketConcurrency';
import { hasTicketChanges } from '@/lib/ticketChanges';

// FUNÇÃO GET
export async function GET(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
  }
  try {

    const { id } = await params;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true, email: true, image: true, role: true } },
        agent: { select: { id: true, name: true, email: true, image: true, role: true } },
        comments: {
          // Notas internas: só AGENT enxerga. CLIENT recebe apenas PUBLIC.
          where: session.user.role === 'AGENT' ? {} : { visibility: 'PUBLIC' },
          include: {
            author: { select: { id: true, name: true, email: true, image: true, role: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        histories: {
          include: {
            actor: { select: { id: true, name: true, email: true, image: true, role: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket || !isSameTenantScope(session.user, ticket)) {
      if (!ticket) console.warn(`[ticket GET] Ticket not found for id=${id}`);
      return NextResponse.json({ message: 'Chamado não encontrado' }, { status: 404 });
    }

    if (!canViewTicket(session.user, ticket)) {
      return NextResponse.json({ message: 'Não autorizado' }, { status: 403 });
    }

    return NextResponse.json(ticket, { status: 200 });
  } catch (error) {
    console.error('Erro ao buscar o ticket:', error);
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}

// FUNÇÃO PATCH - atualização parcial (status, title, description, priority)
export async function PATCH(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
  }

  const { isLimited, remaining, resetTime } = await checkRateLimit(`ticket:update:${session.user.id}`, { maxRequests: 30 });
  if (isLimited) {
    return NextResponse.json(
      { message: "Muitas requisições. Tente novamente mais tarde." },
      { status: 429, headers: buildRateLimitHeaders({ remaining, resetTime }) }
    );
  }

  const { id } = await params;

  try {
    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) {
      return NextResponse.json({ message: 'Corpo da requisição inválido.' }, { status: 400 });
    }
    const body = parsedBody.data;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket || !isSameTenantScope(session.user, ticket)) {
      return NextResponse.json({ message: 'Chamado não encontrado' }, { status: 404 });
    }

    if (!canEditTicketContent(session.user, ticket)) {
      return NextResponse.json(
        { message: getEditDenialMessage(session.user, ticket) },
        { status: 403 }
      );
    }

    const forbiddenFields = getForbiddenTicketFields(session.user, body);
    if (forbiddenFields.length > 0) {
      return NextResponse.json(
        { message: 'Apenas agentes podem alterar status, prioridade, responsável ou prazo.' },
        { status: 403 }
      );
    }

    let data;
    let validatedBody;

    if (
      body.status !== undefined &&
      body.title === undefined &&
      body.description === undefined &&
      body.priority === undefined &&
      body.agentId === undefined &&
      body.dueAt === undefined &&
      body.recalcDue === undefined
    ) {
      const validation = updateTicketStatusSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          { message: 'Dados inválidos.', errors: validation.error.flatten().fieldErrors },
          { status: 400 }
        );
      }
      validatedBody = validation.data;
      data = { status: validatedBody.status };
    } else {
      const validation = updateTicketSchema.safeParse(body);
      if (!validation.success) {
        return NextResponse.json(
          { message: 'Dados inválidos.', errors: validation.error.flatten().fieldErrors },
          { status: 400 }
        );
      }
      validatedBody = validation.data;
      data = {};
      if (validatedBody.title !== undefined) data.title = validatedBody.title;
      if (validatedBody.description !== undefined) data.description = validatedBody.description;
      if (validatedBody.status !== undefined) data.status = validatedBody.status;
      if (validatedBody.priority !== undefined) data.priority = validatedBody.priority;
      if (validatedBody.agentId !== undefined) data.agentId = validatedBody.agentId;
    }

    if (data.agentId) {
      // Ticket sem empresa só pode receber responsável sem empresa (escopo
      // legado/pessoal). Ticket com empresa não aceita usuário de outro tenant
      // nem contas PENDING/REJECTED.
      const assignedMember = await prisma.user.findFirst({
        where: buildAssignableMemberWhere(data.agentId, ticket.companyId),
        select: { id: true },
      });
      if (!assignedMember) {
        return NextResponse.json({ message: 'Membro selecionado inválido.' }, { status: 400 });
      }
    }
    // SLA - prazo e resolução derivados do estado do ticket:
    // 1) Prazo MANUAL (só AGENT): se dueAt veio no body, ele vence.
    //    null limpa o prazo; string precisa ter offset explícito (ISO).
    // 2) Se não veio manual e o agente marcou recalcDue + trocou a
    //    prioridade, recalculamos o prazo do SLA a partir de AGORA.
    // 3) Se fechou, gravamos resolvedAt; se reabriu, limpamos resolvedAt.
    const isAgentEditor = session.user.role === 'AGENT';
    // dueAt/recalcDue vêm do formulário de edição do AGENT. O CLIENT já foi
    // barrado acima pelo getForbiddenTicketFields; aqui só AGENT prossegue.
    const dueAction = resolveDueAtUpdate({
      bodyDueAt: validatedBody.dueAt,
      recalcDue: validatedBody.recalcDue,
      priority: data.priority,
      ticketPriority: ticket.priority,
    });

    if (dueAction === 'clear') {
      if (!isAgentEditor) {
        return NextResponse.json({ message: 'Não autorizado' }, { status: 403 });
      }
      data.dueAt = null;
    } else if (dueAction === 'manual') {
      if (!isAgentEditor) {
        return NextResponse.json({ message: 'Não autorizado' }, { status: 403 });
      }
      const manualDue = parseDueAtInput(validatedBody.dueAt);
      if (!manualDue) {
        return NextResponse.json(
          { message: 'Prazo inválido. Envie uma data ISO com fuso (ex.: 2026-10-20T14:30:00.000Z).' },
          { status: 400 }
        );
      }
      if (manualDue.getTime() <= Date.now()) {
        return NextResponse.json({ message: 'O prazo deve ser uma data futura.' }, { status: 400 });
      }
      data.dueAt = manualDue;
    } else if (dueAction === 'recalc') {
      if (!isAgentEditor) {
        return NextResponse.json({ message: 'Não autorizado' }, { status: 403 });
      }
      data.dueAt = computeDueAt(data.priority);
    }
    if (data.status === 'CLOSED' && ticket.status !== 'CLOSED') {
      data.resolvedAt = new Date();
    }
    if (data.status && data.status !== 'CLOSED' && ticket.status === 'CLOSED') {
      data.resolvedAt = null;
    }

    // Primeira interação de AGENT: grava uma vez e só se algo mudou de fato.
    if (isAgentEditor && !ticket.firstResponseAt) {
      const pendingChanges = buildHistoryEntries({ ticket, data, actorId: session.user.id });
      if (pendingChanges.length > 0) data.firstResponseAt = new Date();
    }


    // Update otimista: se o cliente enviou o `updatedAt` que carregou, a
    // escrita só acontece se ninguém alterou o chamado no meio do caminho.
    // Sem o campo, mantém o comportamento anterior (clientes antigos).
    const expectedUpdatedAt = validatedBody.expectedUpdatedAt;
    if (!isUpdatedAtCurrent(expectedUpdatedAt, ticket.updatedAt)) {
      return NextResponse.json(
        { message: CONFLICT_MESSAGE, current: ticket },
        { status: 409 }
      );
    }

    // PATCH sem mudança real: devolve o estado atual sem gravar. `updatedAt` é
    // @updatedAt no Prisma e o update anterior o incrementava mesmo com dados
    // idênticos — o que fazia o update otimista de quem tinha a tela aberta
    // acusar conflito (409) sem que ninguém tivesse alterado o chamado.
    if (!hasTicketChanges(ticket, data)) {
      return NextResponse.json(ticket, { status: 200 });
    }

    const updatedTicket = await prisma.$transaction(async (tx) => {
      let updated;
      try {
        updated = await tx.ticket.update({
          // Com `expectedUpdatedAt`, o Prisma levanta P2025 quando o registro
          // já não corresponde — a corrida é detectada no próprio banco.
          where: buildOptimisticWhere(id, expectedUpdatedAt),
          data,
          include: {
            author: { select: { id: true, name: true, email: true, image: true } },
            agent: { select: { id: true, name: true, email: true, image: true } },
          },
        });
      } catch (error) {
        // P2025: registro não encontrado para o `where` — aqui significa que o
        // `updatedAt` mudou entre a leitura e a escrita.
        if (error?.code === 'P2025' && expectedUpdatedAt) {
          const current = await tx.ticket.findUnique({ where: { id } });
          const conflict = new Error('CONFLICT');
          conflict.current = current;
          throw conflict;
        }
        throw error;
      }

      // Auditoria: registra diffs reais na mesma transação (atomicidade).
      const entries = buildHistoryEntries({ ticket, data, actorId: session.user.id });
      if (entries.length > 0) {
        await tx.ticketHistory.createMany({ data: entries });
      }

      // Notificacoes in-app (sino): derivadas do que REALMENTE mudou.
      const actor = { id: session.user.id, role: session.user.role };
      const notifications = [];

      // ASSIGNED: somente quando o responsavel muda para um novo valor.
      if (data.agentId !== undefined && data.agentId !== ticket.agentId) {
        const recipients = resolveNotificationRecipients({
          event: 'ASSIGNED', actor, ticket, newAgentId: data.agentId,
        });
        notifications.push(...recipients.map((userId) => ({
          userId,
          ticketId: id,
          type: 'ASSIGNED',
          message: buildNotificationMessage({
            event: 'ASSIGNED', actorName: session.user.name, ticketTitle: ticket.title,
          }),
        })));
      }

      // STATUS: somente quando o status muda.
      if (data.status !== undefined && data.status !== ticket.status) {
        const recipients = resolveNotificationRecipients({
          event: 'STATUS', actor, ticket,
        });
        notifications.push(...recipients.map((userId) => ({
          userId,
          ticketId: id,
          type: 'STATUS',
          message: buildNotificationMessage({
            event: 'STATUS', actorName: session.user.name, ticketTitle: ticket.title,
          }),
        })));
      }

      if (notifications.length > 0) {
        await tx.notification.createMany({ data: notifications });
      }

      return updated;
    });

    return NextResponse.json(updatedTicket, { status: 200 });

  } catch (error) {
    // Conflito detectado no update otimista: outra escrita venceu a corrida.
    if (error?.message === 'CONFLICT') {
      return NextResponse.json(
        { message: CONFLICT_MESSAGE, current: error.current ?? null },
        { status: 409 }
      );
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ message: 'Chamado não encontrado' }, { status: 404 });
    }
    console.error('Erro ao atualizar o ticket:', error);
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session) {
    // 401 = sem identidade (não logado)
    return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
  }

  const { isLimited, remaining, resetTime } = await checkRateLimit(`ticket:delete:${session.user.id}`, { maxRequests: 10 });
  if (isLimited) {
    return NextResponse.json(
      { message: "Muitas requisições. Tente novamente mais tarde." },
      { status: 429, headers: buildRateLimitHeaders({ remaining, resetTime }) }
    );
  }

  const { id } = await params;

  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket || !isSameTenantScope(session.user, ticket)) {
      return NextResponse.json({ message: 'Chamado não encontrado' }, { status: 404 });
    }

    if (!canDeleteTicket(session.user, ticket)) {
      return NextResponse.json({ message: 'Não autorizado a excluir este chamado' }, { status: 403 });
    }

    await prisma.ticket.delete({
      where: { id },
    });

    return new Response(null, { status: 204 });

  } catch (error) {
    console.error("Erro ao deletar o ticket:", error);
    if (error.code === 'P2025') {
      return NextResponse.json({ message: 'Chamado não encontrado para exclusão' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}
