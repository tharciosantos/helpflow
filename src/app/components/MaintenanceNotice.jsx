import Link from "next/link";
import { LuWrench } from "react-icons/lu";

export default function MaintenanceNotice() {
    return (
        <main className="min-h-screen bg-canvas flex items-center justify-center p-4">
            <div className="relative w-full max-w-md">
                <div className="rounded-2xl border border-border-default bg-surface p-8">
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 rounded-full border border-warning-border bg-warning-soft flex items-center justify-center mx-auto mb-4">
                            <LuWrench size={32} className="text-warning" aria-hidden="true" />
                        </div>
                        <h1 className="text-2xl font-bold text-text-primary mb-2">Em manutenção</h1>
                        <p className="text-text-secondary">
                            Esta funcionalidade está temporariamente indisponível.
                        </p>
                    </div>

                    <div className="rounded-lg border border-border-default bg-subtle p-4 mb-6">
                        <p className="text-sm text-text-subtle">
                            Estamos trabalhando para oferecer uma experiência melhor de recuperação de senha.
                            Tente novamente mais tarde.
                        </p>
                    </div>

                    <Link
                        href="/login"
                        className="block w-full text-center rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
                    >
                        Voltar para o Login
                    </Link>
                </div>
            </div>
        </main>
    );
}
