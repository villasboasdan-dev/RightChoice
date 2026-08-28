# Feature Specification: Dinâmica e UI do Simulado Mobile (Frontend)

**Feature Branch**: `feat-simulado-mvp`
**Status**: Active (remediação de conformidade)
**Input**: `specs/PRD.md`, `specs/spec.md`, `.specify/memory/constitution.md` (v1.1.0)
**Escopo**: Camada de interface (Next.js Pages Router) do simulado. A lógica de
seleção/balanceamento vive em `src/lib/balancer.ts`; a persistência local em
`src/services/storage.ts`; o acesso ao Supabase (chave `anon`, somente leitura) em
`src/services/db.ts`.

---

## 1. Overview

O frontend do RightChoice é um PWA mobile-first para prática de alta repetição de
questões da banca Cesgranrio (Petrobras/Transpetro). O foco é fricção zero no
toque, gestão rigorosa de tempo e um design "gamificado lite". Toda a pontuação e o
progresso são mantidos **apenas no dispositivo** (`localStorage`); o frontend nunca
grava respostas no banco.

---

## 2. Clarifications

### Session 2026-08-17 (herdadas de `specs/spec.md`)
- Sessão anônima, progresso somente local (`localStorage`), resiliente a reload.
- Déficit de questões numa disciplina → preencher com questões aleatórias de outras
  disciplinas + toast não-bloqueante (EC-001).
- Preferências do usuário persistem entre sessões (`rightchoice_user_preferences`).
- Tempo restante zerado → auto-submit + trava + redireciona para resultados.
- Histórico de sessões concluídas persistido em `rightchoice_session_history`.

### Session 2026-08-26 (frontend)
- **Trava de estado (UI-04)**: a proteção contra duplo-clique é um **debounce
  transitório (~400 ms)** na seleção de alternativa. Não há bloqueio permanente da
  questão — o candidato pode revisar e trocar a resposta via navegação
  Anterior/Próxima.
- **Score no header**: exibe **pontos acumulados** (`N pts`) quando
  `feedback_imediato` está ligado; caso contrário exibe `respondidas/total`, para
  não revelar o gabarito antecipadamente.
- **Ordenação das questões**: dentro da sessão, as questões são ordenadas por
  Língua Portuguesa → Língua Inglesa → conhecimentos específicos na ordem do
  "Cronograma de Estudos" (constante `SPECIFIC_KNOWLEDGE_ORDER` em `balancer.ts`),
  não embaralhadas.
- **Mídia condicional (`possui_imagem` / `texto_apoio_id`)**: implementada
  (seção 7, 2026-08-27). Textos de apoio em painel recolhível; imagens das questões
  renderizadas do PDF (pipeline com visão) e hospedadas no Supabase Storage.
- **Tipografia**: fonte arredondada = **Nunito** (via `next/font/google`).

---

## 3. User Scenarios & Testing

### User Story 1 — Simulado Completo de Resistência (4 horas) (P1) 🎯 MVP
O candidato inicia uma sessão de 4 h com 100% da proporção do edital e a conclui,
simulando a prova real.
**Independent Test**: selecionar "4 Horas Completo" na home → a sessão ativa carrega
com todas as questões do pool, empilhadas verticalmente, na ordem de disciplinas
definida; a barra de progresso avança conforme respostas; ao finalizar (ou zerar o
tempo) redireciona para `/simulado/results`.

### User Story 2 — Sessões Curtas e Repetição Rápida (P1)
Simulados de 1 h (25%) ou 2 h (50%) mantendo a mesma proporção de disciplinas.
**Independent Test**: selecionar "1 Hora" → total de questões reduz a ~25% do pool
(`scaleDistribution`), mantém proporção por disciplina e aplica a mesma ordenação.

### User Story 3 — Configuração de Fricção e Tempo (P2)
Antes de iniciar, o candidato oculta o tempo por questão e escolhe feedback
imediato (verde/vermelho ao tocar) ou apenas no final.
**Independent Test**: alternar os toggles na home → recarregar → estado persiste;
numa sessão com feedback imediato, tocar numa alternativa revela a cor
instantaneamente sem reload.

---

## 4. Functional Requirements

### Interação e alternativas (UI-01)
- **FR-F001**: O componente de questão DEVE exibir exatamente 5 alternativas em
  botões táteis, empilhados verticalmente, simétricos e equidistantes.
- **FR-F002**: As alternativas DEVEM usar profundidade mecânica 3D
  (`border-b-[6px]`) e afundar ao toque (`active:translate-y-1
  active:border-b-[2px]`).
- **FR-F003**: A seleção de uma alternativa DEVE aplicar um debounce (~400 ms)
  durante o qual novos cliques são ignorados e os botões ficam visualmente
  travados (`aria-disabled`).

### Cores e feedback (UI-02)
- **FR-F004**: As alternativas carregam em tons neutros (branco/`slate`). Cores
  saturadas surgem **somente após interação**: `indigo` para seleção sem feedback,
  `emerald` para acerto e `rose` para erro (apenas quando `feedback_imediato`).
- **FR-F005**: O fundo da aplicação DEVE permanecer neutro (`bg-slate-50`).

### Layout e hierarquia mobile (UI-03)
- **FR-F006**: O header da sessão ativa DEVE conter: botão de saída (`✕`) à
  esquerda, **Score** centralizado e o cronômetro logo abaixo.
