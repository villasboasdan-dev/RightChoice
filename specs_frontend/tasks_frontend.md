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

## Fase 7 — Próxima Fase: Renderização Condicional de Mídia (Gate 5 completo)

- [ ] **T701** `src/services/db.ts`: selecionar `texto_apoio_id`, `possui_imagem`,
  `descricao_imagem` e join com `textos_de_apoio`.
- [ ] **T702** Criar `src/components/SupportTextPanel.tsx` (painel/aba recolhível)
  + suíte de testes RTL.
- [ ] **T703** Em `active.tsx`: renderizar `SupportTextPanel` quando houver
  `texto_apoio_id`; exibir `descricao_imagem` como aviso quando `possui_imagem`.
- [ ] **T704** Incluir os novos campos no shape salvo em
  `rightchoice_active_session.questoes_selecionadas`.
- [ ] **T705** Testes RTL para as 3 condições (com texto / com imagem / sem mídia).

---

## Ordem de execução

```text
Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6   (concluídas 2026-08-26)
                                              Fase 7   (Próxima Fase)
```
