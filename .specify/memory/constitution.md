<!--
Sync Impact Report:
- Version change: 1.1.0 -> 1.2.0
- Modified principles:
  - II. Standardized Mobile PWA Layout -> cabeçalho FIXO (tempo + nº da questão +
    matéria sempre visíveis), SEM campo de score; rodapé FIXO com < · Confirma · >
  - IV. State Locking -> a trava passa a ser condicional: "Confirma" trava a
    questão só com feedback imediato ligado; desligado permite reconfirmar
- Added principles:
  - VI. Realismo de Prova (folha de rosto por bloco, cartão de resposta, alertas sonoros)
- Added sections:
  - Autenticação e Dados do Usuário (Tech Stack & Interface Constraints)
- Removed sections: none
-->

# RightChoice Constitution

## Core Principles

### I. Low Cognitive Load & Mobile-First UX
The user interface MUST prioritize a mobile-first PWA design that minimizes cognitive load during high-repetition practice. Backgrounds MUST remain neutral (e.g., `bg-slate-50`), with vibrant high-contrast colors (green and red) reserved exclusively for correct/incorrect feedback states, and only when the question actually has a gabarito. Typography MUST prioritize clean, readable geometric fonts (Nunito).

### II. Standardized Mobile PWA Layout
The simulator layout MUST have a **fixed header** and a **fixed footer**, with only the question body scrolling.
- **Header** (always visible): close button (`✕`), the block name, the timer (Decorrido · Questão · Restante) and `Questão X de Y` + discipline. There is **no score field** — not even with feedback imediato enabled.
- Below the header, a horizontal progress bar (`rounded-full`).
- **Footer** (always visible): exactly three buttons — `<` (previous), `Confirma` (commit the tentative answer), `>` (next / go to the answer card on the last question).
- The body MUST use a vertical flexbox to stack support text, statement, media, the five options and the auxiliary panels.

### III. Tactile 3D Micro-interactions
Selection buttons MUST simulate physical depth (`border-b-[6px]`) and sink on tap (`active:translate-y-1 active:border-b-[2px]`). A tentative (tapped but not confirmed) option shows an indigo outline; a confirmed option is filled.

### IV. Confirmation & Conditional Locking
Tapping an option is a **tentative** selection. `Confirma` commits it as the answer. When **feedback imediato is ON**, confirming reveals green/red and **locks** the question. When **OFF**, the candidate MAY return to any question, change the option and reconfirm until the exam ends. Double-tap on options is debounced.

### V. Conditional Media Rendering & Accessibility
The layout MUST conditionally render support texts, question images (`imagem_url`) or their textual description, a collapsible "Resumo do Assunto", per-question "Anotações" (≤100 chars) and a collapsible "Origem da questão" (banca · órgão · ano). All interactive states MUST be covered by Jest + React Testing Library.

### VI. Realismo de Prova
The simulator MUST reproduce real-exam friction:
- **Folha de rosto** per block: a full-screen interstitial ("Língua Portuguesa", "Língua Inglesa", "Bloco I", "Bloco II", "Bloco III") the first time the candidate enters each block. The clock keeps running.
- **Alertas sonoros**: an audible cue every 30 minutes of elapsed time and one entering the final 10 minutes — even when the per-question timer is hidden. A preference (`alertas_sonoros`) can mute them.
- **Cartão de resposta**: after the last question, an answer-card screen lists every question with A–E bubbles. Only bubbles the candidate **paints** count; un-painted questions are blank (0). Fill time is measured separately (`tempo_cartao_segundos`).

## Balanceamento
Sessions are balanced by five buckets — Português · Inglês · Bloco I · Bloco II · Bloco III — with fixed targets per duration: **4h = 10/10/20/15/15 (70)**, **2h = 5/5/10/8/7 (35)**, **1h = 4/4/5/4/3 (20)**. A deficit in one bucket is filled from any bucket, with a non-blocking warning. Order is always Português → Inglês → Bloco I → II → III (and, inside a block, the Cronograma order). Source: `Cronograma de Estudos.xlsx`, aba "Banlanceamento".

## Autenticação e Dados do Usuário
Login is **optional** via Google (Supabase Auth). Anonymous use continues on `localStorage`. For a logged-in user, completed sessions (`sessoes`) and notes (`anotacoes`) are written to Supabase under Row Level Security keyed to `auth.uid()`; local data is migrated to the account on first login. Question data (`questoes`/`opcoes`/`concursos`/`textos_de_apoio`) stays read-only via the `anon` key. Active-session state and preferences remain local.

## Tech Stack & Interface Constraints
Next.js (Pages router) + React + TypeScript, TailwindCSS, Jest + React Testing Library (SWC). Supabase (`@supabase/supabase-js` v2) for data and auth. No arbitrary style overrides or unapproved UI libraries (lucide-react for icons is allowed).

## Compliance & Interface Quality Gates
All interface changes undergo automated testing and mobile-viewport validation. Fixed header/footer, the confirmation/locking model, block balancing, the answer card and the sound-alert timing MUST be covered by unit/integration tests before merging.

## Governance
All PRs and design reviews must verify compliance with mobile-first usability, the confirmation model and exam realism. Complexity must be justified. Reference specs in `specs/` and `specs_frontend/`.

**Version**: 1.2.0 | **Ratified**: 2026-08-20 | **Last Amended**: 2026-08-29
