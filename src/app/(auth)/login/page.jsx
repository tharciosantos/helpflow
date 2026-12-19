"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { FaGithub } from "react-icons/fa";
import { LuShield, LuUser } from "react-icons/lu";
import ThemeToggle from "@/app/components/ThemeToggle";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const DEMO_ACCOUNTS = {
        client: {
            email: "client.demo@helpflow.com",
            password: "Demo@123456",
        },
        agent: {
            email: "agent.demo@helpflow.com",
            password: "Demo@123456",
        },
    };

    const handleDemoLogin = async (type) => {
        const creds = DEMO_ACCOUNTS[type];
        if (!creds) return;
        setEmail(creds.email);
        setPassword(creds.password);
        setLoading(true);
        setError("");

        try {
            const res = await signIn("credentials", {
                redirect: false,
                email: creds.email,
                password: creds.password,
            });

            if (res?.error) {
                if (res.error.includes("Muitas tentativas")) {
                    setError(res.error);
                } else {
                    setError("E-mail ou senha da conta demo inválidos.");
                }
            } else {
                router.push("/dashboard");
                router.refresh();
            }
        } catch (err) {
            setError("Ocorreu um erro inesperado. Tente novamente.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const res = await signIn("credentials", {
                redirect: false,
                email,
                password,
            });

            if (res?.error) {
                if (res.error.includes("Muitas tentativas") || res.error.includes("aguarda aprovação") || res.error.includes("foi recusada")) {
                    setError(res.error);
                } else {
                    setError("E-mail ou senha inválidos.");
                }
            } else {
                router.push("/dashboard");
                router.refresh();
            }
        } catch (err) {
            setError("Ocorreu um erro inesperado. Tente novamente.");
        } finally {
            setLoading(false);
        }
    };

    const handleGitHubLogin = () => {
        signIn("github", { callbackUrl: "/dashboard" });
    };

    return (
        <main className="relative min-h-screen flex items-center justify-center p-4 bg-canvas">
            {/* Theme Toggle */}
            <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
                <ThemeToggle />
            </div>

            {/* Background subtle radial glow */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-3xl bg-emerald-500/5 dark:bg-emerald-600/10" />
            </div>

            {/* Card */}
            <div className="relative w-full max-w-md">
                <div className="rounded-xl border border-border-default bg-surface p-6 sm:p-8 shadow-xl">
                    {/* Header */}
                    <div className="text-center mb-6">
                        <Image
                            src="/icon.png"
                            alt="HelpFlow Logo"
                            width={56}
                            height={56}
                            className="mx-auto mb-3 rounded-xl"
                            priority
                        />
                        <h1 className="text-2xl font-semibold tracking-tight text-text-primary mb-1">HelpFlow</h1>
                        <p className="text-sm text-text-secondary">
                            Entre para gerenciar os chamados da sua empresa
                        </p>
                    </div>

                    {/* Demo Quick Access */}
                    <div className="rounded-xl border border-border-default bg-subtle p-3.5 mb-5">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                                Acesso de Demonstração (1-Clique)
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded-md font-mono font-medium bg-hover text-text-secondary">
                                RBAC
                            </span>
                        </div>
                        <p className="text-xs text-text-secondary mb-2.5">
                            Explore as duas visões do sistema sem cadastro:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => handleDemoLogin("client")}
                                className="text-left p-2.5 rounded-lg border border-border-strong bg-surface hover:border-brand-border hover:bg-brand-soft transition-colors text-xs disabled:opacity-50"
                            >
                                <span className="flex items-center gap-1.5 font-semibold text-text-primary">
                                    <LuUser size={14} className="shrink-0 text-brand-text" aria-hidden="true" />
                                    <span>Funcionário</span>
                                </span>
                                <span className="block text-xs text-text-secondary mt-0.5">
                                    Abertura e histórico privado
                                </span>
                            </button>

                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => handleDemoLogin("agent")}
                                className="text-left p-2.5 rounded-lg border border-border-strong bg-surface hover:border-brand-border hover:bg-brand-soft transition-colors text-xs disabled:opacity-50"
                            >
                                <span className="flex items-center gap-1.5 font-semibold text-text-primary">
                                    <LuShield size={14} className="shrink-0 text-brand-text" aria-hidden="true" />
                                    <span>Empresa / TI</span>
                                </span>
                                <span className="block text-xs text-text-secondary mt-0.5">
                                    Fila geral e atendimento
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 mb-4 text-red-700 dark:text-red-300">
                            <p className="text-sm">{error}</p>
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-3.5 mb-4">
                        <div>
                            <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-text-secondary">
                                Email
                            </label>
                            <input
                                data-cy="login-email"
                                type="email"
                                id="login-email"
                                name="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="h-10 w-full rounded-lg border border-border-strong bg-subtle px-3 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                placeholder="voce@exemplo.com"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="login-password" className="mb-1 block text-xs font-medium text-text-secondary">
                                Senha
                            </label>
                            <input
                                data-cy="login-password"
                                type="password"
                                id="login-password"
                                name="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="h-10 w-full rounded-lg border border-border-strong bg-subtle px-3 text-sm text-text-primary placeholder:text-text-muted transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <button
                            data-cy="login-submit"
                            type="submit"
                            disabled={loading}
                            className="h-10 w-full rounded-lg bg-brand px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-brand-hover disabled:opacity-50"
                        >
                            {loading ? "Entrando..." : "Entrar"}
                        </button>
                    </form>
                    <p className="text-center text-sm mt-2">
                        <Link href="/forgot-password" className="text-brand-text hover:underline">
                            Esqueceu sua senha?
                        </Link>
                    </p>
                    <div className="my-4 flex items-center">
                        <div className="flex-grow border-t border-border-default"></div>
                        <span className="mx-3 text-xs font-medium text-text-muted">OU</span>
                        <div className="flex-grow border-t border-border-default"></div>
                    </div>

                    <button
                        type="button"
                        data-cy="login-github"
                        disabled={loading}
                        onClick={handleGitHubLogin}
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:bg-hover disabled:opacity-50"
                    >
                        <FaGithub className="text-lg" />
                        Continuar com GitHub
                    </button>

                    <p className="mt-5 text-center text-sm text-text-secondary">
                        Não tem uma conta?{" "}
                        <Link href="/register" data-cy="login-register-link" className="font-semibold text-brand-text hover:underline">
                            Criar conta
                        </Link>
                    </p>
                </div>
            </div>
        </main>
    );
}
