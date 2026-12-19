import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LuTicket, LuInbox, LuUser, LuCalendar, LuCircleAlert, LuPencil, LuTrash2, LuShield } from "react-icons/lu";
import { getStatusDisplayNamePT, getStatusBadgeClasses, getPriorityBadge } from '@/lib/ticketUtils';
import { canDeleteTicket, canEditTicketContent } from '@/lib/ticketAuthorization';
import { isOverdue } from '@/lib/sla';
import { buildTicketSelectLabel } from '@/lib/focusTrap';
import { useTheme } from "./ThemeProvider";
import ConfirmDialog from "./ConfirmDialog";

/** Aviso do 409 nas ações rápidas: a escrita não foi aplicada. */
const CONFLICT_NOTICE =
  'O chamado foi alterado por outra pessoa. A lista mostra a versão atual, revise e tente novamente.';

export default function TicketList({
  tickets,
  loading,
  error,
  onTicketDeleted,
  onTicketUpdated,
  session,
  agents = [],
  hasActiveFilters = false,
}) {
  const { theme } = useTheme();
  const [deletingId, setDeletingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Item 11: cada aviso some em 4 s e o timer anterior é cancelado — uma ação
  // nova reinicia o prazo em vez de a mensagem nova herdar o do aviso antigo.
  // Os ids vivem numa ref e são limpos no desmontar.
  const feedbackTimersRef = useRef(new Map());
  const showFeedback = (setter, message) => {
    setter(message);
    const pending = feedbackTimersRef.current.get(setter);
    if (pending) clearTimeout(pending);
    if (!message) return;
    const timer = setTimeout(() => {
      feedbackTimersRef.current.delete(setter);
      setter('');
    }, 4000);
    feedbackTimersRef.current.set(setter, timer);
  };

  useEffect(() => {
    const timers = feedbackTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const handleDelete = async (ticketId) => {
    setErrorMessage('');
    setSuccessMessage('');
    setDeletingId(ticketId);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Falha ao excluir o chamado.");
      }
      const deletedTicket = tickets.find(t => t.id === ticketId);
      onTicketDeleted?.(ticketId, deletedTicket?.status);
      showFeedback(setSuccessMessage, 'Chamado excluído com sucesso.');
    } catch (err) {
      showFeedback(setErrorMessage, err.message || 'Erro ao excluir o chamado.');
    } finally {
      setDeletingId(null);
      setPendingDeleteId(null);
    }
  };

  // Ações rápidas da lista (status e responsável) usam o mesmo update
  // otimista do formulário de edição: enviam o `updatedAt` carregado e, se
  // outra pessoa alterou o chamado nesse meio-tempo, o servidor responde 409
  // em vez de a escrita sobrescrever a alteração dela em silêncio.
  //
  // O aviso é gravado AQUI, antes do `onTicketUpdated`, e não depois do retorno:
  // o pai pode atualizar a lista e remontar o TicketList, e uma mensagem
  // escrita depois disso se perdia junto com o estado do componente antigo.
  const patchTicket = async (ticket, payload, fallbackMessage) => {
    const res = await fetch(`/api/tickets/${ticket.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, expectedUpdatedAt: ticket.updatedAt }),
    });

    if (res.status === 409) {
      const data = await res.json().catch(() => ({}));
      // A escrita não foi aplicada: o select volta para o valor que veio do
      // servidor junto com o conflito, não para o que o usuário escolheu.
      showFeedback(setInfoMessage, CONFLICT_NOTICE);
      if (data.current?.id) {
        // O `current` do 409 é o registro do banco, sem as relações que a
        // lista renderiza (author/agent): preserva as que já estavam na tela.
        onTicketUpdated?.({ ...ticket, ...data.current });
      }
      return 'conflict';
    }

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || fallbackMessage);
    }

    onTicketUpdated?.(await res.json());
  };

  const handleStatusChange = async (ticket, newStatus) => {
    setErrorMessage('');
    setSuccessMessage('');
    setUpdatingId(ticket.id);
    try {
      const result = await patchTicket(ticket, { status: newStatus }, 'Falha ao atualizar o status.');
      if (result === 'conflict') return;
      setSuccessMessage('Status atualizado com sucesso.');
    } catch (err) {
      setErrorMessage(err.message || 'Erro ao atualizar o status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAgentChange = async (ticket, agentId) => {
    setErrorMessage('');
    setSuccessMessage('');
    setUpdatingId(ticket.id);
    try {
      const result = await patchTicket(ticket, { agentId: agentId || null }, 'Falha ao atribuir o chamado.');
      if (result === 'conflict') return;
      setSuccessMessage('Responsável atualizado com sucesso.');
    } catch (err) {
      setErrorMessage(err.message || 'Erro ao atribuir o chamado.');
    } finally {
      setUpdatingId(null);
    }
  };

  const STATUS_DOT = {
    OPEN: 'bg-emerald-500',
    IN_PROGRESS: 'bg-amber-500',
    CLOSED: 'bg-slate-400',
  };

  if (loading) {
    return (
      <div aria-label="Carregando chamados" aria-busy="true" className="space-y-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="animate-pulse rounded-xl border border-border-default bg-subtle p-4">
            <div className="h-5 w-2/3 rounded bg-hover" />
            <div className="mt-3 h-3 w-full rounded bg-hover" />
            <div className="mt-2 h-3 w-1/2 rounded bg-hover" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-700 dark:text-red-300">
        <LuCircleAlert size={26} className="mx-auto mb-2 text-red-500" />
        <p className="font-semibold">Erro ao carregar chamados</p>
        <p className="mt-1 text-sm opacity-90">{error}</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {errorMessage && (
          <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
            {successMessage}
          </div>
        )}
        {infoMessage && (
          <div
            role="status"
            data-cy="ticket-list-conflict"
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
          >
            {infoMessage}
          </div>
        )}

        {tickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-subtle/50 p-10 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-border-default bg-surface text-text-muted">
              <LuInbox size={22} />
            </div>
            <p className="text-sm font-medium text-text-secondary">
              {hasActiveFilters ? "Nenhum chamado encontrado para os filtros selecionados." : "Você ainda não possui chamados abertos."}
            </p>
            {!hasActiveFilters && (
              <Link href="/dashboard/tickets/new" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-text hover:underline">
                <LuTicket size={16} />
                Criar meu primeiro chamado →
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-3">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                data-cy={`ticket-card-${ticket.id}`}
                className="group relative min-w-0 rounded-xl border border-border-default bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="flex min-w-0 flex-col gap-3">
                  {/* Cabeçalho do Card */}
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-2.5">
                    <h3 className="min-w-0 flex-1 basis-48 text-sm sm:text-base font-semibold leading-snug break-words">
                      <Link
                        href={`/ticket/${ticket.id}`}
                        className="text-text-primary transition-colors hover:text-brand-text"
                      >
                        {ticket.title}
                      </Link>
                    </h3>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClasses(ticket.status, theme)}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[ticket.status] || 'bg-slate-400'}`} aria-hidden="true" />
                        {getStatusDisplayNamePT(ticket.status)}
                      </span>
                      {isOverdue(ticket) && (
                        <span
                          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300"
                          title={`Prazo expirado em ${new Date(ticket.dueAt).toLocaleString('pt-BR')}`}
                        >
                          <LuCircleAlert size={12} aria-hidden="true" />
                          Atrasado
                        </span>
                      )}
                      {(() => {
                        const badge = getPriorityBadge(ticket.priority, theme);
                        return (
                          <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${badge.classes}`}>
                            {badge.label}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Descrição */}
                  <p className="line-clamp-2 text-sm leading-relaxed text-text-secondary">
                    {ticket.description}
                  </p>

                  {/* Metadados */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border-default pt-2.5 text-xs text-text-muted [overflow-wrap:anywhere]">
                    <span className="rounded-md border border-border-default bg-subtle px-2 py-0.5 font-mono text-xs font-medium text-text-secondary">
                      #{ticket.id.slice(-6)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LuUser size={13} className="text-text-muted" />
                      <span>{ticket.author?.name || ticket.author?.email}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LuCalendar size={13} className="text-text-muted" />
                      <span>{new Date(ticket.createdAt).toLocaleDateString('pt-BR')}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 sm:ml-auto">
                      <LuShield size={13} className={ticket.agent ? 'text-brand-text' : 'text-text-muted'} />
                      <span>Resp: <strong className="font-medium text-text-secondary">{ticket.agent?.name || ticket.agent?.email || 'Não atribuído'}</strong></span>
                    </span>
                  </div>

                  {/* Ações Rápidas (Agente / Autor com permissão) */}
                  {(session?.user?.role === 'AGENT'
                    || canEditTicketContent(session?.user, ticket)
                    || canDeleteTicket(session?.user, ticket)) && (
                    <div className="flex flex-col gap-2.5 border-t border-border-default/80 pt-2.5 min-[560px]:flex-row min-[560px]:flex-wrap min-[560px]:items-center min-[560px]:justify-between">
                      <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2 min-[560px]:flex min-[560px]:flex-wrap min-[560px]:items-center min-[560px]:gap-3">
                        {session?.user?.role === 'AGENT' && (
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="shrink-0 text-xs font-medium text-text-muted">Status:</span>
                            <select
                              aria-label={buildTicketSelectLabel('status', ticket)}
                              disabled={updatingId === ticket.id}
                              value={ticket.status}
                              onChange={(e) => handleStatusChange(ticket, e.target.value)}
                              className="min-w-0 flex-1 rounded-lg border border-border-strong bg-subtle px-2 py-1.5 text-xs font-medium text-text-primary focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 min-[560px]:flex-none"
                            >
                              <option value="OPEN">Aberto</option>
                              <option value="IN_PROGRESS">Em Progresso</option>
                              <option value="CLOSED">Fechado</option>
                            </select>
                          </div>
                        )}

                        {session?.user?.role === 'AGENT' && (
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="shrink-0 text-xs font-medium text-text-muted">Responsável:</span>
                            <select
                              aria-label={buildTicketSelectLabel('agentId', ticket)}
                              disabled={updatingId === ticket.id}
                              value={ticket.agentId || ''}
                              onChange={(e) => handleAgentChange(ticket, e.target.value)}
                              className="min-w-0 flex-1 rounded-lg border border-border-strong bg-subtle px-2 py-1.5 text-xs font-medium text-text-primary focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 min-[420px]:max-w-[11rem] min-[560px]:max-w-[12rem]"
                            >
                              <option value="">Não atribuído</option>
                              {agents.map((member) => (
                                <option key={member.id} value={member.id}>
                                  {(member.name || member.email || '').slice(0, 28)}{member.role === 'AGENT' ? ' (TI)' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 min-[560px]:ml-auto">
                        {canEditTicketContent(session?.user, ticket) && (
                          <Link
                            href={`/dashboard/ticket/${ticket.id}/edit`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-text-primary transition-colors hover:border-brand-border hover:bg-hover hover:text-brand-text"
                          >
                            <LuPencil size={12} />
                            Editar
                          </Link>
                        )}
                        {canDeleteTicket(session?.user, ticket) && (
                          <button
                            onClick={() => setPendingDeleteId(ticket.id)}
                            disabled={deletingId === ticket.id}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 text-xs font-medium text-text-primary transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50"
                          >
                            <LuTrash2 size={12} />
                            {deletingId === ticket.id ? "Excluindo..." : "Excluir"}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Excluir chamado"
        description="Tem certeza que deseja excluir este chamado? Essa ação não pode ser desfeita."
        confirmLabel="Excluir"
        confirming={Boolean(pendingDeleteId && deletingId === pendingDeleteId)}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => pendingDeleteId && handleDelete(pendingDeleteId)}
      />
    </>
  );
}

