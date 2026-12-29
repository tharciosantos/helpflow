"use client";

import { Suspense, useRef, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { LuBuilding2, LuUserCheck } from "react-icons/lu";
import ThemeToggle from "@/app/components/ThemeToggle";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryCode = searchParams.get("companyCode") || searchParams.get("empresa") || searchParams.get("code") || "";
  const [accountType, setAccountType] = useState(queryCode ? "EMPLOYEE" : "COMPANY");

  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyCode, setCompanyCode] = useState(queryCode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  // Conta de funcionário criada aguardando aprovação (AUD-37): o formulário
  // sai de cena no lugar do login automático.
  const [pendingApproval, setPendingApproval] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // O formulário só mostra as abas depois de sincronizar com o código da URL:
  // antes disso um submit cai em COMPANY (sem companyName) e o servidor
  // recusa. Só o código trocado na barra de endereço com a tela já montada é
  // refletido nos campos.
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (queryCode) {
      setCompanyCode(queryCode);
      setAccountType("EMPLOYEE");
    }
    setIsReady(true);
  }, [queryCode]);

  const fields = {
    name: useRef(null),
    companyName: useRef(null),
    companyCode: useRef(null),
    email: useRef(null),
    password: useRef(null),
    confirmPassword: useRef(null),
  };

  const handleTabChange = (type) => {
    setAccountType(type);
    setError("");
    setFieldErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: ["As senhas não coincidem."] });
      fields.confirmPassword.current?.focus();
      return;
    }

    setLoading(true);

    const payload = {
      accountType,
      name,
      email,
      password,
      confirmPassword,
      ...(accountType === "COMPANY" ? { companyName } : { companyCode: companyCode.trim().toUpperCase() }),
    };

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const errors = data?.errors || {};
        setFieldErrors(errors);
        setError(data?.message || "Erro ao criar conta.");
        const firstInvalid = ["name", "companyName", "companyCode", "email", "password", "confirmPassword"].find(
          (key) => errors[key]?.length
        );
        fields[firstInvalid]?.current?.focus();
        return;
      }

      // Funcionário por código nasce PENDING: não há login automático nem
      // redirecionamento para o dashboard antes da aprovação do AGENT.
      if (accountType === "EMPLOYEE") {
        const data = await res.json().catch(() => null);
        setPendingApproval(
          data?.message || "Conta criada. Aguarde a aprovação da TI/Suporte da sua empresa para entrar."
        );
        setPassword("");
        setConfirmPassword("");
        return;
      }

      // Login automático após o cadastro
      const loginRes = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (loginRes?.error) {
        router.push("/login");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("Erro inesperado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-lg">
      <div className="rounded-xl border border-border-default bg-surface p-6 sm:p-8">
        <div className="text-center mb-6">
          <Image
            src="/icon.png"
            alt="HelpFlow Logo"
            width={56}
            height={56}
            className="mx-auto mb-3 rounded-xl"
            priority
          />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-1.5 text-text-primary">
            Criar Conta no HelpFlow
          </h1>
          <p className="text-sm text-text-secondary">
            Escolha como você deseja acessar o sistema corporativo
          </p>
        </div>

        {/* Seletor de Perfil (Empresa vs Funcionário) */}
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl border border-border-default bg-subtle mb-6">
          <button
            type="button"
            data-cy="tab-register-company"
            onClick={() => handleTabChange("COMPANY")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              accountType === "COMPANY"
                ? "bg-surface text-text-primary border border-border-strong"
                : "border border-transparent text-text-subtle hover:text-text-primary"
            }`}
          >
            <LuBuilding2 size={16} />
            <span>Empresa / TI</span>
          </button>

          <button
            type="button"
            data-cy="tab-register-employee"
            onClick={() => handleTabChange("EMPLOYEE")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              accountType === "EMPLOYEE"
                ? "bg-surface text-text-primary border border-border-strong"
                : "border border-transparent text-text-subtle hover:text-text-primary"
            }`}
          >
            <LuUserCheck size={16} />
            <span>Funcionário</span>
          </button>
        </div>

        {/* Mensagem explicativa da aba */}
        <div className="mb-5 rounded-lg border border-border-default bg-subtle p-3 text-xs text-text-subtle">
          {accountType === "COMPANY" ? (
            <p className="flex items-start gap-2">
              <LuBuilding2 size={15} className="mt-0.5 shrink-0 text-text-primary" aria-hidden="true" />
              <span>
                <strong className="text-text-primary">Conta Empresa (Atendimento / TI):</strong> Crie o espaço de atendimento da sua organização e atenda aos chamados dos seus colaboradores.
              </span>
            </p>
          ) : (
            <p className="flex items-start gap-2">
              <LuUserCheck size={15} className="mt-0.5 shrink-0 text-text-primary" aria-hidden="true" />
              <span>
                <strong className="text-text-primary">Conta Funcionário (Colaborador):</strong> Abra e acompanhe chamados técnicos internos com total privacidade na sua empresa.
              </span>
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg p-3 text-sm border border-error-border bg-error-soft text-error"
          >
            {error}
          </div>
        )}

        {pendingApproval && (
          <div
            data-cy="register-pending-approval"
            role="status"
            className="mb-4 rounded-lg p-4 text-sm border border-warning-border bg-warning-soft text-warning"
          >
            <p className="font-semibold">Cadastro enviado</p>
            <p className="mt-1">{pendingApproval}</p>
            <Link
              href="/login"
              className="mt-2 inline-block font-semibold underline underline-offset-2"
            >
              Ir para o login
            </Link>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          data-cy="register-form-ready"
          className={`space-y-3.5 ${pendingApproval || !isReady ? "hidden" : ""}`}
        >
          {/* Nome da Empresa (apenas se COMPANY) */}
          {accountType === "COMPANY" && (
            <div>
              <label
                htmlFor="register-company-name"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Nome da empresa / organização
              </label>
              <input
                data-cy="register-company-name"
                type="text"
                id="register-company-name"
                name="companyName"
                ref={fields.companyName}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
                placeholder="Ex: Tech Corp Solutions"
                required
                minLength={2}
                maxLength={80}
                aria-invalid={Boolean(fieldErrors.companyName)}
              />
              {fieldErrors.companyName && (
                <p className="mt-1 text-xs text-error">{fieldErrors.companyName[0]}</p>
              )}
            </div>
          )}

          {/* Código da Empresa (apenas se EMPLOYEE) */}
          {accountType === "EMPLOYEE" && (
            <div>
              <label
                htmlFor="register-company-code"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Código da empresa
              </label>
              <input
                data-cy="register-company-code"
                type="text"
                id="register-company-code"
                name="companyCode"
                ref={fields.companyCode}
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 font-mono text-sm uppercase text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
                placeholder="Ex: TECH-4821"
                required
                minLength={3}
                aria-invalid={Boolean(fieldErrors.companyCode)}
              />
              <p className="mt-1 text-[11px] text-text-secondary">
                Solicite o código à equipe de TI / Suporte da sua empresa.
              </p>
              {fieldErrors.companyCode && (
                <p className="mt-1 text-xs text-error">{fieldErrors.companyCode[0]}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="register-name"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              {accountType === "COMPANY" ? "Nome do responsável / administrador" : "Seu nome completo"}
            </label>
            <input
              data-cy="register-name"
              type="text"
              id="register-name"
              name="name"
              autoComplete="name"
              ref={fields.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
              placeholder="Seu nome"
              required
              minLength={2}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-error">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Email {accountType === "COMPANY" ? "corporativo" : ""}
            </label>
            <input
              data-cy="register-email"
              type="email"
              id="register-email"
              name="email"
              autoComplete="email"
              ref={fields.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
              placeholder="voce@empresa.com"
              required
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-error">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Senha
            </label>
            <input
              data-cy="register-password"
              type="password"
              id="register-password"
              name="password"
              autoComplete="new-password"
              ref={fields.password}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
              placeholder="••••••••"
              required
              minLength={8}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            <p className="mt-1 text-[11px] text-text-secondary">
              Use no mínimo 8 caracteres.
            </p>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-error">{fieldErrors.password[0]}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Confirmar senha
            </label>
            <input
              data-cy="register-confirm-password"
              type="password"
              id="register-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              ref={fields.confirmPassword}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:border-focus-ring focus:outline-none focus:ring-2 focus:ring-focus-ring/15"
              placeholder="••••••••"
              required
              minLength={8}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs text-error">{fieldErrors.confirmPassword[0]}</p>
            )}
          </div>

          <button
            data-cy="register-submit"
            type="submit"
            disabled={loading}
            className="w-full mt-2 rounded-lg bg-brand hover:bg-brand-hover text-brand-foreground px-4 py-2.5 font-semibold text-sm transition-colors disabled:opacity-50 active:scale-[0.99]"
          >
            {loading ? "Criando conta..." : accountType === "COMPANY" ? "Criar Espaço da Empresa" : "Cadastrar como Funcionário"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-text-secondary">
          Já tem uma conta?{" "}
          <Link
            data-cy="register-login-link"
            href="/login"
            className="font-semibold text-text-primary hover:underline underline-offset-2"
          >
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <main className="relative min-h-screen flex items-center justify-center p-4 bg-canvas transition-colors">
      {/* Theme Toggle */}
      <div className="fixed right-4 top-4 z-50 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <Suspense fallback={<div className="text-sm text-text-secondary">Carregando formulário...</div>}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}
