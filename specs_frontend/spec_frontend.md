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

### Session 2026-08-28 (correções de comportamento)
- **Proporção por duração** deixa de ser percentual e passa a **alvo fixo por
  bucket** (Português / Inglês / Conhecimentos Específicos): 4 h = 10+10+50 (70),
  2 h = 5+5+25 (35), 1 h = 4+4+12 (20). Déficit numa faixa é completado com sobras
  de qualquer bucket + toast.
- **Sair do simulado**: `✕` abre um modal com "Sair e continuar depois" (mantém
  `active_session`) e "Cancelar e descartar" (`clearActiveSession`, não entra no
  histórico).
- **Feedback só com gabarito**: verde/vermelho só aparece quando a questão tem
  alguma opção `is_correta`. Provas Cesgranrio sem gabarito → seleção fica só
  "selecionada" (índigo), mesmo com `feedback_imediato` ligado.
- **Revisão**: `/simulado/active?revisao=1` reabre a última sessão concluída
  (`rightchoice_ultima_sessao`), travada, com gabarito (se houver), Resumo e
  Anotações; sem cronômetro.
- **Resumo do Assunto** (`questoes.resumo_assunto`): texto explicativo por questão
  (gerado por IA em fase futura), visível só na revisão ou com `feedback_imediato`.
- **Anotações**: campo livre de até 100 caracteres por questão, salvo em
  `rightchoice_anotacoes` (persiste entre sessões). Pref `ver_anotacoes` controla
  se aparece durante o simulado; na revisão está sempre disponível.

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
Simulados curtos com **alvo fixo**: 1 h = 4 Português + 4 Inglês + 12 Específicas
(20); 2 h = 5 + 5 + 25 (35).
**Independent Test**: selecionar "1 Hora" → a sessão tem exatamente 20 questões na
proporção 4/4/12, ordenadas Português → Inglês → Específicas.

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
- **FR-F007**: O botão `✕` DEVE abrir um modal (`ExitDialog`) com duas ações:
  "Sair e continuar depois" (mantém `rightchoice_active_session`) e "Cancelar e
  descartar" (`storage.clearActiveSession()`; a tentativa não entra no histórico).
  Tocar fora fecha o modal. No modo revisão, `✕` volta direto à home.
- **FR-F008**: Abaixo do header DEVE haver uma barra de progresso horizontal
  (`rounded-full`) refletindo `respondidas / total`.
- **FR-F009**: O corpo DEVE usar flexbox vertical (`flex-col`) preenchendo a tela
  (`min-h-screen`).
- **FR-F010**: O cronômetro DEVE ser triplo: Tempo Total Decorrido, Tempo na
  Questão Atual (ocultável via `ocultar_tempo_questao`) e Tempo Restante.
- **FR-F011b**: Verde/vermelho (`feedback_imediato` ou revisão) só se aplica
  quando a questão tem alguma opção `is_correta`; sem gabarito a seleção fica
  neutra (índigo).
- **FR-F011**: O **Score** exibe `N pts` (acertos) quando `feedback_imediato`
  está ligado; caso contrário `respondidas/total`.

### Ordenação e balanceamento
- **FR-F012**: As questões da sessão DEVEM ser ordenadas por Língua Portuguesa →
  Língua Inglesa → conhecimentos específicos na ordem de `SPECIFIC_KNOWLEDGE_ORDER`
  (`src/lib/balancer.ts`). Disciplinas fora da lista vão ao final.
- **FR-F013**: `generateBalancedSession(pool, hours)` (`src/lib/balancer.ts`)
  classifica cada questão em bucket via `bucketOf()` e aplica o alvo fixo de
  `TARGETS_BY_HOURS` (4 h: 10/10/50 · 2 h: 5/5/25 · 1 h: 4/4/12). Déficit num
  bucket é completado com sobras de qualquer bucket → `hasFallback` + toast.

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

---

## 8. Revisão, Resumo do Assunto e Anotações — implementado 2026-08-28

