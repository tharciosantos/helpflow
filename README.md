# HelpFlow · Service Desk Multi-Empresa

**Service desk multi-tenant** — chamados internos, triagem, SLA e privacidade entre colaboradores, com isolamento entre empresas verificado no servidor. Next.js 16 (App Router), React 19, PostgreSQL com Prisma e NextAuth.

[![CI](https://github.com/tharciosantos/helpflow/actions/workflows/ci.yml/badge.svg)](https://github.com/tharciosantos/helpflow/actions/workflows/ci.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![Prisma 6](https://img.shields.io/badge/Prisma-6-2D3748)](https://www.prisma.io)
[![331 testes](https://img.shields.io/badge/testes-331-green)](#qualidade-e-testes)

Um funcionário abre um chamado de RH. Quem pode lê-lo? O HelpFlow verifica primeiro se o chamado pertence à organização da sessão. Depois, verifica se o usuário é o autor ou tem permissão para atender a fila. Uma função de autorização testada nega o acesso quando faltam informações para decidir.

[Experimentar o HelpFlow](https://helpflow.vercel.app/) · [Estudo de caso](https://tharcio-portfolio.vercel.app/projetos/helpflow) · [Decisões de projeto](#decisões-de-projeto)

![Dashboard da Empresa / TI no tema claro neutro, com fila de chamados, filtros unificados e resumo geral](./docs/screenshots/04-dashboard-empresa-ti.png)

---

## Demonstração

1. Entre como **Funcionário** e confira o histórico dos seus chamados.
2. Saia e entre como **Empresa / TI**. Compare a fila da organização com o histórico anterior.
3. Abra um chamado existente e identifique os campos de prioridade e responsável disponíveis para a equipe de TI.

**[helpflow.vercel.app](https://helpflow.vercel.app/)** — na tela de login, o cartão **"Acesso de Demonstração (1-Clique)"** oferece os dois papéis da empresa fictícia `DEMO-2026`; um clique entra na visão escolhida:

| Visão | O que mostra |
|---|---|
| **Empresa / TI** (`AGENT`) | Fila geral da organização, métricas, triagem (status, prioridade, responsável) e membros para atribuição |
| **Funcionário** (`CLIENT`) | Abertura de chamado e histórico **só dos próprios** chamados |

Use os botões de demonstração da tela de login. Não é preciso digitar credenciais ou cadastrar uma conta.

A empresa, as duas contas e chamados de exemplo vêm de `prisma/seed.js` (`npm run db:seed`), idempotente por `upsert` na chave natural (`Company.code` / `User.email`).

### Telas

| Colaborador — só os próprios chamados | Triagem do chamado |
|---|---|
| ![Dashboard do funcionário, com atalho "Só os que abri" e sem controles de triagem](./docs/screenshots/05-dashboard-funcionario-privado.png) | ![Triagem rápida com status, prioridade e responsável, e histórico de eventos abaixo](./docs/screenshots/07-triagem-e-detalhes-ticket.png) |

As duas imagens são o mesmo projeto visto pelos dois papéis: à esquerda, o `CLIENT` só recebe os próprios chamados; à direita, o `AGENT` tria a fila da empresa.

O cadastro tem os dois lados do multi-tenant: criar o espaço da empresa (que recebe o código de convite) ou entrar com o código de uma empresa existente, como conta que nasce pendente até um `AGENT` aprovar.

![Cadastro multi-tenant: criar espaço da empresa ou entrar por código de convite](./docs/screenshots/02-cadastro-multitenant.png)

As capturas usam a empresa fictícia `DEMO-2026` ("HelpFlow Corporativo (Demo)") e as contas "Agente Demo" / "Cliente Demo".

> O app tem tema claro e escuro nativos; o tema claro neutro é o padrão e ambos são renderizados no servidor, sem FOUC.

---

## Decisões de Projeto

A parte que mais importa neste projeto é a que não aparece na tela. Cada linha é uma decisão com o porquê.

| Decisão | O que foi feito | Por quê |
|---|---|---|
| **Isolamento multi-tenant numa função pura, fail-closed** | `canViewTicket()` compara `companyId` do usuário e do ticket; empresa diferente, um lado sem empresa, ou empresa divergente → `false` | RLS de banco não é automatismo aqui: o Prisma conecta com uma credencial única. A barreira está na aplicação, então ela precisa ser **testável por unidade** e errar para o lado do "não". O caso "um lado sem empresa" bloqueia por padrão, em vez de virar regra especial |
| **Privacidade entre colegas na mesma empresa** | `CLIENT` só vê o próprio chamado, ou aqueles em que foi designado responsável; `AGENT` vê a empresa toda | O pedido de RH de um funcionário não pode aparecer para o outro. É uma regra de domínio (quem é dono do quê), não um filtro de UI — por isso mora no mesmo módulo da autorização |
| **Revogação de sessão por `tokenVersion`** | O JWT carrega `tokenVersion`; a redefinição de senha incrementa a coluna e todos os tokens antigos param de valer | Um JWT de 30 dias não pode sobreviver à troca de senha. O `jwt` callback relê a coluna a cada requisição — o custo é uma consulta por chamada autenticada, o ganho é que a sessão é revogável |
| **SLA derivado da prioridade, não digitado** | `dueAt = agora + SLA_HOURS[prioridade]`: Urgente 4h, Alta 24h, Média 72h, Baixa 7 dias. O `AGENT` pode sobrescrever, e o front interpreta o horário **exigindo offset explícito** | Data sem fuso é uma fonte clássica de bug: `new Date('2026-10-20T14:30')` usa o fuso do servidor, e em produção (UTC) o prazo do Brasil apareceria deslocado em 3h. O parser rejeita entrada sem `Z`/`±HH:MM` |
| **"Atrasado" calculado na leitura** | `isOverdue()` compara `dueAt` com o agora; nenhum status de atraso é gravado | Um campo `isOverdue` gravado precisaria de um cron para virar ao longo do dia. Ler na hora não tem estado a sincronizar |
| **Comentários internos fora do alcance do cliente** | `visibility: INTERNAL` só é aceito de `AGENT` — no schema Zod e de novo na rota | Nota interna é área da TI. A dupla checagem é defesa em profundidade para um campo que, se vazasse, exporia a conversa do suporte ao solicitante |
| **Rate limit distribuído com fallback** | Upstash Redis quando configurado; memória como fallback | Em serverless, memória por instância não é um limite global. O Redis resolve; o fallback evita que a ausência do Redis derrube o login |

---

## Controle de Acesso

RBAC e isolamento multi-empresa aplicados nas rotas da API, em cima de funções puras em `src/lib/ticketAuthorization.js`.

| Operação | Funcionário autor | Outro funcionário da mesma empresa | Empresa / TI (`AGENT`) | Outra empresa |
|---|---|---|---|---|
| **Criar chamado** | Sim | Sim | Sim | Sim (na própria) |
| **Visualizar** | Sim | Bloqueado | Sim (todos) | Bloqueado |
| **Comentar** | Sim (exceto `CLOSED`) | Bloqueado | Sim | Bloqueado |
| **Excluir comentário** | Sim (o próprio, exceto `CLOSED`) | Bloqueado | Sim (qualquer da empresa) | Bloqueado |
| **Editar título/descrição** | Sim (se `OPEN`) | Bloqueado | Sim | Bloqueado |
| **Alterar status/prioridade** | Bloqueado | Bloqueado | Sim | Bloqueado |
| **Atribuir responsável** | Bloqueado | Bloqueado | Sim | Bloqueado |
| **Excluir chamado** | Sim (o próprio, se `OPEN`) | Bloqueado | Sim | Bloqueado |

Detalhes que o código cuida e que a tabela não mostra:

- **Recusa sem revelar informação.** Quando o autor legítimo pede para editar um chamado já em atendimento, recebe a explicação real; os demais recebem `Não autorizado` genérico. A mensagem é decidida em `getEditDenialMessage()`.

---

## Rotas de API

| Método | Rota | Acesso |
|---|---|---|
| `POST` | `/api/register` | Público — cria empresa (`AGENT`) ou funcionário pendente (`CLIENT`) |
| `*` | `/api/auth/[...nextauth]` | Público — credenciais e GitHub |
| `POST` | `/api/auth/forgot-password` · `/api/auth/reset-password` | Público |
| `GET` `POST` | `/api/tickets` | Autenticado — listagem e abertura |
| `GET` `PATCH` `DELETE` | `/api/tickets/[id]` | Autenticado + RBAC |
| `GET` `POST` | `/api/tickets/[id]/comments` | Autenticado + RBAC |
| `DELETE` | `/api/tickets/[id]/comments/[commentId]` | Autor ou `AGENT` |
| `GET` | `/api/agents` · `/api/agents/pending` | `AGENT` — membros e contas aguardando aprovação |
| `PATCH` | `/api/agents/pending/[id]` | `AGENT` — aprova ou recusa |
| `GET` `PATCH` | `/api/notifications` · `/api/notifications/[id]` | Autenticado |
| `GET` | `/api/health` | Público — ping real em `SELECT 1` com timeout |
| `GET` | `/api/cron/keep-alive` | `CRON_SECRET` — falha fechado sem ele |

Quem se cadastra com o código de uma empresa nasce `PENDING`: o login recusa e um `AGENT` aprova em `/api/agents/pending`.

---

## Funcionalidades

### Multi-tenancy

- **Criação atômica** de empresa + conta gestora numa transação Prisma.
- **Código corporativo amigável** (`TECH-4821`), com link de convite que preenche o código.
- **Aprovação de contas** — funcionários entram como pendentes até um `AGENT` aprovar.

### Chamados

- **Estados** `OPEN` · `IN_PROGRESS` · `CLOSED`; **prioridades** `LOW` · `MEDIUM` · `HIGH` · `URGENT`.
- **Triagem** de status, prioridade e responsável, no dashboard e na página de detalhes.
- **Comentários** com identificação de papel (`TI / Suporte` × `Funcionário`) e nota interna exclusiva do suporte.
- **Histórico de mudanças** (`TicketHistory`): quem alterou status, prioridade, responsável, título, descrição ou prazo.
- **Edição concorrente protegida** pelo `updatedAt` esperado no `PATCH` — a comparação indica conflito em vez de sobrescrever uma versão desatualizada.

### SLA e métricas

- **Prazo automático** por prioridade, com recálculo opcional ao trocar a prioridade.
- **Atrasados calculados na leitura**, refletindo o estado atual sem cron.
- **`resolvedAt` e `firstResponseAt`** para tempo de resolução e tempo até a primeira resposta.

### Notificações e experiência

- **Sino com polling de 30s**, para atribuição, comentário e mudança de status.
- **Painel responsivo** — bottom-sheet no mobile, flyout no desktop.
- **Design system** com tokens semânticos em Tailwind CSS 4 (paleta neutra minimalista com acentos semânticos para status, prioridade e feedback) e fonte Geist.
- **Tema claro (padrão) e escuro** persistido em cookie e renderizado no servidor, sem FOUC.
- **Acessibilidade** — rótulos semânticos, foco visível, focus trap nos painéis e respeito a `prefers-reduced-motion`.

### Segurança

- **Senhas** com `bcryptjs` (10 rounds); **sessão** JWT com NextAuth propagando `companyId`.
- **Recuperação de senha** com token de alta entropia, 15 minutos de validade, uso único e revogação de todas as sessões anteriores.
- **Headers de segurança** e **validação Zod** em toda rota.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4, React Icons, Sonner |
| Banco | PostgreSQL (Supabase) via Prisma 6 |
| Auth | NextAuth 4 — credenciais + GitHub, sessão JWT |
| Validação | Zod 4 |
| Rate limit | Upstash Redis com fallback em memória |
| E-mail | Nodemailer |
| Testes | Vitest (unit) + Cypress 15 (E2E) |
| CI | GitHub Actions |

---

## Modelagem de Dados

<details>
<summary><strong>Modelos principais do Prisma</strong></summary>

O schema gira em torno de `Company`. `User` pertence a uma empresa (ou a nenhuma, no caso legado), e `Ticket` carrega `companyId` — é essa coluna que a autorização compara.

```prisma
model Company {
  id        String   @id @default(uuid())
  name      String
  code      String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users     User[]
  tickets   Ticket[]
}

model User {
  id             String    @id @default(uuid())
  name           String?
  email          String    @unique
  password_hash  String?
  role           Role      @default(CLIENT)
  auth_provider  String    @default("credentials")
  tokenVersion   Int       @default(0)
  companyId      String?
  company        Company?  @relation(fields: [companyId], references: [id], onDelete: Cascade)

  createdTickets  Ticket[] @relation("TicketAuthor")
  assignedTickets Ticket[] @relation("TicketAgent")
  comments        TicketComment[]
  ticketHistories TicketHistory[]
  notifications   Notification[]
  passwordResets  PasswordReset[]
}

model Ticket {
  id          String   @id @default(cuid())
  title       String
  description String
  status      Status   @default(OPEN)
  priority    Priority @default(MEDIUM)

  companyId   String?
  authorId    String
  agentId     String?

  dueAt           DateTime?
  resolvedAt      DateTime?
  firstResponseAt DateTime?

  comments      TicketComment[]
  histories     TicketHistory[]
  notifications Notification[]
}
```

</details>

---

## Como Executar Localmente

**Pré-requisitos:** Node.js 22.23.4+ e um PostgreSQL acessível (Supabase ou local).

```bash
git clone https://github.com/tharciosantos/helpflow.git
cd helpflow
npm install
cp .env.example .env        # ou: Copy-Item .env.example .env (PowerShell)
npx prisma migrate dev
npm run db:seed             # opcional: empresa DEMO-2026 + chamados de exemplo
npm run dev                 # http://localhost:3000
```

### Variáveis de ambiente

| Variável | Necessária para |
|---|---|
| `DATABASE_URL` · `DIRECT_URL` | Banco — a segunda é usada pelas migrations no Supabase |
| `NEXTAUTH_URL` · `NEXTAUTH_SECRET` | Sessão |
| `UPSTASH_REDIS_REST_URL` · `UPSTASH_REDIS_REST_TOKEN` | Rate limit distribuído (sem elas, memória) |
| `EMAIL_USER` · `EMAIL_PASS` | Recuperação de senha (app password do Gmail) |
| `CRON_SECRET` | Protege `/api/cron/keep-alive` |
| `CYPRESS_TEST_SECRET` | Desbloqueia o seed de dados de teste no E2E |
| `AUTH_GITHUB_ID` · `AUTH_GITHUB_SECRET` | Login social (opcional) |

Nenhum valor do `.env.example` é um segredo real; o `.env` está no `.gitignore`.

---

## Qualidade e Testes

```bash
npm run lint
npm run test:run        # 331 testes unitários em 26 suítes
npm run test:coverage   # cobertura real, sem config de "só passar"
npm run cypress:run     # E2E com a aplicação e o banco no ar
npm run build
```

**331 testes unitários, 331 passando.** Cobertura medida: **92% statements, 90% branches, 96% funções** — quase toda em função pura (`ticketAuthorization`, `sla`, `metrics`, `schemas`, `approval`, `rateLimiter`, `ticketHistory`), que é justamente onde mora a regra que não pode falhar.

**55 cenários E2E em 10 specs** (`cypress/e2e`): autenticação, permissões, tickets, comentários, aprovações, notificações, contrato de cadastro, API e concorrência.

CI em dois jobs: **lint + unit** em Node 22; **Cypress** com banco, migrations e servidor em pé, sobre uma aplicação recém-buildada.

**Limitações declaradas:**

- **A cobertura é de funções puras.** Rotas, callbacks de session e a integração Prisma são exercitados pelo E2E, não pela suíte unitária — 92% não quer dizer 92% do sistema.
- **O E2E usa um banco real de teste** e é lento; um único spec falhando pode ser ambiente, não regressão.
- **O rate limit em memória só vale se o Upstash estiver ausente** — e aí não é um limite global.
- **Não há teste de componente React isolado** (testing-library); a interface é coberta pelo E2E.

---

## Estrutura

<details>
<summary><strong>Árvore de pastas</strong></summary>

```text
src/
├── app/
│   ├── (auth)/              # login, cadastro, recuperação de senha
│   ├── (dashboard)/         # dashboard, criação, edição e detalhes de chamados
│   ├── api/                 # Route Handlers REST
│   └── components/          # ui/ (Button, Input, Card, Alert), TicketList, EditTicketForm, NotificationBell...
├── lib/
│   ├── __tests__/           # 26 suítes unitárias
│   ├── auth.js              # NextAuth, tokenVersion
│   ├── ticketAuthorization.js  # RBAC e isolamento multiempresa
│   ├── sla.js               # prazos, parse de data e "atrasado"
│   ├── metrics.js · notifications.js · ticketHistory.js
│   ├── rateLimiter.js       # Upstash + fallback
│   └── schemas.js           # schemas Zod
prisma/
├── schema.prisma
└── migrations/
cypress/e2e/                 # 10 specs
```

</details>

---

## Autor

**Tharcio Santos** — [GitHub](https://github.com/tharciosantos) · [LinkedIn](https://www.linkedin.com/in/tharcio-santos-dev/) · [Portfólio](https://tharcio-portfolio.vercel.app/)
