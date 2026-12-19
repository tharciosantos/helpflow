'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSession } from "next-auth/react";
import { LuPlus, LuSearch, LuLayers, LuClock, LuListFilter, LuCircleCheck, LuCopy, LuCheck, LuBuilding, LuShare2, LuCircleAlert, LuUser, LuUserCheck, LuArrowUpDown } from 'react-icons/lu';
import TicketList from "../../components/TicketList";
import { useTheme } from "../../components/ThemeProvider";
import { formatDuration } from '@/lib/metrics';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const { theme } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [summaryTotal, setSummaryTotal] = useState(0);
  const [openCount, setOpenCount] = useState(0);
  const [inProgressCount, setInProgressCount] = useState(0);
  const [closedCount, setClosedCount] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);
  const [avgResolutionMs, setAvgResolutionMs] = useState(null);
  const [avgFirstResponseMs, setAvgFirstResponseMs] = useState(null);
  const [resolvedSample, setResolvedSample] = useState(0);
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', overdue: false, mine: false, sort: 'recent' });
  const [filterVersion, setFilterVersion] = useState(0);
  const [agents, setAgents] = useState([]);
  // AUD-37: contas criadas por código de empresa que esperam decisão do AGENT.
  const [pendingUsers, setPendingUsers] = useState([]);
  const [pendingError, setPendingError] = useState('');
  const [decidingId, setDecidingId] = useState('');
  const [copiedType, setCopiedType] = useState('');
  const abortRef = useRef(null);
  const filterTimerRef = useRef(null);

  // Item 11: o "Copiado" some depois de 2,5 s. O id do timer é guardado para
  // copiar de novo reiniciar o prazo (e não sumir antes) e para ser limpo no
  // desmontar.
  const copyTimerRef = useRef(null);
  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedType(''), 2500);
  };

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);

  const fetchTickets = useCallback(async (page = 1, activeFilters = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError('');
    try {
      const { search = '', status = '', priority = '', overdue = false, mine = false, sort = 'recent' } = activeFilters;
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (overdue) params.set('overdue', 'true');
      if (mine) params.set('mine', 'true');
      if (sort === 'dueDate') params.set('sort', 'dueDate');

      const res = await fetch(`/api/tickets?${params.toString()}`, { signal: controller.signal });
      if (!res.ok) throw new Error('Falha ao carregar chamados.');

      const data = await res.json();
      setTickets(data.tickets);
      setTotalPages(data.pagination.totalPages);
      setCurrentPage(data.pagination.page);
      setTotalCount(data.pagination.total);
      setSummaryTotal(data.summary.total);
      setOpenCount(data.summary.open);
      setInProgressCount(data.summary.inProgress);
      setClosedCount(data.summary.closed);
      setOverdueCount(data.summary.overdue || 0);
      setAvgResolutionMs(data.summary.avgResolutionMs ?? null);
      setAvgFirstResponseMs(data.summary.avgFirstResponseMs ?? null);
      setResolvedSample(data.summary.resolvedSample || 0);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err.message);
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Um único fluxo de fetch: qualquer mudança em `filters` reagenda a busca.
  // O timer anterior é sempre cancelado, então trocar status/prioridade logo
  // após digitar não deixa um timeout antigo sobrescrever a lista com filtros
  // desatualizados. Busca textual tem debounce; os demais filtros são imediatos.
  useEffect(() => {
    if (status !== 'authenticated') return;
    // Cancela a requisição anterior para uma resposta velha não sobrescrever
    // a lista enquanto o novo debounce está esperando.
    abortRef.current?.abort();
    const delay = filters.search.trim() ? 350 : 0;
    filterTimerRef.current = setTimeout(() => {
      fetchTickets(1, filters);
    }, delay);
    return () => {
      if (filterTimerRef.current) clearTimeout(filterTimerRef.current);
    };
  }, [filters, filterVersion, status, session?.user?.id, fetchTickets]);

  useEffect(() => {
    if (status !== 'authenticated' || session?.user?.role !== 'AGENT') return;

    const fetchAgents = async () => {
      try {
        const response = await fetch('/api/agents');
        if (!response.ok) throw new Error('Falha ao carregar agentes.');
        setAgents(await response.json());
      } catch (err) {
        console.error(err.message);
      }
    };

    fetchAgents();
  }, [status, session?.user?.role]);

  const fetchPendingUsers = useCallback(async () => {
    try {
      const response = await fetch('/api/agents/pending');
      if (!response.ok) throw new Error('Falha ao carregar contas pendentes.');
      setPendingUsers(await response.json());
      setPendingError('');
    } catch (err) {
      setPendingError(err.message);
    }
  }, []);

  useEffect(() => {
    if (status !== 'authenticated' || session?.user?.role !== 'AGENT') return;
    fetchPendingUsers();
  }, [status, session?.user?.role, fetchPendingUsers]);

  const handleApprovalDecision = async (userId, action) => {
    setDecidingId(userId);
    setPendingError('');
    try {
      const response = await fetch(`/api/agents/pending/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (!response.ok && response.status !== 409) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || 'Falha ao registrar a decisão.');
      }
      // 409 = outra pessoa já decidiu; o filtro local reflete o estado real
      // em ambos os casos (e zera a lista, escondendo o card).
      setPendingUsers((prev) => prev.filter((user) => user.id !== userId));
      if (response.ok) fetchAgents();
    } catch (err) {
      setPendingError(err.message);
    } finally {
      setDecidingId('');
    }
  };

  const handleTicketDeleted = (deletedTicketId, deletedStatus) => {
    setTickets(prev => prev.filter(ticket => ticket.id !== deletedTicketId));
    setTotalCount(prev => Math.max(0, prev - 1));
    setSummaryTotal(prev => Math.max(0, prev - 1));
    if (deletedStatus === 'OPEN') setOpenCount(prev => Math.max(0, prev - 1));
    if (deletedStatus === 'IN_PROGRESS') setInProgressCount(prev => Math.max(0, prev - 1));
    if (deletedStatus === 'CLOSED') setClosedCount(prev => Math.max(0, prev - 1));
  };

  const handleTicketUpdated = (updatedTicket) => {
    const previousTicket = tickets.find(ticket => ticket.id === updatedTicket.id);
    if (previousTicket?.status !== updatedTicket.status) {
      if (previousTicket?.status === 'OPEN') setOpenCount(prev => Math.max(0, prev - 1));
      if (previousTicket?.status === 'IN_PROGRESS') setInProgressCount(prev => Math.max(0, prev - 1));
      if (previousTicket?.status === 'CLOSED') setClosedCount(prev => Math.max(0, prev - 1));
      if (updatedTicket.status === 'OPEN') setOpenCount(prev => prev + 1);
      if (updatedTicket.status === 'IN_PROGRESS') setInProgressCount(prev => prev + 1);
      if (updatedTicket.status === 'CLOSED') setClosedCount(prev => prev + 1);
    }
    setTickets(prev => prev.map(ticket => (ticket.id === updatedTicket.id ? updatedTicket : ticket)));
  };

  // Paginação não muda filtros: cancela um debounce pendente antes de buscar.
  const fetchPage = (page) => {
    if (filterTimerRef.current) clearTimeout(filterTimerRef.current);
    fetchTickets(page, filters);
  };

  const applyFilters = (event) => {
    event.preventDefault();
    abortRef.current?.abort();
    // Reexecuta o efeito mesmo quando os filtros não mudaram.
    setFilterVersion((version) => version + 1);
  };

  const clearFilters = () => {
    setFilters({ search: '', status: '', priority: '', overdue: false, mine: false, sort: 'recent' });
  };

  const handleToggleOverdue = () => {
    setFilters((prev) => ({ ...prev, overdue: !prev.overdue }));
  };

  const handleToggleMine = () => {
    setFilters((prev) => ({ ...prev, mine: !prev.mine }));
  };

  const handleSortChange = (value) => {
    setFilters((prev) => ({ ...prev, sort: value }));
  };

  const handleStatusFilter = (value) => {
    setFilters((prev) => ({ ...prev, status: value }));
  };

  const handlePriorityFilter = (value) => {
    setFilters((prev) => ({ ...prev, priority: value }));
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Cabeçalho / boas-vindas */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary break-words">
            Olá, {session?.user?.name || 'bem-vindo(a)'}
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Organize e acompanhe os chamados do seu suporte em um só lugar.
          </p>
        </div>

        <Link
          data-cy="dashboard-new-ticket-link"
          href="/dashboard/tickets/new"
          className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-brand-hover"
        >
          <LuPlus size={17} />
          Novo chamado
        </Link>
      </header>

      {/* Card da Empresa / Código de Convite de Funcionários (Apenas para AGENT com Empresa) */}
      {session?.user?.role === 'AGENT' && session?.user?.companyCode && (
        <div
          data-cy="company-invite-card"
          className="rounded-xl border border-brand-border bg-brand-soft p-4 min-w-0"
        >
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between min-w-0">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-brand-text">
                  <LuBuilding size={15} />
                </span>
                <h2 className="text-sm sm:text-base font-semibold text-text-primary break-words min-w-0">
                  {session.user.companyName || 'Sua Empresa'} · Painel de Atendimento
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-text-secondary">
                Compartilhe o código ou link de cadastro com seus funcionários para que eles abram chamados privados para sua equipe.
              </p>
            </div>

            <div className="flex flex-col min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center gap-2 xl:shrink-0">
              <div className="flex h-9 items-center gap-2 rounded-lg border border-brand-border bg-surface px-3 font-mono text-sm font-semibold tracking-wider text-brand-text">
                <span>{session.user.companyCode}</span>
                <button
                  type="button"
                  data-cy="copy-company-code"
                  onClick={() => handleCopy(session.user.companyCode, 'code')}
                  className="rounded-md p-1 text-text-secondary transition-colors hover:bg-hover hover:text-brand-text"
                  title="Copiar código da empresa"
                >
                  {copiedType === 'code' ? <LuCheck size={15} className="text-brand-text" /> : <LuCopy size={15} />}
                </button>
              </div>

              <button
                type="button"
                data-cy="copy-invite-link"
                onClick={() => {
                  const origin = typeof window !== 'undefined' ? window.location.origin : '';
                  handleCopy(`${origin}/register?companyCode=${session.user.companyCode}`, 'link');
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-text-primary transition-colors hover:bg-hover"
              >
                {copiedType === 'link' ? (
                  <>
                    <LuCheck size={14} className="text-brand-text" />
                    <span>Link copiado!</span>
                  </>
                ) : (
                  <>
                    <LuShare2 size={14} />
                    <span>Copiar link de convite</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contas aguardando aprovação (AUD-37) */}
      {session?.user?.role === 'AGENT' && (pendingUsers.length > 0 || pendingError) && (
        <section
          data-cy="pending-approvals-card"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 min-w-0"
        >
          <div className="flex items-center gap-2">
            <LuUserCheck size={17} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-semibold text-text-primary">
              Aguardando aprovação ({pendingUsers.length})
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-text-secondary">
            Contas criadas com o código da empresa só entram depois da sua aprovação.
          </p>
          {pendingError && (
            <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{pendingError}</p>
          )}
          <ul className="mt-3 divide-y divide-amber-500/20">
            {pendingUsers.map((user) => (
              <li key={user.id} className="flex flex-col gap-2 py-2.5 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text-primary">{user.name || user.email}</p>
                  <p className="truncate text-xs text-text-secondary">
                    {user.email}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    data-cy={`approve-user-${user.id}`}
                    onClick={() => handleApprovalDecision(user.id, 'APPROVE')}
                    disabled={decidingId === user.id}
                    className="h-8 rounded-lg bg-brand px-3 text-xs font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
                  >
                    Aprovar
                  </button>
                  <button
                    type="button"
                    data-cy={`reject-user-${user.id}`}
                    onClick={() => handleApprovalDecision(user.id, 'REJECT')}
                    disabled={decidingId === user.id}
                    className="h-8 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-text-primary transition-colors hover:bg-hover disabled:opacity-50"
                  >
                    Recusar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Barra unificada de Filtros + Atalhos */}
      <div className="rounded-xl border border-border-default bg-surface p-3.5 sm:p-4 min-w-0">
        <form onSubmit={applyFilters} className="grid gap-2.5 sm:gap-3 min-w-0 grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_160px_auto_auto] lg:items-end">
          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-text-secondary min-[420px]:col-span-2 lg:col-span-1">
            Buscar chamados
            <div className="relative min-w-0">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted">
                <LuSearch size={15} />
              </span>
              <input
                data-cy="ticket-filter-search"
                value={filters.search}
                onChange={(event) => setFilters(prev => ({ ...prev, search: event.target.value }))}
                placeholder="Título ou descrição..."
                className="h-10 sm:h-9 w-full min-w-0 rounded-lg border border-border-strong bg-subtle pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </label>

          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-text-secondary">
            Status
            <select
              data-cy="ticket-filter-status"
              value={filters.status}
              onChange={(event) => handleStatusFilter(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-border-strong bg-subtle px-3 py-2.5 sm:py-2 text-sm font-normal text-text-primary transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Todos</option>
              <option value="OPEN">Aberto</option>
              <option value="IN_PROGRESS">Em progresso</option>
              <option value="CLOSED">Fechado</option>
            </select>
          </label>

          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-text-secondary">
            Prioridade
            <select
              data-cy="ticket-filter-priority"
              value={filters.priority}
              onChange={(event) => handlePriorityFilter(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-border-strong bg-subtle px-3 py-2.5 sm:py-2 text-sm font-normal text-text-primary transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Todas</option>
              <option value="LOW">Baixa</option>
              <option value="MEDIUM">Média</option>
              <option value="HIGH">Alta</option>
              <option value="URGENT">Urgente</option>
            </select>
          </label>

          <button
            data-cy="ticket-filter-submit"
            type="submit"
            className="h-11 sm:h-9 w-full min-[420px]:w-auto rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
          >
            Filtrar
          </button>
          <button
            data-cy="ticket-filter-clear"
            type="button"
            onClick={clearFilters}
            className="h-11 sm:h-9 w-full min-[420px]:w-auto rounded-lg border border-border-strong bg-surface px-3.5 text-sm font-medium text-text-primary transition-colors hover:bg-hover"
          >
            Limpar
          </button>
        </form>

        {/* Atalhos de produtividade + ordenação por prazo */}
        <div
          data-cy="ticket-productivity-bar"
          className="mt-3 flex min-w-0 flex-col gap-2 border-t border-border-default pt-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center"
        >
          <span className="shrink-0 text-xs font-medium text-text-muted">
            Atalhos
          </span>

          <button
            type="button"
            data-cy="ticket-filter-overdue"
            onClick={handleToggleOverdue}
            aria-pressed={filters.overdue}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors min-[480px]:flex-none ${
              filters.overdue
                ? 'border-red-500 bg-red-600 text-white'
                : 'border-border-strong bg-surface text-text-primary hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400'
            }`}
          >
            <LuCircleAlert size={14} />
            Só atrasados
          </button>

          <button
            type="button"
            data-cy="ticket-filter-mine"
            onClick={handleToggleMine}
            aria-pressed={filters.mine}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors min-[480px]:flex-none ${
              filters.mine
                ? 'border-emerald-500 bg-brand text-white'
                : 'border-border-strong bg-surface text-text-primary hover:border-brand-border hover:bg-brand-soft hover:text-brand-text'
            }`}
          >
            <LuUser size={14} />
            {session?.user?.role === 'AGENT' ? 'Só meus' : 'Só os que abri'}
          </button>

          <label className="flex w-full min-[480px]:w-auto min-[480px]:ml-auto items-center gap-2 text-xs font-medium text-text-muted">
            <LuArrowUpDown size={14} />
            <span>Ordenar</span>
            <select
              data-cy="ticket-sort"
              value={filters.sort}
              onChange={(event) => handleSortChange(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-border-strong bg-subtle px-2.5 py-2 sm:py-1.5 text-xs font-medium text-text-primary transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="recent">Mais recentes</option>
              <option value="dueDate">Prazo mais próximo</option>
            </select>
          </label>
        </div>
      </div>

      {/* Resumo rápido + lista */}
      <section className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        {/* Lista de tickets + controles de paginação */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="rounded-xl border border-border-default bg-surface p-3 sm:p-4 min-w-0">
            <TicketList
              tickets={tickets}
              loading={loading}
              error={error}
              onTicketDeleted={handleTicketDeleted}
              onTicketUpdated={handleTicketUpdated}
              session={session}
              agents={agents}
              hasActiveFilters={Boolean(filters.search || filters.status || filters.priority || filters.overdue || filters.mine)}
            />
          </div>

          {/* Paginação - só aparece quando há mais de 1 página */}
          {totalPages > 1 && (
            <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-center items-stretch justify-stretch gap-2.5 min-[420px]:gap-4 py-1">
              <button
                data-cy="pagination-prev"
                onClick={() => fetchPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="h-9 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:bg-hover disabled:opacity-40"
              >
                ← Anterior
              </button>
              <span className="text-center text-sm font-medium text-text-secondary tabular-nums">
                Página {currentPage} de {totalPages}
              </span>
              <button
                data-cy="pagination-next"
                onClick={() => fetchPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="h-9 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:bg-hover disabled:opacity-40"
              >
                Próxima →
              </button>
            </div>
          )}
        </div>

        {/* Painel lateral com resumo e métricas */}
        <aside className="min-w-0 space-y-4">
          <div className="rounded-xl border border-border-default bg-surface p-4 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
                Resumo Geral
              </h2>
              <span className="font-mono text-xs text-text-muted tabular-nums">
                {totalCount} {totalCount === 1 ? 'chamado' : 'chamados'}
              </span>
            </div>
            <p className="mb-3.5 text-xs text-text-muted leading-relaxed">
              Visão geral independente dos filtros; busca e filtros afetam apenas a lista e o card Filtrados.
            </p>

            <div className="grid grid-cols-2 min-w-0 gap-2">
              <div className="rounded-lg border border-border-default bg-subtle p-3">
                <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                  <span>Total</span>
                  <LuLayers size={14} className="text-brand-text" />
                </div>
                <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">{summaryTotal}</span>
              </div>

              <div className="rounded-lg border border-border-default bg-subtle p-3">
                <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                  <span>Filtrados</span>
                  <LuSearch size={14} className="text-brand-text" />
                </div>
                <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">{totalCount}</span>
              </div>

              <div className="rounded-lg border border-border-default bg-subtle p-3">
                <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Abertos
                  </span>
                  <LuClock size={14} className="text-text-muted" />
                </div>
                <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">{openCount}</span>
              </div>

              <div className="rounded-lg border border-border-default bg-subtle p-3">
                <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                    Em progresso
                  </span>
                  <LuListFilter size={14} className="text-text-muted" />
                </div>
                <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">{inProgressCount}</span>
              </div>

              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
                <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                    Atrasados
                  </span>
                  <LuCircleAlert size={14} className="text-red-500 dark:text-red-400" />
                </div>
                <span className="font-mono text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">{overdueCount}</span>
              </div>

              <div className="rounded-lg border border-border-default bg-subtle p-3">
                <div className="flex items-center justify-between text-xs text-text-secondary mb-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden="true" />
                    Fechados
                  </span>
                  <LuCircleCheck size={14} className="text-text-muted" />
                </div>
                <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">{closedCount}</span>
              </div>
            </div>
          </div>

          <div
            data-cy="metrics-card"
            className="rounded-xl border border-border-default bg-surface p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-primary">
                Métricas de Atendimento
              </h2>
              <span className="font-mono text-xs text-text-muted tabular-nums">
                {resolvedSample} {resolvedSample === 1 ? 'resolvido' : 'resolvidos'}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border-default bg-subtle px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                  <LuCircleCheck size={14} className="text-emerald-500" />
                  Tempo médio de resolução
                </span>
                <span
                  data-cy="metric-avg-resolution"
                  className="font-mono text-sm font-semibold text-text-primary tabular-nums"
                >
                  {formatDuration(avgResolutionMs)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border-default bg-subtle px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                  <LuClock size={14} className="text-blue-500" />
                  Tempo até a 1ª resposta
                </span>
                <span
                  data-cy="metric-avg-first-response"
                  className="font-mono text-sm font-semibold text-text-primary tabular-nums"
                >
                  {formatDuration(avgFirstResponseMs)}
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-text-muted">
              Médias sobre os chamados já resolvidos, dentro do seu escopo de visão. Os filtros da lista não alteram estes números.
            </p>
          </div>

          <div className="rounded-xl border border-border-default bg-surface p-4 text-xs leading-relaxed text-text-secondary">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-primary mb-1.5">
              Dica rápida
            </h3>
            <p>
              Use os status <span className="font-semibold text-brand-text">Aberto</span>,{' '}
              <span className="font-semibold text-amber-600 dark:text-amber-400">Em Progresso</span> e{' '}
              <span className="font-semibold text-text-primary">Fechado</span> para organizar o fluxo de atendimento da equipe.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}

