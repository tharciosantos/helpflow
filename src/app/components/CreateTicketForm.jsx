'use client';

import { useState } from 'react';
import { LuSend, LuCircleAlert, LuCircleCheck } from 'react-icons/lu';
import { useTheme } from './ThemeProvider';

export default function CreateTicketForm({ onTicketCreated }) {
  const { theme } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatusMessage('Enviando...');

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, priority }),
      });

      if (res.ok) {
        setStatusMessage('Chamado criado com sucesso!');
        setTitle('');
        setDescription('');
        if (onTicketCreated) {
          onTicketCreated();
        }
      } else {
        const error = await res.json();
        setStatusMessage(`Erro: ${error.message || 'Não foi possível criar o chamado.'}`);
      }
    } catch (err) {
      // Erro de rede, timeout, servidor offline, etc.
      setStatusMessage('Erro de conexão. Verifique sua internet e tente novamente.');
      console.error('Erro ao criar ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="min-w-0 rounded-xl border border-border-default bg-surface p-5 sm:p-6"
    >
      <div className="space-y-4">
        {/* Título */}
        <div>
          <label
            htmlFor="title"
            className="mb-1.5 block text-xs font-medium text-text-secondary"
          >
            Título do chamado <span className="text-red-500">*</span>
          </label>
          <input
            data-cy="ticket-create-title"
            type="text"
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={5}
            maxLength={100}
            placeholder="Ex: Erro ao emitir relatório mensal no dashboard"
            className="h-10 w-full rounded-lg border border-border-strong bg-subtle px-3 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <p className="mt-1 text-xs text-text-muted">
            Mínimo de 5 caracteres.
          </p>
        </div>

        {/* Descrição */}
        <div>
          <label
            htmlFor="description"
            className="mb-1.5 block text-xs font-medium text-text-secondary"
          >
            Descrição detalhada <span className="text-red-500">*</span>
          </label>
          <textarea
            data-cy="ticket-create-description"
            id="description"
            name="description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="Explique o problema, comportamento esperado ou passos para reproduzir..."
            className="w-full rounded-lg border border-border-strong bg-subtle px-3 py-2.5 text-sm leading-relaxed text-text-primary placeholder:text-text-muted transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        {/* Prioridade — sem `block` para evitar quebra da seta nativa */}
        <div>
          <label
            htmlFor="priority"
            className="mb-1.5 block text-xs font-medium text-text-secondary"
          >
            Nível de prioridade
          </label>
          <select
            data-cy="ticket-create-priority"
            id="priority"
            name="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full rounded-lg border border-border-strong bg-subtle px-3 py-2.5 text-sm font-medium text-text-primary transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="LOW">Baixa - Dúvidas e solicitações gerais</option>
            <option value="MEDIUM">Média - Problema que não impede a operação</option>
            <option value="HIGH">Alta - Impacto direto no fluxo de trabalho</option>
            <option value="URGENT">Urgente - Sistema indisponível / bloqueio crítico</option>
          </select>
        </div>
      </div>

      {/* Ações */}
      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
        <button
          data-cy="ticket-create-submit"
          type="submit"
          disabled={loading}
          className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-brand px-5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-brand-hover disabled:opacity-50"
        >
          <LuSend size={15} />
          {loading ? 'Criando chamado...' : 'Criar Chamado'}
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-sm ${
            statusMessage.startsWith('Erro')
              ? 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {statusMessage.startsWith('Erro') ? <LuCircleAlert size={18} /> : <LuCircleCheck size={18} />}
          <span>{statusMessage}</span>
        </div>
      )}
    </form>
  );
}
