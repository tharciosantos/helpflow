"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LuCheck } from "react-icons/lu";
import ThemeToggle from "@/app/components/ThemeToggle";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Erro ao processar solicitação.");
            } else {
                setSuccess(true);
            }
        } catch (err) {
            setError("Erro de conexão. Tente novamente.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <main className="min-h-screen flex items-center justify-center p-4 relative bg-canvas">
                <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
                    <ThemeToggle />
                </div>
                <div className="relative w-full max-w-md">
                    <div className="rounded-2xl border border-border-default bg-surface p-8">
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 rounded-full border border-success-border bg-success-soft flex items-center justify-center mx-auto mb-4">
                                <LuCheck size={32} className="text-success" aria-hidden="true" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2 text-text-primary">Email enviado!</h1>
                            <p className="text-text-secondary">
                                Se o email <strong className="text-text-primary">{email}</strong> estiver cadastrado,
                                você receberá um link para redefinir sua senha.
                            </p>
                        </div>

                        <div className="border border-border-default bg-subtle rounded-lg p-4 mb-6">
                            <p className="text-sm text-text-primary">
                                <strong>Próximos passos:</strong>
                            </p>
                            <ol className="text-sm mt-2 space-y-1 list-decimal list-inside text-text-subtle">
                                <li>Verifique sua caixa de entrada</li>
                                <li>Clique no link no email</li>
                                <li>Crie uma nova senha</li>
                            </ol>
                            <p className="text-xs mt-3 text-text-subtle">
                                O link expira em 15 minutos por segurança.
                            </p>
                        </div>

                        <Link
                            href="/login"
                            className="block w-full text-center rounded-lg bg-brand hover:bg-brand-hover px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors"
                        >
                            Voltar para o Login
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen flex items-center justify-center p-4 relative bg-canvas">
            <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
                <ThemeToggle />
            </div>

            <div className="relative w-full max-w-md">
                <div className="rounded-xl border border-border-default bg-surface p-6 sm:p-8">
                    <div className="text-center mb-8">
                        <Image
                            src="/icon.png"
                            alt="HelpFlow Logo"
                            width={64}
                            height={64}
                            className="mx-auto mb-4 rounded-2xl"
                            priority
                        />
                        <h1 className="text-3xl font-bold mb-2 text-text-primary">Esqueci minha senha</h1>
                        <p className="text-text-secondary">
                            Digite seu email para receber um link de recuperação
                        </p>
                    </div>

                    {error && (
                        <div role="alert" className="border border-error-border bg-error-soft text-error rounded-lg p-3 mb-4">
                            <p className="text-sm">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="forgot-email" className="mb-1 block text-sm font-medium text-text-secondary">
                                Email
                            </label>
                            <input
                                type="email"
                                id="forgot-email"
                                name="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
                                placeholder="voce@exemplo.com"
                                required
                                disabled={loading}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="h-10 w-full rounded-lg bg-brand hover:bg-brand-hover px-4 text-sm font-medium text-brand-foreground transition-colors disabled:opacity-50"
                        >
                            {loading ? "Enviando..." : "Enviar link de recuperação"}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-text-secondary">
                        Lembrou sua senha?{" "}
                        <Link href="/login" className="font-semibold text-text-primary hover:underline underline-offset-2">
                            Voltar para o login
                        </Link>
                    </p>
                </div>
            </div>
        </main>
    );
}
