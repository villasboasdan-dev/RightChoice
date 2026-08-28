# Implementation Plan: Dinâmica e UI do Simulado Mobile (Frontend)

**Branch**: `feat-simulado-mvp` | **Last updated**: 2026-08-26 | **Spec**: `specs_frontend/spec_frontend.md`

**Input**: `specs_frontend/spec_frontend.md`, `.specify/memory/constitution.md` (v1.1.0)

**Nota**: O MVP do frontend já foi implementado e está em produção na Vercel. Este
plano documenta a arquitetura real e a **rodada de remediação de conformidade**
(2026-08-26) que alinhou o código aos Gates da Constituição.

## Summary

Interface do simulado em Next.js (Pages Router) + React + TypeScript, estilizada
com TailwindCSS, testada com Jest + React Testing Library (compilador SWC via
`next/jest`). PWA mobile-first com design gamificado: botões táteis 3D, cronômetro
triplo, barra de progresso e trava tátil (debounce) contra duplo-clique. Estado e
pontuação vivem em memória + `localStorage`; o Supabase é acessado somente para
leitura com a chave `anon`.

## Technical Context

| Item | Valor |
|---|---|
| Language/Version | React 18.3 / Next.js 14.2 / TypeScript 5.5 |
| Primary Dependencies | TailwindCSS 3.4, `next/font` (Nunito), lucide-react, `@supabase/supabase-js`, next-pwa |
| Storage | Supabase (leitura, chave `anon`) + `localStorage` (`rightchoice_*`) |
| Testing | Jest 29 + React Testing Library 16 + `@testing-library/jest-dom` (`jest.setup.js`) |
| Target Platform | PWA mobile (viewports iOS/Android Web, ~390 px) |
| Project Type | Aplicação web mobile-first (frontend) |
| Performance Goals | Resposta tátil <50 ms, animações 60 fps, fricção zero |
| Constraints | Debounce ~400 ms na seleção; o frontend nunca grava no banco |
| Scale/Scope | 5 alternativas/questão; pool atual de 70 questões (13 disciplinas); sessões de 1 h/2 h/4 h |

## Arquitetura de componentes (real)

Sem Atomic Design formal. Componentes pequenos e focados; o estado da sessão vive
na página `active.tsx` (não há store global — as preferências são lidas do
`localStorage` sob demanda).

| Componente | Responsabilidade |
|---|---|
| `OptionButton.tsx` | Botão de alternativa tátil 3D (`border-b-[6px]`, afundamento), mapa de cores neutro→indigo/emerald/rose, prop `locked` para o debounce. |
| `Timer.tsx` | Cronômetro triplo: Decorrido · Questão (ocultável) · Restante. Puro (sem timer interno). |
| `WarningToast.tsx` | Aviso não-bloqueante auto-dispensável (fallback de disciplina, EC-001). |
| `pages/index.tsx` | Dashboard: toggles de preferência, 3 modos de sessão, streak e histórico. |
| `pages/simulado/active.tsx` | Sessão ativa: header (`✕` + Score), timer, barra de progresso, tick de 1 s, seleção com debounce, retomada, auto-submit no timeout. |
| `pages/simulado/results.tsx` | Painel de desempenho: pontuação total + barras por disciplina. |
| `lib/balancer.ts` | `scaleDistribution` (escala por duração) + `generateSession` (proporção + fallback) + ordenação por `SPECIFIC_KNOWLEDGE_ORDER`. |
| `services/db.ts` | Cliente Supabase `anon`; `getAllQuestions` com join de `concursos` e `opcoes`. |
| `services/storage.ts` | Wrappers tipados de `localStorage` (prefixo `rightchoice_`). |

## Constitution Check

*GATE: reavaliado em 2026-08-26 contra o código real.*

| Gate | Status pré-remediação | Ação nesta rodada |
|---|---|---|
| 1 — Low Cognitive Load & Mobile-First | ⚠️ Fundo neutro OK, mas **Tailwind não estava conectado** (sem `_app.tsx` nem CSS global com `@tailwind`) e sem fonte arredondada | ✅ Criados `src/styles/globals.css` + `src/pages/_app.tsx`; fonte Nunito via `next/font`; `tailwind.config.js` estende `fontFamily.sans` |
| 2 — Standardized Mobile PWA Layout | ❌ Header sem `✕` e sem Score; barra de progresso usava `currentIdx` (nunca chegava a 100%) | ✅ Header reestruturado (`✕` + Score central + cronômetro); barra passa a refletir `respondidas/total` |
| 3 — Tactile 3D Micro-interactions | ❌ `border-2` + `active:scale-[0.99]` | ✅ `OptionButton` reescrito: `border-b-[6px]` + `active:translate-y-1 active:border-b-[2px]` |
| 4 — State Locking & Double-Action Protection | ❌ Sem trava; `onClick` sobrescrevia a resposta livremente | ✅ Debounce ~400 ms (`isLocking` + `useRef` de timeout em `active.tsx`; prop `locked` em `OptionButton`). Decisão 2026-08-26: sem bloqueio permanente da questão |
| 5 — Conditional Media & Accessibility | ❌ Mídia não renderizada; `simulado.test.tsx` era stub | ✅ `SupportTextPanel` + `<img>` da figura em `active.tsx`; `db.ts` traz `textos_de_apoio`/`imagem_url`; badge A–E em `OptionButton`; testes RTL de `OptionButton`/`Timer`/`SupportTextPanel`. Dados via pipeline ETL com visão (`spec_frontend.md` §7) |

Cronômetro triplo (FR-003 / FR-F010): faltava "Tempo Total Decorrido" → adicionado
em `Timer.tsx`.

## Project Structure

```text
specs_frontend/
├── spec_frontend.md          # Especificação (Spec-Kit)
├── plan_frontend.md          # Este arquivo
├── research_frontend.md      # Tradução visual / decisões
├── tasks_frontend.md         # Tarefas de remediação
└── quickstart.md             # Execução e validação local
specs/data-model.md           # Esquema canônico (SQL + localStorage)

src/
├── components/{OptionButton,Timer,WarningToast}.tsx
├── pages/
│   ├── _app.tsx  _document.tsx  index.tsx
│   └── simulado/{active,results}.tsx
├── lib/balancer.ts
├── services/{db,storage}.ts
└── styles/globals.css
src/__tests__/{balancer,balancer_short}.test.ts
src/__tests__/{preferences,simulado}.test.tsx
jest.setup.js
```

**Structure Decision**: aplicação Next.js na raiz do repositório (sem subpasta
`frontend/`).

## Complexity Tracking

> Sem violações. Apenas Tailwind + lucide-react (ícones). Nenhuma biblioteca de UI
> de terceiros, conforme a Constituição.
