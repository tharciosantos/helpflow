# AGENTS.md — HelpFlow

## Visão Geral

- Sistema de help desk multi-tenant (`CLIENT` / `AGENT`) em Next.js 16 (App Router), React 19, JavaScript (ES2022), Tailwind CSS v4, Prisma 6 + PostgreSQL, NextAuth v4 (JWT), Zod 4, Sonner, Upstash Redis (fallback em memória) e Nodemailer.
- Testes: Vitest com **331 testes** unitários de funções puras em `src/lib/` (ambiente `node`, sem jsdom/Testing Library) e Cypress E2E com 10 specs / **55 cenários** em `cypress/e2e/`.
- Node: `>=22.23.4`.

## Comandos de Validação

Rodar nesta ordem antes de commitar/abrir PR:

```bash
npx prisma generate   # 1. Valida schema e gera Prisma Client
npm run lint          # 2. ESLint (flat config)
npm run test:run      # 3. Vitest (CI roda generate + lint + test:run)
npm run build         # 4. prisma migrate deploy && next build
```

- Atenção: `npm run build` executa `prisma migrate deploy` no banco de `DATABASE_URL`.
- Dev: `npm run dev` | Seed idempotente: `npm run db:seed` | E2E: `npm run cypress:run`.

## Guardrails Críticos

- **Multi-tenant & RBAC na aplicação:** isolamento por `companyId` e permissões ficam em `src/lib/ticketAuthorization.js` (fail-closed) e nos filtros Prisma (`where: { companyId }`). **Não existe Supabase RLS** neste projeto.
- **Validação estrita:** toda entrada de API usa schemas Zod em `src/lib/schemas.js` (`.strict()` na criação).
- **Cadastro (`/api/register`):** exige `accountType` explícito (`COMPANY` ou `EMPLOYEE`); funcionário nasce `PENDING` e depende de aprovação por `AGENT` da empresa (`src/lib/approval.js`).
- **Concorrência:** `PATCH /api/tickets/[id]` aceita `expectedUpdatedAt` (retorna `409` em conflito).
- **Terminologia:** UI, mensagens de API e docs usam **"chamado"** (`Ticket` apenas em código/Prisma).
- **Auditoria:** correções de itens `AUD-xx` devem atualizar `docs/AUDITORIA-2026-11-21.md` (não editar `docs/AUDITORIA.md`).
- **Consistência de testes:** `src/lib/__tests__/docsConsistency.test.js` valida as contagens de testes/cenários citadas em `AGENTS.md` e `README.md`.
- **Git:** nunca commitar direto na `main`, nunca usar `--force`; aguardar validação do usuário antes de commit/push.

## Referências Sob Demanda

Leia apenas quando a tarefa exigir:

- Setup local e troubleshooting: `DEVELOPMENT.md`
- Backlog de auditoria: `docs/AUDITORIA-2026-11-21.md`
- Variáveis de ambiente: `.env.example`
- Fluxo Git, Conventional Commits e template de PR: `.agents/skills/git-pr-workflow/SKILL.md`
