'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { LuArrowLeft, LuPencil } from 'react-icons/lu';
import EditTicketForm from '../../../../../components/EditTicketForm';
import { useSession } from 'next-auth/react';
import { canEditTicketContent } from '@/lib/ticketAuthorization';
import { useTheme } from '../../../../../components/ThemeProvider';

export default function EditTicketPage() {
    const { id } = useParams();
    const router = useRouter();
    const { data: session, status: sessionStatus } = useSession();
    const { theme } = useTheme();
    const [ticket, setTicket] = useState(null);
    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (id) {
            const fetchTicket = async () => {
                try {
                    setLoading(true);
                    const res = await fetch(`/api/tickets/${id}`);
                    if (!res.ok) {
                        throw new Error('Falha ao buscar o chamado.');
                    }
                    const data = await res.json();
                    setTicket(data);
                } catch (err) {
                    setError(err.message);
                } finally {
                    setLoading(false);
                }
            };
            fetchTicket();
        }
    }, [id]);

    useEffect(() => {
        if (session?.user?.role === 'AGENT') {
            const fetchAgents = async () => {
                try {
                    const res = await fetch('/api/agents');
                    if (res.ok) {
                        setAgents(await res.json());
                    }
                } catch (err) {
                    console.error('Erro ao buscar membros:', err);
                }
            };
            fetchAgents();
        }
    }, [session?.user?.role]);

    const handleTicketUpdated = () => {
        router.push('/dashboard');
    };

    if (loading || sessionStatus === 'loading') {
        return <p className={`text-center mt-12 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Carregando chamado...</p>;
    }

    if (error) {
        return <p className={`text-center mt-12 ${theme === 'light' ? 'text-red-600' : 'text-red-400'}`}>{error}</p>;
    }

    // CLIENT só edita conteúdo com o chamado OPEN: sem esta barreira o
    // formulário abria e a API só recusava no envio.
    if (ticket && !canEditTicketContent(session?.user, ticket)) {
        const isOwner = ticket.authorId === session?.user?.id;
        return (
            <div className="max-w-2xl mx-auto space-y-6">
                <div>
                    <Link
                        href={`/ticket/${id}`}
                        className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition-colors hover:text-brand-text"
                    >
                        <LuArrowLeft size={16} />
                        Voltar para o chamado
                    </Link>
                </div>

                <div
                    data-cy="ticket-edit-blocked"
                    className="rounded-xl border border-border-default bg-surface p-6 sm:p-8 text-center"
                >
                    <h1 className="text-xl font-semibold tracking-tight text-text-primary">
                        Edição indisponível
                    </h1>
                    <p className="mt-2 text-sm text-text-secondary">
                        {isOwner
                            ? 'Este chamado já está em atendimento ou foi fechado. Só a equipe de suporte pode alterar as informações agora.'
                            : 'Você não tem permissão para editar este chamado.'}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto space-y-5">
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
                    <LuPencil size={18} />
                </div>
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary break-words">
                        Editar Chamado
                    </h1>
                    <p className="text-sm text-text-secondary">
                        Atualize os detalhes do chamado #{id?.slice(-6)}.
                    </p>
                </div>
            </div>

            {/* Formulário */}
            {ticket && (
                <div className="min-w-0 rounded-xl border border-border-default bg-surface p-5 sm:p-6">
                    <EditTicketForm
                        ticket={ticket}
                        onTicketUpdated={handleTicketUpdated}
                        isAgent={session?.user?.role === 'AGENT'}
                        agents={agents}
                    />
                </div>
            )}
        </div>
    );
}
