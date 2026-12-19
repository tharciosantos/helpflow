
'use client';

import Link from "next/link";
import { useRouter } from 'next/navigation';
import { LuArrowLeft, LuTicketPlus } from 'react-icons/lu';
import CreateTicketForm from "../../../../components/CreateTicketForm";
import { useTheme } from "../../../../components/ThemeProvider";

export default function NewTicketPage() {
  const router = useRouter();
  const { theme } = useTheme();

  const handleTicketCreated = () => {
    router.push('/dashboard');
    router.refresh();
  };

  return (
    <div className="max-w-2xl mx-auto min-w-0 space-y-5">
      {/* Voltar ao Dashboard */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition-colors hover:text-brand-text"
        >
          <LuArrowLeft size={16} />
          Voltar para o Dashboard
        </Link>
      </div>

      {/* Cabeçalho */}
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-soft text-brand-text">
          <LuTicketPlus size={20} />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary break-words">
            Abrir Novo Chamado
          </h1>
          <p className="text-sm text-text-secondary">
            Descreva o chamado com clareza para agilizar o atendimento da equipe.
          </p>
        </div>
      </div>

      {/* Formulário */}
      <CreateTicketForm onTicketCreated={handleTicketCreated} />
    </div>
  );
}