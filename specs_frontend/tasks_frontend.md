# Tasks: Remediação de Conformidade do Frontend

**Input**: `specs_frontend/spec_frontend.md`, `specs_frontend/plan_frontend.md`, `.specify/memory/constitution.md`
**Contexto**: o MVP já está em produção. Estas tarefas fecham as lacunas entre o
código e os Gates da Constituição / a especificação reescrita.

Legenda: `[X]` concluída nesta rodada (2026-08-26) · `[ ]` pendente (Próxima Fase).

---

## Fase 1 — Infraestrutura de estilo (Gate 1)

- [X] **T101** Criar `src/styles/globals.css` com `@tailwind base/components/utilities`.
- [X] **T102** Criar `src/pages/_app.tsx` importando o CSS global e carregando a
  fonte **Nunito** via `next/font/google` (variável `--font-nunito`).
- [X] **T103** Estender `theme.fontFamily.sans` em `tailwind.config.js` para usar
  `var(--font-nunito)` + fallback padrão.
- [X] **T104** Validar via `npm run build` que `.next/static/css/*.css` é gerado
  (não-vazio).

## Fase 2 — Micro-interações táteis (Gates 3 e 4)

- [X] **T201** Reescrever `src/components/OptionButton.tsx`: `border-b-[6px]`,
  `active:translate-y-1 active:border-b-[2px]`, prop `locked` (ignora clique +
  `aria-disabled`), cores neutro→indigo/emerald/rose só após seleção.
- [X] **T202** Em `src/pages/simulado/active.tsx`: estado `isLocking` + `useRef`
  de timeout; `selectOption()` aplica debounce de ~400 ms e grava no
  `localStorage`; passar `locked={isLocking}` aos botões.

## Fase 3 — Layout do header e progresso (Gate 2)

- [X] **T301** Header de `active.tsx`: botão `✕` (à esquerda → `router.push('/')`
  sem limpar `active_session`) + **Score** central.
- [X] **T302** Score: `N pts` quando `feedback_imediato`; senão
  `respondidas/total` (FR-F011).
- [X] **T303** Barra de progresso passa a usar `respondidas/total` em vez de
  `currentIdx/total`.

## Fase 4 — Cronômetro triplo (FR-003 / FR-F010)

- [X] **T401** `src/components/Timer.tsx`: adicionar métrica "Decorrido"
  (`totalElapsedSeconds`); layout de 3 chips; `hideQuestionTime` afeta só a
  métrica "Questão".
- [X] **T402** `active.tsx` passa `session.tempo_total_decorrido_segundos`.

## Fase 5 — Testes (Gate 5)

- [X] **T501** Criar `jest.setup.js` (`@testing-library/jest-dom`) e ativar
  `setupFilesAfterEnv` em `jest.config.js`.
- [X] **T502** Substituir o stub `src/__tests__/simulado.test.tsx` por testes RTL:
  `OptionButton` tem `border-b-[6px]`/`active:translate-y-1`; `onClick` dispara 1×;
  `locked` bloqueia o clique; cor de acerto só após seleção com feedback;
  `Timer` renderiza 3 métricas e oculta "Questão" com `hideQuestionTime`.
- [X] **T503** Manter o teste de ordenação por disciplina em
  `src/__tests__/balancer.test.ts` (Português → Inglês → Cronograma).

## Fase 6 — Documentação

- [X] **T601** Reescrever `specs_frontend/spec_frontend.md` no padrão Spec-Kit
  (sem `[cite:]`, com FRs numerados e Clarifications).
- [X] **T602** Atualizar `plan_frontend.md` (Constitution Check honesto, estrutura
  real).
- [X] **T603** Atualizar `specs/data-model.md`: tabela `textos_de_apoio` + colunas
  `texto_apoio_id` / `possui_imagem` / `descricao_imagem`; disciplinas de exemplo
  reais.
- [X] **T604** Criar `specs_frontend/quickstart.md`.

## Fase 7 — Renderização Condicional de Mídia (Gate 5 completo) — 2026-08-27

- [X] **T701** `src/services/db.ts`: seleciona `possui_imagem`, `descricao_imagem`,
  `imagem_url` + join `textos_de_apoio (id, titulo, conteudo)`; `DBQuestao` atualizado.
- [X] **T702** `src/components/SupportTextPanel.tsx` (painel recolhível) + teste RTL.
- [X] **T703** `active.tsx`: `SupportTextPanel` acima do enunciado; `<img>` da
  figura abaixo (fallback: aviso âmbar com `descricao_imagem`).
- [X] **T704** Shape do `active_session` carrega os campos automaticamente
  (guarda o retorno de `getAllQuestions`).
- [X] **T705** `OptionButton` badge A–E (prop `index`) + testes de badge e painel.

