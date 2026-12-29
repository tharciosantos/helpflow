import { LuMessageSquare, LuSend, LuTrash2, LuHistory, LuLock } from 'react-icons/lu';
import { canCommentOnTicket, canDeleteComment } from '@/lib/ticketAuthorization';
import { formatHistoryText } from '@/lib/ticketHistoryFormat';

export default function CommentsSection({
    ticket,
    comments,
    histories = [],
    agents = [],
    session,
    theme,
    commentText,
    setCommentText,
    isInternalNote,
    setIsInternalNote,
    isSubmittingComment,
    commentError,
    deletingCommentId,
    onAddComment,
    onDeleteComment,
}) {
    const isAgent = session?.user?.role === 'AGENT';
    // Mesma regra da API: o CLIENT não comenta em chamado fechado (follow-up
    // vira novo chamado). Sem isto o campo aparecia e só o envio dava 403.
    const canComment = canCommentOnTicket(session?.user, ticket);
    const actorNameMap = Object.fromEntries(
        [...(agents ?? []), ticket?.author, ticket?.agent]
            .filter(Boolean)
            .map((person) => [person.id, person.name || person.email])
    );

    const timeline = [
        ...comments.map((comment) => ({
            kind: 'comment',
            id: `comment-${comment.id}`,
            createdAt: comment.createdAt,
            comment,
        })),
        ...histories.map((entry) => ({
            kind: 'history',
            id: `history-${entry.id}`,
            createdAt: entry.createdAt,
            entry,
        })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    return (
        <div className="rounded-xl border border-border-default bg-surface p-4 sm:p-6 space-y-5 min-w-0">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-default">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg border border-border-default bg-subtle text-text-primary">
                        <LuMessageSquare size={18} />
                    </div>
                    <div>
                        <h2 className="text-base sm:text-lg font-bold tracking-tight text-text-primary">
                            Mensagens e Histórico de Atendimento
                        </h2>
                        <p className="text-xs text-text-secondary">
                            Espaço para esclarecimentos, instruções e acompanhamento da resolução.
                        </p>
                    </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-border-default bg-subtle text-text-subtle">
                    {timeline.length} {timeline.length === 1 ? 'evento' : 'eventos'}
                </span>
            </div>

            <div className="min-w-0 space-y-4">
                {timeline.length === 0 ? (
                    <div className="text-center py-8 px-4 rounded-xl border border-dashed border-border-strong bg-subtle/60 text-text-subtle">
                        <LuMessageSquare size={28} className="mx-auto mb-2 opacity-50" />
                        <p className="text-sm font-medium text-text-primary">Nenhuma mensagem registrada ainda.</p>
                        <p className="text-xs mt-1 text-text-subtle">Envie uma mensagem abaixo para registrar o andamento ou tirar dúvidas sobre o chamado.</p>
                    </div>
                ) : (
                    <div className="min-w-0 space-y-3 sm:space-y-3.5">
                        {timeline.map((item) => {
                            if (item.kind === 'history') {
                                const { entry } = item;
                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-xl px-3 py-3 sm:px-4 border border-dashed border-border-strong bg-subtle/70 text-text-subtle flex min-w-0 items-start gap-2.5"
                                    >
                                        <LuHistory size={14} className="mt-0.5 shrink-0 opacity-75" />
                                        <div className="min-w-0">
                                            <p className="text-xs leading-relaxed">
                                                <span className="font-semibold text-text-primary">
                                                    {entry.actor?.name || entry.actor?.email || 'Sistema'}
                                                </span>
                                                {' alterou '}
                                                {formatHistoryText(entry, actorNameMap)}
                                            </p>
                                            <span className="text-[11px] text-text-subtle">
                                                {new Date(entry.createdAt).toLocaleDateString('pt-BR', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </span>
                                        </div>
                                    </div>
                                );
                            }

                            const comment = item.comment;
                            const isCommentAgent = comment.author?.role === 'AGENT';
                            const isTicketCreator = comment.authorId === ticket.authorId;
                            const isInternal = comment.visibility === 'INTERNAL';
                            // Mesma regra do backend (inclui checagem de companyId),
                            // evita exibir a lixeira para AGENT de outra empresa.
                            const canDeleteThisComment = canDeleteComment(session?.user, comment, ticket);

                            return (
                                <div
                                    key={item.id}
                                    data-cy="ticket-comment-item"
                                    className={`rounded-xl p-4 border transition-colors ${
                                        isInternal
                                            ? 'bg-warning-soft border-warning-border'
                                            : isCommentAgent
                                                ? 'bg-subtle border-border-strong'
                                                : 'bg-surface border-border-default'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3 mb-2">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 border ${
                                                isCommentAgent
                                                    ? 'bg-brand text-brand-foreground border-transparent'
                                                    : 'bg-subtle text-text-primary border-border-default'
                                            }`}>
                                                {comment.author?.name ? comment.author.name.slice(0, 2).toUpperCase() : 'HF'}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-xs sm:text-sm font-semibold truncate text-text-primary">
                                                        {comment.author?.name || 'Membro da Equipe'}
                                                    </span>
                                                    {isCommentAgent ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border border-border-strong bg-surface text-text-primary">
                                                            TI / Suporte
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border border-border-default bg-subtle text-text-subtle">
                                                            Funcionário
                                                        </span>
                                                    )}
                                                    {isTicketCreator && !isCommentAgent && (
                                                        <span className="text-[10px] text-text-subtle font-medium">
                                                            (Autor)
                                                        </span>
                                                    )}
                                                    {isInternal && (
                                                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border border-warning-border bg-surface text-warning">
                                                            <LuLock size={10} />
                                                            Nota interna
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[11px] text-text-subtle">
                                                    {new Date(comment.createdAt).toLocaleDateString('pt-BR', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </span>
                                            </div>
                                        </div>

                                        {canDeleteThisComment && (
                                            <button
                                                onClick={() => onDeleteComment(comment.id)}
                                                disabled={deletingCommentId === comment.id}
                                                aria-label="Excluir mensagem"
                                                title="Excluir mensagem"
                                                data-cy="ticket-comment-delete"
                                                className="p-1.5 rounded-lg text-text-secondary hover:bg-error-soft hover:text-error transition-colors"
                                            >
                                                <LuTrash2 size={14} aria-hidden="true" />
                                            </button>
                                        )}
                                    </div>

                                    <p className="text-sm whitespace-pre-wrap leading-relaxed break-words pl-9 sm:pl-10 text-text-primary [overflow-wrap:anywhere]">
                                        {comment.content}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {!canComment ? (
                <div
                    data-cy="ticket-comment-closed"
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-border-default bg-subtle p-4 text-sm text-text-subtle"
                >
                    <LuLock size={16} className="mt-0.5 shrink-0 opacity-75" />
                    <p>
                        Este chamado está fechado e não aceita novos comentários. Se precisar de acompanhamento, abra um novo chamado.
                    </p>
                </div>
            ) : (
                <form onSubmit={onAddComment} className="pt-2">
                    <div className="p-4 rounded-xl border border-border-strong bg-surface focus-within:border-focus-ring focus-within:ring-2 focus-within:ring-focus-ring/15">
                    <label htmlFor="comment-input" className="sr-only">
                        Escreva uma mensagem ou atualização sobre o chamado
                    </label>
                    <textarea
                        id="comment-input"
                        data-cy="ticket-comment-input"
                        rows={3}
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                                e.preventDefault();
                                onAddComment();
                            }
                        }}
                        placeholder="Escreva uma mensagem, esclarecimento ou atualização sobre o chamado... (Pressione Ctrl+Enter para enviar)"
                        maxLength={2000}
                        disabled={isSubmittingComment}
                        className="w-full bg-transparent border-0 resize-y text-sm text-text-primary placeholder:text-text-secondary focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-default mt-2">
                        <div className="flex items-center gap-3">
                            <span className={`text-[11px] ${
                                commentText.length > 1800 ? 'text-warning font-medium' : 'text-text-secondary'
                            }`}>
                                {commentText.length} / 2000 caracteres
                            </span>

                            {isAgent && (
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-text-secondary cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(isInternalNote)}
                                        onChange={(e) => setIsInternalNote?.(e.target.checked)}
                                        data-cy="ticket-comment-internal"
                                        className="h-3.5 w-3.5 rounded accent-[var(--status-warning)]"
                                    />
                                    <LuLock size={11} />
                                    Nota interna (só TI)
                                </label>
                            )}
                        </div>

                        <button
                            type="submit"
                            data-cy="ticket-comment-submit"
                            disabled={isSubmittingComment || !commentText.trim()}
                            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-brand-foreground transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <LuSend size={14} />
                            {isSubmittingComment ? 'Enviando...' : 'Enviar Mensagem'}
                        </button>
                    </div>
                </div>

                {commentError && (
                    <p role="alert" className="text-xs mt-2 text-error">
                        {commentError}
                    </p>
                )}
            </form>
            )}
        </div>
    );
}