- **FR-F007**: O botão `✕` retorna à home (`/`) **sem** limpar
  `rightchoice_active_session`, permitindo retomar a sessão depois.
- **FR-F008**: Abaixo do header DEVE haver uma barra de progresso horizontal
  (`rounded-full`) refletindo `respondidas / total`.
- **FR-F009**: O corpo DEVE usar flexbox vertical (`flex-col`) preenchendo a tela
  (`min-h-screen`).
- **FR-F010**: O cronômetro DEVE ser triplo: Tempo Total Decorrido, Tempo na
  Questão Atual (ocultável via `ocultar_tempo_questao`) e Tempo Restante.
- **FR-F011**: O **Score** exibe `N pts` (acertos) quando `feedback_imediato`
  está ligado; caso contrário `respondidas/total`.

### Ordenação e balanceamento
- **FR-F012**: As questões da sessão DEVEM ser ordenadas por Língua Portuguesa →
  Língua Inglesa → conhecimentos específicos na ordem de `SPECIFIC_KNOWLEDGE_ORDER`
  (`src/lib/balancer.ts`). Disciplinas fora da lista vão ao final.
- **FR-F013**: A quantidade-alvo por disciplina escala com a duração
  (4 h = 100%, 2 h = 50%, 1 h = 25%), com mínimo de 1 por disciplina presente
  (`scaleDistribution`).

### Estado e integração (UI-04)
- **FR-F014**: O frontend consome apenas a chave `anon` do Supabase e **nunca**
  grava respostas no banco.
- **FR-F015**: Pontuação e progresso DEVEM viver no estado em memória +
  `localStorage` (`rightchoice_active_session`), salvos a cada tick e a cada
  resposta.
- **FR-F016**: Ao montar a sessão, se já existir `active_session` com questões,
  DEVE retomá-la posicionando na primeira questão não respondida.
- **FR-F017**: Preferências DEVEM persistir em `rightchoice_user_preferences`.
- **FR-F018**: Ao zerar o Tempo Restante, a sessão DEVE ser finalizada
  automaticamente: trava respostas, grava o resumo em
  `rightchoice_session_history` e redireciona para `/simulado/results`.

### Qualidade
- **FR-F019**: Os estados táteis, o debounce/trava e a renderização condicional de
  cores DEVEM ser cobertos por testes Jest + React Testing Library.
- **FR-F020**: A tipografia DEVE usar a fonte arredondada Nunito, herdada via
  `font-sans` (configurado em `tailwind.config.js` + `src/pages/_app.tsx`).

---

## 5. Key Entities (consumidas do banco — somente leitura)

- **Concurso** (`concursos`): banca, órgão (Petrobras/Transpetro), ano.
- **Questao** (`questoes`): enunciado, disciplina, `concurso_id`,
  `texto_apoio_id?`, `possui_imagem`, `descricao_imagem?`.
- **Opcao** (`opcoes`): texto, `is_correta`, `questao_id`.
- **TextoDeApoio** (`textos_de_apoio`): título, conteúdo, `concurso_id` (seção 7).

Esquemas completos (SQL + `localStorage`) em [`specs/data-model.md`](../specs/data-model.md).

---

## 6. Edge Cases

- **EC-001**: Disciplina com questões insuficientes → completar déficit com
  questões aleatórias de outras disciplinas + `WarningToast` não-bloqueante
  (`generateSession` retorna `hasFallback: true`).
- **EC-002**: `getAllQuestions()` retorna vazio → tela de erro com CTA "Voltar ao
  Início" (banco não semeado / variáveis de ambiente ausentes).
- **EC-003**: Reload durante a sessão → retomar sem perda de tempo/respostas
  (FR-F015/FR-F016).
- **EC-004**: `feedback_imediato` desligado → Score nunca revela acertos durante a
  sessão (FR-F011).

---

## 7. Renderização Condicional de Mídia (Gate 5) — implementado 2026-08-27

- **FR-F021**: `src/services/db.ts` → `getAllQuestions()` seleciona
  `possui_imagem, descricao_imagem, imagem_url` e faz join com
  `textos_de_apoio (id, titulo, conteudo)`; `DBQuestao` reflete esses campos.
- **FR-F022**: Quando a questão tem texto de apoio, `SupportTextPanel`
  (`src/components/SupportTextPanel.tsx`) renderiza o texto num painel recolhível
  **acima do enunciado**, com fundo neutro (`bg-slate-50`, `rounded-2xl`).
- **FR-F023**: Quando `possui_imagem` e há `imagem_url`, a figura é exibida
  (`<img className="max-w-full rounded-xl">`) logo abaixo do enunciado. Sem
  `imagem_url` mas com `descricao_imagem`, exibe aviso textual âmbar.
- **FR-F024**: `rightchoice_active_session.questoes_selecionadas` carrega os novos
  campos automaticamente (guarda o retorno de `getAllQuestions`).
- **FR-F025**: As alternativas exibem o badge circular A–E derivado da posição
  (`OptionButton` prop `index`) — padronização única (o extrator remove a letra do
  texto).
- **FR-F026**: Cobertura Jest/RTL: `SupportTextPanel` (mostrar/recolher) e badge
  A–E em `src/__tests__/simulado.test.tsx`.

Origem dos dados: pipeline ETL (`scripts/extractors/parse_exam.py` com visão) +
`seed_supabase.py` (upload ao bucket `question-images`). Ver
[`specs/data-model.md`](../specs/data-model.md).