- **FR-F027**: Ao finalizar/expirar, `finishSession` grava a sessão em
  `rightchoice_ultima_sessao` (além do histórico) antes de `clearActiveSession()`.
- **FR-F028**: `/simulado/active?revisao=1` carrega `rightchoice_ultima_sessao`,
  não toca em `active_session`, oculta o cronômetro, trava as alternativas e passa
  `revealCorrect` (marca a correta em verde e a marcada-errada em vermelho, se há
  gabarito). Navegação Anterior/Próxima; a última questão leva a `/simulado/results`.
- **FR-F029**: `results.tsx` mostra "Revisar questões" quando
  `storage.getUltimaSessao()` existe.
- **FR-F030**: `questoes.resumo_assunto` (TEXT, nullable) → `db.ts`/`DBQuestao`.
  `<ResumoAssunto>` mostra o texto ou o placeholder "será gerado com IA". Botão
  "Resumo do Assunto" visível só se `revisao || feedback_imediato`.
- **FR-F031**: `<AnotacaoField>` — `<textarea maxLength={100}>` com contador,
  autosave em `rightchoice_anotacoes` (`Record<questaoId,string>`) via
  `storage.saveAnotacao` (trunca em `ANOTACAO_MAX`). Texto vazio remove a chave.
- **FR-F032**: Pref `ver_anotacoes` (`DEFAULT_PREFERENCES.ver_anotacoes = false`)
  — 3º toggle na home. Desligada ⇒ sem UI de anotação no simulado ativo; a revisão
  sempre mostra o campo.
- **FR-F033**: Os toggles da home usam o componente `<Toggle>` (classes Tailwind
  válidas — `w-11 h-6` / `w-5 h-5` / `translate-x-5`). As classes antigas
  (`h-6.5`, `w-4.5`, `left-6.5`) não existem e deixavam o controle sem área de clique.
- **FR-F034**: Cobertura Jest/RTL: `Toggle`, `OptionButton revealCorrect`,
  `AnotacaoField` (limite 100 + persistência), `generateBalancedSession` (alvos
  fixos, fallback, ordem), storage de anotações.

---

## 9. Auth, realismo de prova e balanceamento por bloco — implementado 2026-08-29 (v1.2.0)

### Balanceamento (revoga FR-F013 anterior)
- **FR-F035**: `src/lib/balancer.ts` classifica em 5 buckets via `bucketOf()`
  (`portugues`, `ingles`, `bloco1`, `bloco2`, `bloco3` — mapeados de
  `SPECIFIC_KNOWLEDGE_ORDER`). `TARGETS_BY_HOURS`: 4h 10/10/20/15/15 (70) ·
  2h 5/5/10/8/7 (35) · 1h 4/4/5/4/3 (20). Déficit num bloco completa de qualquer
  bloco + `hasFallback`. Ordem: Português → Inglês → Bloco I → II → III, e dentro
  do bloco por `getDisciplineOrder`.

### Cabeçalho fixo e rodapé (revoga FR-F011/FR-F011b — sem Score)
- **FR-F036**: `active.tsx` usa `h-[100dvh] flex flex-col`; `<header>` e `<footer>`
  são `flex-shrink-0`, só o `<main>` rola. O header mostra **sempre** `✕`, o rótulo
  do bloco, o cronômetro triplo e `Questão X de Y · disciplina`. **Nenhum campo de
  Score.** O chip "Questão" do cronômetro ainda respeita `ocultar_tempo_questao`.
- **FR-F037**: Rodapé fixo com 3 botões: `<` (anterior, desabilitado na 1ª),
  `Confirma`, `>` (próxima; na última questão → `/simulado/cartao`, ou resultados
  na revisão).

### Modelo "Confirma" + trava condicional
- **FR-F038**: Tocar numa alternativa define `tentativa[questaoId]` (contorno
  índigo, `OptionButton` prop `tentative`), **não** grava a resposta.
