---
name: git-pr-workflow
description: GitHub Flow, Conventional Commits, and Gold Standard Pull Request template for HelpFlow. Use when creating branches, committing changes, or opening a Pull Request.
---

# Git & Pull Request Workflow — HelpFlow

## Branches e Commits

- Sempre partir da `main` atualizada; usar `feat/`, `fix/`, `refactor/`, `docs/`, `chore/`, `test/`.
- Nunca commitar direto na `main` nem usar `git push --force`.
- Apresentar alterações e aguardar validação do usuário antes de commit/push.
- Commits atômicos em Conventional Commits: `tipo(escopo): descrição concisa (≤ 72 chars)`.
- Não misturar correção de bug com refactor no mesmo PR.

## Pull Request (Gold Standard)

- **Título:** `tipo(escopo): descrição concisa no presente do indicativo (≤ 72 chars)`.
- **Sem emojis** no título, cabeçalhos ou listas.
- **Resumo:** 1 a 3 frases densas citando rotas, componentes ou módulos afetados.
- **Changelog:** verbos na 3ª pessoa do presente (_Adiciona_, _Atualiza_, _Corrige_, _Remove_, _Revoga_). Agrupar apenas pelas categorias presentes.
- **Como Testar:** começar por `1. Rode npm run dev.` e indicar rotas/ações exatas.
- **Checklist:** executar cada comando no terminal (exit code 0) antes de marcar `[x]`.

### Template Oficial

```markdown
## Resumo

<!-- 1 a 3 frases diretas citando módulos/rotas afetados e o impacto. -->

## Tipo de Mudança

- [ ] Feature
- [ ] Fix
- [ ] Refactor
- [ ] Docs
- [ ] Test
- [ ] Chore

## Changelog

### Features

- <!-- Verbo no presente + entrega objetiva -->

## Como Testar

1. Rode `npm run dev`.
2. Abra `<!-- rota (ex: /dashboard) -->` e confira `<!-- comportamento esperado -->`.

## Checklist

- [ ] Build passa (`npm run build`)
- [ ] Lint passa (`npm run lint`)
- [ ] Testes passam (`npm run test:run`)
- [ ] Prisma Client gerado sem erros (`npx prisma generate`)
- [ ] Apenas arquivos do escopo alterados
```
