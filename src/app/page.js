"use client";

import DemoTicketFlow from "./components/DemoTicketFlow";
import ThemeToggle from "./components/ThemeToggle";
import FeatureCard from "./components/FeatureCard";
import { useTheme } from "./components/ThemeProvider";
import Link from "next/link";
import { LuCircleCheck, LuArrowRight } from "react-icons/lu";

const PROOF_POINTS = [
  "Cada empresa vê só os próprios chamados",
  "Funcionário abre e acompanha em segundos",
  "Suporte tria, prioriza e resolve sem ruído",
];

const STEPS = [
  {
    number: "1",
    title: "Crie sua conta",
    description: "Empresa cria o espaço e recebe um código de convite único.",
  },
  {
    number: "2",
    title: "Convide a equipe",
    description: "Funcionários entram com o código e abrem chamados privados.",
  },
  {
    number: "3",
    title: "Resolva em fluxo",
    description: "Suporte tria, atribui, prioriza e acompanha até fechar.",
  },
];

export default function Home() {
  const { theme } = useTheme();

  return (
    <div className="min-h-screen min-w-0 bg-canvas text-text-primary">
      {/* Header com Logo, Badge de Demonstração e Theme Toggle */}
      <header className="sticky top-0 z-50 backdrop-blur-md border-b border-border-default bg-surface/90 px-4 py-2.5 sm:px-6 md:px-8 [padding-top:max(0.625rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-5xl min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="truncate text-lg sm:text-xl font-bold tracking-tight text-text-primary">
              HelpFlow
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border border-border-default bg-subtle text-text-subtle">
              Demonstração Aberta
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg px-2.5 sm:px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-brand hover:bg-brand-hover text-brand-foreground px-3 sm:px-3.5 py-2 sm:py-1.5 text-sm font-medium transition-colors whitespace-nowrap"
            >
              Criar Conta
            </Link>
            <div className="border-l border-border-default pl-2 sm:pl-3 ml-0.5 sm:ml-1">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo rolável com foco em conversão */}
      <main className="mx-auto w-full min-w-0 max-w-5xl px-4 sm:px-6">
        {/* Hero curto de conversão */}
        <section className="pb-8 pt-8 sm:pb-12 sm:pt-12">
          <div className="grid min-w-0 items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium border border-border-default bg-subtle text-text-subtle">
                <span className="h-1.5 w-1.5 rounded-full bg-text-primary" aria-hidden="true" />
                Service desk por empresa, sem mistura
              </div>

              <h1 className="mt-3 text-[1.75rem] sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.1] tracking-tight text-balance text-text-primary">
                Cada chamado na empresa certa, com o dono certo.
              </h1>

              <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-text-secondary">
                O HelpFlow separa por empresa, organiza a triagem e mostra o
                andamento em tempo real — do “abri o chamado” ao “resolvido”.
              </p>

              <ul className="mt-4 space-y-2">
                {PROOF_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 text-[13px] sm:text-sm font-medium text-text-primary"
                  >
                    <LuCircleCheck size={17} className="mt-0.5 shrink-0 text-text-secondary" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  data-cy="landing-cta-primary"
                  className="inline-flex h-11 sm:h-10 items-center justify-center gap-2 rounded-lg bg-brand hover:bg-brand-hover text-brand-foreground px-5 text-sm font-semibold transition-colors"
                >
                  Criar conta grátis
                  <LuArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-text-secondary">
                Sem cartão. Demonstração com dados fictícios — nenhum dado real é exposto.
              </p>
            </div>

            {/* Demo em destaque */}
            <div id="demo" className="min-w-0 scroll-mt-24">
              <DemoTicketFlow theme={theme} />
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section className="border-t border-border-default py-8 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-text-secondary">
            Como funciona
          </p>
          <h2 className="mt-2 max-w-xl text-xl sm:text-2xl font-bold tracking-tight text-balance text-text-primary">
            Do convite à resolução em 3 passos
          </h2>

          <ol className="mt-5 grid min-w-0 gap-3 sm:grid-cols-3 sm:gap-4">
            {STEPS.map((step) => (
              <li
                key={step.number}
                className="rounded-xl border border-border-default bg-surface p-4 sm:p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-subtle text-sm font-bold text-text-primary">
                  {step.number}
                </span>
                <h3 className="mt-3 text-sm sm:text-base font-bold text-text-primary">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[13px] sm:text-sm leading-relaxed text-text-secondary">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Recursos */}
        <section className="border-t border-border-default py-8 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-text-secondary">
            Recursos
          </p>
          <h2 className="mt-2 max-w-xl text-xl sm:text-2xl font-bold tracking-tight text-balance text-text-primary">
            Feito para funcionário e suporte não se atropelarem
          </h2>

          <div className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
            <FeatureCard
              title="Empresa isolada"
              icon="Empresa isolada"
              description="Multi-tenant de verdade: cada empresa enxerga e gerencia só os próprios chamados."
              delay={0}
              theme={theme}
            />

            <FeatureCard
              title="Triagem simples"
              icon="Triagem simples"
              description="Status, prioridade, responsável e prazo num fluxo só, sem planilha paralela."
              delay={100}
              theme={theme}
            />

            <FeatureCard
              title="Convite por código"
              icon="Convite por código"
              description="Funcionário entra com o código da empresa e já abre chamados privados para o suporte."
              delay={200}
              theme={theme}
            />
          </div>
        </section>

        {/* Faixa final de conversão */}
        <section className="pb-10 sm:pb-14">
          <div className="rounded-2xl border border-border-default bg-surface p-6 sm:p-8 text-center">
            <h2 className="mx-auto max-w-md text-xl sm:text-2xl font-bold tracking-tight text-balance text-text-primary">
              Organize o suporte antes do próximo chamado urgente
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-secondary">
              Crie o espaço da sua empresa e convide a equipe em minutos.
            </p>
            <Link
              href="/register"
              data-cy="landing-cta-final"
              className="mt-5 inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-brand hover:bg-brand-hover px-5 text-sm font-semibold text-brand-foreground transition-colors"
            >
              Começar agora
              <LuArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer minimalista discreto */}
      <footer className="py-3 text-center text-[11px] border-t border-border-default text-text-secondary transition-colors [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto px-4 flex flex-col min-[420px]:flex-row items-center justify-between gap-0.5 min-[420px]:gap-2">
          <span className="truncate">HelpFlow © {new Date().getFullYear()} - Plataforma de Atendimento</span>
          <span className="shrink-0">Desenvolvido por Tharcio Santos</span>
        </div>
      </footer>
    </div>
  );
}