## Fase 8 — Pipeline ETL (fora do frontend, habilita a Fase 7)

- [X] **T801** `scripts/extractors/llm_providers.py`: abstração Gemini/Claude
  (`--provider`, env `EXTRACTOR_PROVIDER`, Claude = `claude-sonnet-5`).
- [X] **T802** `parse_exam.py`: render de página (PyMuPDF) enviado ao modelo com
  visão; `possui_imagem`/`pagina_imagem`/`descricao_imagem`; PNG salvo em
  `<stem>_assets/`.
- [X] **T803** `parse_exam.py`: `sanitize_option_text` remove letra A–E; concurso
  resolvido por CLI > LLM > nome do arquivo (corrige o hardcode TRANSPETRO 2018).
- [X] **T804** `supabase/migrations/20260827120000_media_and_support_texts.sql`.
- [X] **T805** `seed_supabase.py`: upload de imagens ao bucket `question-images`.
- [X] **T806** `scripts/tests/test_parser.py` reescrito (mocks, sem API real).

## Fase 9 — Correções de comportamento + Resumo/Anotações — 2026-08-28

- [X] **T901** `<Toggle>` novo (classes Tailwind válidas) substitui os toggles
  quebrados; 3º toggle "Ver anotações" em `index.tsx`.
- [X] **T902** `balancer.ts`: `bucketOf` + `TARGETS_BY_HOURS` + `generateBalancedSession`
  (alvo fixo 10/10/50 · 5/5/25 · 4/4/12); remove `scaleDistribution`.
- [X] **T903** `OptionButton` prop `revealCorrect`; `active.tsx` só passa
  verde/vermelho quando a questão tem gabarito.
- [X] **T904** `ExitDialog` no `✕` — "continuar depois" vs "cancelar e descartar".
- [X] **T905** Modo revisão `?revisao=1` + `storage.getUltimaSessao/saveUltimaSessao`;
  botão "Revisar questões" em `results.tsx`.
- [X] **T906** `resumo_assunto` (migration `20260828120000` + `db.ts`) +
  `<ResumoAssunto>`; `<AnotacaoField>` (100 chars) + storage de anotações.
- [X] **T907** Testes: balancer (alvos/fallback/ordem), preferences (`ver_anotacoes`,
  anotações), simulado (`Toggle`, `revealCorrect`, `AnotacaoField`).

## Fase 10 — Auth Google, realismo de prova, balanceamento por bloco — 2026-08-29 (v1.2.0)

- [X] **T1001** `balancer.ts`: 5 buckets (`bloco1/2/3`), `bucketLabel`,
  `TARGETS_BY_HOURS` 10/10/20/15/15 · 5/5/10/8/7 · 4/4/5/4/3.
- [X] **T1002** `scoring.ts` (novo) — `pontuar`, `desempenhoPorBloco/Disciplina`.
- [X] **T1003** `alerts.ts` (novo) — Web Audio + `alertaNoTick` pura.
- [X] **T1004** `active.tsx` — cabeçalho/rodapé fixos (`h-[100dvh]`), **sem Score**,
  rodapé `< · Confirma · >`, modelo `tentativa`/`travadas`, `<OrigemConcurso>`,
  `<FolhaRosto>` por bloco, alertas no tick, timeout → `/simulado/cartao`.
- [X] **T1005** `cartao.tsx` (novo) — grade A–E, pintar p/ valer, cronômetro
  próprio, submissão via `userData.addSessao`.
- [X] **T1006** `results.tsx` — "Tempo de cartão", desempenho por bloco,
  `userData.listSessoes()`.
- [X] **T1007** Migration `20260829120000_auth_e_dados_usuario.sql` (`sessoes`/`anotacoes` + RLS).
- [X] **T1008** `auth.ts` + `AuthProvider.tsx` + `_app.tsx`; `userData.ts` (fachada
  local↔Supabase) + `migrarDadosLocais`.
- [X] **T1009** `index.tsx` — login Google, card de stats, histórico recolhível,
  4º toggle "Alertas sonoros". `AnotacaoField` async via `userData`.
- [X] **T1010** Constituição v1.2.0; `spec_frontend.md` §9 (FR-F035…F052);
  `data-model.md` (`sessoes`/`anotacoes`); README (setup OAuth).
- [X] **T1011** Testes: `balancer` (5 blocos), `scoring`, `alerts`,
  `OptionButton tentative`, `OrigemConcurso`, `FolhaRosto`, `preferences`.

---

## Ordem de execução

```text
Fase 1 → 2 → 3 → 4 → 5 → 6   (2026-08-26)   ·   Fase 7 → 8   (2026-08-27)
Fase 9   (2026-08-28)   ·   Fase 10   (2026-08-29)
```
