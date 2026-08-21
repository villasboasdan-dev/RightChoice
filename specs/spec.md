# Feature Specification: Dinâmica e UI do Simulado Mobile

**Feature Branch**: `feat-simulado-mvp`
**Status**: Draft
**Input**: PRD.md

## Clarifications

### Session 2026-08-17
- Q: Should the simulated exam session require user authentication and persist its progress to the database, or should it run anonymously with local-only state? → A: Anonymous localStorage (progress saved locally; resilient to reloads/closed browser; no login required)
- Q: How should the system behave if the database does not contain enough questions in a specific discipline to satisfy the exact percentage proportion for a requested session? → A: Proportional fallback (fill the deficit with random questions from other disciplines, and display a non-blocking warning toast)
- Q: Should the candidate's preferences (e.g., instant feedback toggling, hiding the question timer) be persisted across multiple sessions on the device, or do they reset for every new session? → A: Persistent local preferences (save to localStorage under user_preferences so they persist across future sessions)
- Q: What should happen when the exam's remaining time (Tempo Restante) reaches zero? → A: Auto-submit (forcefully close the session, lock further answers, and redirect immediately to the results/feedback screen)
- Q: Do we need to store a history of completed simulated sessions and their scores on the device for performance tracking, or is history tracking out-of-scope for the MVP? → A: Persistent local history (save completed session summaries—date, duration, score, disciplines—to localStorage under session_history and display a simple history list on the dashboard)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Simulado Completo de Resistência (4 horas) (Priority: P1)
O candidato deve ser capaz de iniciar uma sessão de estudo de 4 horas, contendo 100% da proporção do edital, simulando a experiência real da prova.
**Why this priority**: É o cenário principal (MVP) que define a estrutura base do simulado e os cálculos de balanceamento.
**Independent Test**: Garantir que, ao selecionar a opção "4 horas", o sistema recupere e exiba a quantidade total de questões do edital na proporção correta por disciplina.

### User Story 2 - Sessões Curtas e Repetição Rápida (Priority: P1)
O candidato deve poder realizar simulados reduzidos (1 hora com 25% das questões ou 2 horas com 50%), mantendo obrigatoriamente a mesma proporção de disciplinas do edital.
**Why this priority**: Essencial para a proposta de valor do aplicativo: encaixar o estudo em rotinas de transporte e intervalos.

### User Story 3 - Configuração de Fricção e Tempo (Priority: P2)
Antes de iniciar, o candidato pode configurar a ocultação do tempo gasto na questão atual e definir se deseja receber feedback de acerto/erro imediatamente (cor verde/vermelha) ou apenas no final da sessão.
**Why this priority**: Permite que o usuário personalize a experiência com base no seu nível de ansiedade e estratégia de retenção.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: O sistema DEVE gerar sessões randômicas respeitando a distribuição de disciplinas das provas anteriores.
- **FR-002**: A interface DEVE conter botões largos nas alternativas para viabilizar o toque de fricção zero no celular.
- **FR-003**: O sistema DEVE possuir um cronômetro triplo: Tempo Total Decorrido, Tempo na Questão Atual e Tempo Restante.
- **FR-004**: O sistema DEVE contabilizar 1 ponto por resposta certa, no formato múltipla escolha (5 opções), sem penalidade para o erro.
- **FR-005**: O sistema DEVE salvar o progresso do simulado de forma anônima localmente (`localStorage`), garantindo resiliência contra recarregamentos acidentais ou fechamento do navegador.
- **FR-006**: O sistema DEVE persistir as preferências de configuração do usuário (como exibição do cronômetro da questão e feedback instantâneo) localmente (`localStorage` sob a chave `user_preferences`) para que sejam carregadas por padrão nas sessões futuras.
- **FR-007**: Quando o cronômetro de Tempo Restante chegar a zero, o sistema DEVE finalizar a sessão automaticamente, bloquear novas respostas e redirecionar imediatamente o candidato para a tela de resultados.
- **FR-008**: O sistema DEVE salvar o histórico de simulados concluídos (contendo data, duração, pontuação final e desempenho por disciplina) localmente (`localStorage` sob a chave `session_history`), possibilitando exibir uma lista de progresso no painel inicial do aplicativo.
- **FR-009**: O sistema DEVE apresentar uma barra de progresso visual de preenchimento contínuo no topo do simulado ativo para refletir o andamento atual em relação ao total de questões.
- **FR-010**: O sistema DEVE empregar estilos visuais gamificados baseados em cantos amplamente arredondados (`rounded-xl` / `rounded-full`), sombras suaves para profundidade e cores vibrantes saturadas para sinalizar acerto, erro e seleção.

### Key Entities
- **Concurso**: Define Banca (Cesgranrio), Órgão (Petrobras/Transpetro) e Ano.
- **Questao**: Contém o enunciado, a tag de disciplina associada e a vinculação ao Concurso.
- **Opcao**: Contém o texto da alternativa, indicação se é a resposta correta e vinculação à Questão.

## Edge Cases & Error Handling

- **EC-001**: Se o banco de dados possuir quantidade insuficiente de questões de uma disciplina específica para cumprir o balanceamento do edital, o sistema DEVE preencher o déficit com questões aleatórias de outras disciplinas e exibir um aviso não-bloqueante (toast) informando sobre a adaptação.