"use client";

import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay } from "react-icons/lu";
import {
    createScope,
    createTimeline,
    stagger,
    utils,
} from "animejs";
import {
    DEMO_TICKET_STATUS_SEQUENCE,
    getDemoInitialStep,
} from "@/lib/demoTicketFlow";
import {
    getStatusBadgeClasses,
    getStatusDisplayNamePT,
} from "@/lib/ticketUtils";

const statuses = DEMO_TICKET_STATUS_SEQUENCE.map((status) => ({
    code: status,
    label: getStatusDisplayNamePT(status),
}));

export default function DemoTicketFlow({ theme = "dark" }) {
    const [currentStep, setCurrentStep] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isReducedMotion, setIsReducedMotion] = useState(false);
    const rootRef = useRef(null);
    const timelineRef = useRef(null);
    
    // Gerar badgeClasses com o tema atual
    const statusesWithBadges = statuses.map(status => ({
        ...status,
        badgeClasses: getStatusBadgeClasses(status.code, theme)
    }));

    // Sem animação o card não é interativo: não há timeline para pausar/retomar.
    const canAnimate = !isReducedMotion;

    useEffect(() => {
        // Acessibilidade: com "prefers-reduced-motion" ativo o simulador abre
        // direto no estado final (chamado fechado) e não cria a timeline em
        // loop. Os passos ficam visíveis porque utils.set() não é executado.
        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if (prefersReducedMotion) {
            setIsReducedMotion(true);
            setCurrentStep(getDemoInitialStep(true));
            return;
        }

        const scope = createScope({ root: rootRef }).add(() => {
            const steps = rootRef.current?.querySelectorAll("[data-flow-step]");
            if (!steps || steps.length === 0) return;

            utils.set(steps, {
                opacity: 0,
                x: -12,
            });

            utils.set("[data-ticket-card]", {
                opacity: 0,
                y: 20,
                scale: 0.97,
            });

            const timeline = createTimeline({
                defaults: {
                    ease: "outQuart",
                },
                loop: true,
                loopDelay: 2000,
            });

            // Entrada inicial do card e dos passos
            timeline
                .call(() => {
                    setCurrentStep(0);
                }, 0)
                .add("[data-ticket-card]", {
                    opacity: [0, 1],
                    y: [20, 0],
                    scale: [0.97, 1],
                    duration: 500,
                })
                .add(
                    steps,
                    {
                        opacity: [0, 1],
                        x: [-12, 0],
                        duration: 400,
                        delay: stagger(100),
                    },
                    "-=300",
                );

            // Etapa 0: Aberto (destaque e pausa de 2.5s)
            if (steps[0]) {
                timeline.add(steps[0], {
                    scale: [1, 1.05, 1],
                    duration: 350,
                });
            }
            timeline.add({ val: 0 }, { val: 1, duration: 1500 });

            // Transição para Etapa 1: Em Progresso (destaque e pausa de 2.5s)
            timeline.call(() => {
                setCurrentStep(1);
            });
            if (steps[1]) {
                timeline.add(steps[1], {
                    scale: [1, 1.05, 1],
                    duration: 350,
                });
            }
            timeline.add({ val: 0 }, { val: 1, duration: 1500 });

            // Transição para Etapa 2: Fechado (destaque e pausa de 3s)
            timeline.call(() => {
                setCurrentStep(2);
            });
            if (steps[2]) {
                timeline.add(steps[2], {
                    scale: [1, 1.05, 1],
                    duration: 350,
                });
            }
            timeline.add({ val: 0 }, { val: 1, duration: 3000 });

            // Armazenar referência da timeline
            timelineRef.current = timeline;
        });

        return () => scope.revert();
    }, []);

    // Função para pausar/retomar animação
    const toggleAnimation = () => {
        if (!timelineRef.current) return;

        if (isPaused) {
            timelineRef.current.play();
        } else {
            timelineRef.current.pause();
        }
        setIsPaused(!isPaused);
    };

    return (
        <section
            ref={rootRef}
            data-demo-flow
            className="relative mx-auto w-full min-w-0 max-w-md"
            aria-labelledby="demo-ticket-title"
        >
            <div
                data-ticket-card
                {...(canAnimate
                    ? {
                        onClick: toggleAnimation,
                        onKeyDown: (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleAnimation();
                            }
                        },
                        role: "button",
                        tabIndex: 0,
                        "aria-label": isPaused
                            ? "Clique para retomar animação"
                            : "Clique para pausar animação",
                    }
                    : {})}
                className={`relative overflow-hidden rounded-2xl border border-border-default bg-surface p-4 sm:p-5 transition-colors hover:border-border-strong ${
                    canAnimate ? "cursor-pointer" : ""
                }`}
            >
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-mono font-semibold text-text-secondary">
                            Chamado #1042
                        </p>

                        <h2
                            id="demo-ticket-title"
                            className="mt-1 text-base sm:text-lg font-bold leading-snug text-text-primary"
                        >
                            Falha ao acessar relatório mensal
                        </h2>
                    </div>

                    <span
                        data-ticket-badge
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150 ${statusesWithBadges[currentStep].badgeClasses}`}
                        role="status"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        {statusesWithBadges[currentStep].label}
                    </span>
                </div>

                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-text-secondary">
                    O relatório não carrega após a seleção do período.
                </p>

                <div className="mt-3.5 border-t border-border-default pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                        Andamento
                    </p>

                    <ol className="mt-2.5 grid gap-2">
                        {statusesWithBadges.map((status, index) => {
                            const isCurrent = index === currentStep;
                            const isCompleted = index < currentStep;

                            return (
                                <li
                                    key={status.code}
                                    data-flow-step
                                    aria-current={isCurrent ? "step" : undefined}
                                    className={`flex items-center gap-2.5 text-xs sm:text-sm transition-colors duration-150 ${
                                        isCurrent || isCompleted
                                            ? "text-text-primary font-medium"
                                            : "text-text-secondary"
                                    }`}
                                >
                                    <span
                                        className={`h-2.5 w-2.5 rounded-full transition-colors duration-150 ${isCurrent
                                            ? "bg-brand ring-4 ring-focus-ring/15 scale-110"
                                            : isCompleted
                                                ? "bg-text-subtle"
                                                : "bg-border-strong"
                                            }`}
                                    />

                                    <span>
                                        <span className="sr-only">
                                            {isCurrent
                                                ? "Etapa atual: "
                                                : isCompleted
                                                    ? "Etapa concluída: "
                                                    : "Próxima etapa: "}
                                        </span>
                                        {status.label}
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                </div>

                <div className="mt-3.5 flex items-center justify-between rounded-lg bg-subtle px-3 py-2 text-xs">
                    <span className="text-text-subtle">
                        Responsável
                    </span>
                    <span className="font-semibold text-text-primary">
                        Equipe de suporte
                    </span>
                </div>
            </div>

            {/* Controle de Animação (oculto quando o movimento é reduzido) */}
            {canAnimate && (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        toggleAnimation();
                    }}
                    className="relative z-10 mx-auto mt-3 flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                    aria-label={isPaused ? "Retomar animação" : "Pausar animação"}
                    aria-pressed={isPaused}
                >
                    {isPaused ? (
                        <>
                            <LuPlay size={14} aria-hidden="true" />
                            <span>Retomar</span>
                        </>
                    ) : (
                        <>
                            <LuPause size={14} aria-hidden="true" />
                            <span>Pausar</span>
                        </>
                    )}
                </button>
            )}
        </section>
    );
}
