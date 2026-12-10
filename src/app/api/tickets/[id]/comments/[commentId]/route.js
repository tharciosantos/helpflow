import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { checkRateLimit, buildRateLimitHeaders } from '@/lib/rateLimiter';
import { canDeleteComment, canViewTicket, isSameTenantScope } from '@/lib/ticketAuthorization';

// DELETE /api/tickets/[id]/comments/[commentId] - Remove um comentário
export async function DELETE(req, { params }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
  }

  const { isLimited, remaining, resetTime } = await checkRateLimit(`comment:delete:${session.user.id}`, { maxRequests: 20 });
  if (isLimited) {
    return NextResponse.json(
      { message: 'Muitas requisições. Tente novamente mais tarde.' },
      { status: 429, headers: buildRateLimitHeaders({ remaining, resetTime }) }
    );
  }

  try {
    const { id, commentId } = await params;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      select: {
        id: true,
        authorId: true,
        agentId: true,
        companyId: true,
        status: true,
      },
    });

    if (!ticket || !isSameTenantScope(session.user, ticket)) {
      return NextResponse.json({ message: 'Chamado não encontrado' }, { status: 404 });
    }

    if (!canViewTicket(session.user, ticket)) {
      return NextResponse.json({ message: 'Você não tem permissão para excluir este comentário.' }, { status: 403 });
    }

    const comment = await prisma.ticketComment.findUnique({
      where: { id: commentId },
    });

    if (!comment || comment.ticketId !== id) {
      return NextResponse.json({ message: 'Comentário não encontrado' }, { status: 404 });
    }

    if (!canDeleteComment(session.user, comment, ticket)) {
      return NextResponse.json({ message: 'Você não tem permissão para excluir este comentário.' }, { status: 403 });
    }

    await prisma.ticketComment.delete({
      where: { id: commentId },
    });

    return NextResponse.json({ message: 'Comentário excluído com sucesso' }, { status: 200 });
  } catch (error) {
    console.error('Erro ao excluir comentário:', error);
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}
