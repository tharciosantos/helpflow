"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LuCheck, LuX } from "react-icons/lu";
import ThemeToggle from "@/app/components/ThemeToggle";

export default function ResetPasswordForm({ token }) {
    const router = useRouter();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [tokenError, setTokenError] = useState(false);

    useEffect(() => {
        if (!token) {
            setTokenError(true);
        }
    }, [token]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        if (password !== confirmPassword) {
            setError("As senhas não coincidem.");
            setLoading(false);
            return;
        }

        if (password.length < 8) {
            setError("A senha deve ter pelo menos 8 caracteres.");
            setLoading(false);
            return;
        }

        try {
            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password, confirmPassword }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Erro ao redefinir senha.");
            } else {
                setSuccess(true);
                setTimeout(() => {
                    router.push("/login");
                }, 3000);
            }
        } catch (err) {
            setError("Erro de conexão. Tente novamente.");
        } finally {
            setLoading(false);
        }
    };

    if (tokenError) {
        return (
            <main className="min-h-screen flex items-center justify-center p-4 relative bg-canvas">
                <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
                    <ThemeToggle />
                </div>
                <div className="relative w-full max-w-md">
                    <div className="rounded-2xl border border-border-default bg-surface p-8">
                        <div className="text-center">
                            <div className="w-16 h-16 rounded-full border border-error-border bg-error-soft flex items-center justify-center mx-auto mb-4">
                                <LuX size={32} className="text-error" aria-hidden="true" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2 text-text-primary">Link inválido</h1>
                            <p className="mb-6 text-text-secondary">
                                Este link de recuperação é inválido ou está incompleto.
                            </p>
                            <Link
                                href="/forgot-password"
                                className="block w-full text-center rounded-lg bg-brand hover:bg-brand-hover px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-colors"
                            >
                                Solicitar novo link
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    if (success) {
        return (
            <main className="min-h-screen flex items-center justify-center p-4 relative bg-canvas">
                <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
                    <ThemeToggle />
                </div>
                <div className="relative w-full max-w-md">
                    <div className="rounded-2xl border border-border-default bg-surface p-8">
                        <div className="text-center">
                            <div className="w-16 h-16 rounded-full border border-success-border bg-success-soft flex items-center justify-center mx-auto mb-4">
                                <LuCheck size={32} className="text-success" aria-hidden="true" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2 text-text-primary">Senha redefinida!</h1>
                            <p className="text-text-secondary">
                                Sua senha foi atualizada com sucesso.
                            </p>
                            <p className="text-sm mt-2 text-text-secondary">
                                Redirecionando para o login...
                            </p>
                        </div>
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
                        <h1 className="text-3xl font-bold mb-2 text-text-primary">Nova senha</h1>
                        <p className="text-text-secondary">
                            Digite sua nova senha abaixo
                        </p>
                    </div>

                    {error && (
                        <div role="alert" className="border border-error-border bg-error-soft text-error rounded-lg p-3 mb-4">
                            <p className="text-sm">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="reset-password" className="mb-1 block text-sm font-medium text-text-secondary">
                                Nova senha
                            </label>
                            <input
                                type="password"
                                id="reset-password"
                                name="password"
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
                                placeholder="••••••••"
                                required
                                disabled={loading}
                                minLength={8}
                            />
                            <p className="text-xs mt-1 text-text-secondary">
                                Mínimo de 8 caracteres
                            </p>
                        </div>

                        <div>
                            <label htmlFor="reset-confirm-password" className="mb-1 block text-sm font-medium text-text-secondary">
                                Confirmar senha
                            </label>
                            <input
                                type="password"
                                id="reset-confirm-password"
                                name="confirmPassword"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
                                placeholder="••••••••"
                                required
                                disabled={loading}
                                minLength={8}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="h-10 w-full rounded-lg bg-brand hover:bg-brand-hover px-4 text-sm font-medium text-brand-foreground transition-colors disabled:opacity-50"
                        >
                            {loading ? "Redefinindo..." : "Redefinir senha"}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-text-secondary">
                        <Link href="/login" className="font-semibold text-text-primary hover:underline underline-offset-2">
                            Voltar para o login
                        </Link>
                    </p>
                </div>
            </div>
        </main>
    );
}
