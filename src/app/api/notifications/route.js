import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  buildAccessibleNotificationWhere,
  NOTIFICATION_PAGE_LIMIT,
  partitionNotificationsByAccess,
} from "@/lib/notificationAccess";

// GET /api/notifications - lista as notificacoes do usuario logado (nao lidas primeiro)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
  }

  try {
    // AUD-42: a notificação só continua no sino enquanto o usuário ainda pode
    // abrir o chamado. Atribuir é permitido a qualquer membro da empresa (até
    // CLIENT), e a reatribuição deixa a notificação ASSIGNED antiga para trás;
    // o link "Abrir chamado →" cairia em 403. O filtro no banco aplica a mesma
    // regra de `canViewTicket`, evitando leitura ilimitada em memória.
    const accessibleWhere = buildAccessibleNotificationWhere(session.user);

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: accessibleWhere,
        // Não lidas (readAt NULL) primeiro, depois as mais recentes.
        // No Postgres, ASC coloca NULLS LAST por padrão — por isso o
        // `nulls: "first"` explícito. O cliente também reordena por
        // segurança (ver sortNotifications).
        orderBy: [{ readAt: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }],
        take: NOTIFICATION_PAGE_LIMIT,
        include: {
          ticket: {
            select: { id: true, title: true, status: true, authorId: true, agentId: true, companyId: true },
          },
        },
      }),
      prisma.notification.count({
        where: { ...accessibleWhere, readAt: null },
      }),
    ]);

    const tickets = new Map(
      notifications.filter((n) => n.ticket).map((n) => [n.ticket.id, n.ticket])
    );
    const { visible } = partitionNotificationsByAccess(
      session.user,
      notifications,
      tickets
    );

    return NextResponse.json({ notifications: visible, unreadCount }, { status: 200 });
  } catch (error) {
    console.error("Erro ao buscar notificações:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}

// PATCH /api/notifications - marca TODAS as notificações do usuário como lidas.
// O GET devolve no máximo 30 itens; o "Ler todas" precisa atingir também as
// antigas que não estão na lista (por isso o updateMany, não N requests).
export async function PATCH() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
  }

  try {
    const result = await prisma.notification.updateMany({
      where: { userId: session.user.id, readAt: null },
      data: { readAt: new Date() },
    });

    return NextResponse.json({ updated: result.count }, { status: 200 });
  } catch (error) {
    console.error("Erro ao marcar todas as notificações como lidas:", error);
    return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
  }
}