- **FR-F039**: `Confirma` grava `tentativa` em `respostas_usuario` + persiste.
  Com `feedback_imediato` e gabarito → revela cor e adiciona a questão a `travadas`
  (não editável). Sem feedback → pode voltar (`<`), trocar e reconfirmar à vontade.
  `Confirma` fica desabilitado sem tentativa nova ou se a questão está travada.

### Origem da questão
- **FR-F040**: `<OrigemConcurso>` — botão recolhível abaixo do enunciado que
  mostra `concursos.orgao · concursos.banca · concursos.ano`.

### Folha de rosto por bloco
- **FR-F041**: `<FolhaRosto>` — overlay full-screen com o nome do bloco
  (`bucketLabel`) + "toque para começar", exibido ao entrar pela 1ª vez em cada
  bloco (`blocosVistos` em ref). O cronômetro continua correndo por baixo.
  Não aparece no modo revisão.

### Alertas sonoros
- **FR-F042**: `src/services/alerts.ts` — bipes via Web Audio (`unlockAudio()` no
  1º toque). `alertaNoTick()` (pura, testável): "meia-hora" a cada
  `tempoDecorrido % 1800 === 0`; "dez-minutos" quando `tempoRestante === 600`;
  cada marco dispara 1×. Roda mesmo com `ocultar_tempo_questao` ligado.
- **FR-F043**: Pref `alertas_sonoros` (`DEFAULT_PREFERENCES` = `true`) — 4º toggle
  na home.

### Cartão de resposta
- **FR-F044**: `src/pages/simulado/cartao.tsx` — após a última questão (ou timeout
  → `?timeout=1`). Cronômetro próprio (`tempo_cartao_segundos`); o `tempo_restante`
  principal congela. Grade de questões: `Nº` + bolhas A–E. A alternativa marcada no
  simulado aparece como contorno índigo (dica); tocar **pinta** (escuro) e grava
  em `cartao_respostas`; tocar de novo desmarca.
- **FR-F045**: "Submeter cartão" — se houver questões não pintadas, confirmação.
  Pontua sobre `cartao_respostas` (`src/lib/scoring.ts`); grava a sessão via
  `userData.addSessao` com `tempo_cartao_segundos` e `desempenho_por_bloco`;
  `saveUltimaSessao` (com `cartao_respostas`); `clearActiveSession`; → resultados.
- **FR-F046**: `results.tsx` mostra "Tempo de cartão" e o desempenho por bloco
  (fallback: por disciplina). Lê via `userData.listSessoes()`.

### Autenticação Google (opcional)
- **FR-F047**: `src/services/auth.ts` (`signInWithOAuth({provider:'google'})`,
  `signOut`, `onAuthChange`); `src/context/AuthProvider.tsx` (contexto
  `{user, loading, signIn, logout}`) envolve o app em `_app.tsx`.
- **FR-F048**: `src/services/userData.ts` — fachada: **logado** → tabelas Supabase
  `sessoes`/`anotacoes` (RLS `auth.uid()`); **anônimo** → `localStorage`.
  API: `listSessoes`, `addSessao`, `getAnotacao`, `saveAnotacao`, `stats()`.
- **FR-F049**: No 1º login, `migrarDadosLocais()` faz upsert do
  `session_history`/`anotacoes` locais para a conta e marca `rightchoice_migrado`.
- **FR-F050**: Home — "Entrar com Google" (deslogado) / nome + "Sair" (logado);
  card de stats do logado (nº de simulados · % média · **tempo médio/questão** ·
  **anotações feitas**); **histórico recolhível** (fechado por padrão).
- **FR-F051**: `AnotacaoField` passa a usar `userData` (async, debounce 500 ms).

### Cobertura
- **FR-F052**: Jest/RTL: `balancer` (5 blocos, alvos, fallback, ordem),
  `scoring` (só o pintado conta; branco = 0; desempenho por bloco), `alerts`
  (`alertaNoTick`), `OptionButton` `tentative`, `OrigemConcurso`, `FolhaRosto`,
  `preferences` (`alertas_sonoros`), `AnotacaoField` (debounce).
