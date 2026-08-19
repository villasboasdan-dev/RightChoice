# Tasks: Simulado Mobile MVP

**Input**: Design documents from `/specs/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/api.md

**Tests**: This project uses a Test-First / TDD approach. Unit and integration tests (Jest/React Testing Library for frontend, pytest for Python ETL) must be written and run to verify requirements.

**Organization**: Tasks are grouped by user story to enable independent implementation, testing, and MVP delivery of each increment.

---

## Format: `[ID] [P?] [Story] Description`

* **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
* **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
* Exact file paths are included in descriptions.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure.

- [x] T001 Create project directory structure for Next.js (`src/components/`, `src/pages/`, `src/services/`, `src/lib/`) and Python scripts (`scripts/extractors/`, `scripts/uploaders/`, `scripts/tests/`)
- [x] T002 Initialize TypeScript Next.js project with Tailwind CSS and Next-PWA setup (`package.json`, `next.config.js`)
- [x] T003 [P] Configure ESLint and Prettier for TypeScript and flake8/black for Python
- [x] T004 [P] Initialize Python virtual environment with `pytest`, `pdfplumber`, `pydantic`, `requests` in `requirements.txt`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T005 Setup Supabase database schema by creating a SQL migration script for tables `concursos`, `questoes`, `opcoes` and indices in `supabase/migrations/20260817000000_init_schema.sql`
- [x] T006 [P] Configure environment configuration management (`.env.local` for frontend, `.env` for ETL scripts)
- [x] T007 [P] Implement core database query service in `src/services/db.ts` to interface with Supabase and fetch questions
- [x] T008 [P] Implement basic `localStorage` helper in `src/services/storage.ts` for type-safe key-value operations with the `rightchoice_` prefix
- [x] T009 Implement core PDF parsing logic in Python `scripts/extractors/parse_exam.py` utilizing pdfplumber and regex matching Cesgranrio question headers
- [x] T010 [P] Implement Supabase seed and upload logic in Python `scripts/uploaders/seed_supabase.py`
- [x] T011 Create Python ETL unit/integration test suite in `scripts/tests/test_parser.py` using `pytest` to validate schema-compliance output JSON

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel.

---

## Phase 3: User Story 1 - Simulado Completo de Resistência (4 horas) (Priority: P1) 🎯 MVP

**Goal**: Iniciar uma sessão de simulado de 4 horas com 100% das questões de acordo com a proporção do edital, mantendo o progresso localmente and submetendo automaticamente ao esgotar o tempo.

**Independent Test**: Selecionar "4 horas" no setup, recuperar do Supabase a quantidade completa de questões, verificar a proporção de disciplinas, testar se recarregar a página mantém o estado em localStorage, e testar se o zeramento do cronômetro auto-submete e grava na lista de histórico local.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T012 [P] [US1] Create unit tests in `src/__tests__/balancer.test.ts` to verify weighted random selection algorithm and proportional fallback on question deficits
- [x] T013 [P] [US1] Create integration tests in `src/__tests__/simulado.test.tsx` for US1 simulation lifecycle (start, question answering, reload/resume from localStorage, and timer timeout auto-submit)

### Implementation for User Story 1

- [x] T014 [P] [US1] Implement random-weighted discipline selection and proportional fallback algorithm in `src/lib/balancer.ts` (triggering WarningToast when a deficit occurs)
- [x] T015 [P] [US1] Create large touch-friendly Alternative Button component in `src/components/OptionButton.tsx`
- [x] T016 [P] [US1] Create Triple Stop Watch component `Timer` (elapsed total, per-question, remaining) in `src/components/Timer.tsx`
- [x] T017 [US1] Create non-blocking warning toast UI component `WarningToast` in `src/components/WarningToast.tsx`
- [x] T018 [US1] Create Simulado Setup / Dashboard screen in `src/pages/index.tsx` (allowing selection of "4 horas" and showing previous scores/history)
- [x] T019 [US1] Create Active Session screen in `src/pages/simulado/active.tsx` (exhibits question, alternative buttons, cronômetros, handles local state persistence under `rightchoice_active_session`, and listens to timer = 0 event to lock and redirect)
- [x] T020 [US1] Create Results screen in `src/pages/simulado/results.tsx` (shows overall score, time taken, lists statistics per discipline, clears active state, and saves result to `rightchoice_session_history`)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently.

---

## Phase 4: User Story 2 - Sessões Curtas e Repetição Rápida (Priority: P1)

**Goal**: Oferecer opções de simulados rápidos (1 hora / 25% de questões, ou 2 horas / 50% de questões), respeitando estritamente a proporção de disciplinas do edital.

**Independent Test**: Selecionar a opção de "1 hora" ou "2 horas", iniciar a sessão, verificar que a proporção das disciplinas se mantém idêntica ao edital, e validar se o tempo total inicial é definido corretamente para 60 ou 120 minutos.

### Tests for User Story 2

- [x] T021 [P] [US2] Add Jest unit tests in `src/__tests__/balancer_short.test.ts` to check correct downscaled questions distribution (25% and 50%) preserving exact discipline weights

### Implementation for User Story 2

- [x] T022 [US2] Update scaling down question count logic in balancer utility `src/lib/balancer.ts`
- [x] T023 [US2] Update Setup/Dashboard page UI in `src/pages/index.tsx` to enable 1-hour and 2-hour session selection buttons
- [x] T024 [US2] Integrate session scaling options in Active Session screen `src/pages/simulado/active.tsx` to correctly set initial remaining time (3600s / 7200s) and scale down the retrieved question pool size

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently.

---

## Phase 5: User Story 3 - Configuração de Fricção e Tempo (Priority: P2)

**Goal**: Permitir configurações personalizadas de exibição do cronômetro individual de cada questão e de feedback instantâneo (verde/vermelho) de erro/acerto, persistindo estas escolhas nas preferências de usuário do dispositivo.

**Independent Test**: Acessar as configurações, desativar a exibição do tempo da questão, ativar feedback instantâneo, iniciar um simulado, responder uma questão, validar visualmente o feedback imediato da cor nos botões de alternativas, recarregar o navegador e verificar que as configurações persistem na próxima sessão.

### Tests for User Story 3

- [x] T025 [P] [US3] Create Jest unit/integration tests in `src/__tests__/preferences.test.tsx` to verify preferences serialization, fallback defaults, and visual toggles of per-question timers and answer colors

### Implementation for User Story 3

- [x] T026 [P] [US3] Add preferences parsing and saving methods in storage utility `src/services/storage.ts` using key `rightchoice_user_preferences`
- [x] T027 [P] [US3] Add UI configuration toggle controls in setup dashboard `src/pages/index.tsx` (persisting directly to `rightchoice_user_preferences`)
- [x] T028 [US3] Implement dynamic color feedback (green for correct, red for incorrect) immediately after option click when `feedback_imediato` is true in `src/components/OptionButton.tsx` and `src/pages/simulado/active.tsx`
- [x] T029 [US3] Update the Per-Question Stopwatch in `src/components/Timer.tsx` to conditionally hide/show its interface based on `ocultar_tempo_questao` preference

**Checkpoint**: All user stories should now be independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories.

- [x] T030 [P] Update Service Worker caching configuration in `next.config.js` to ensure reliable offline static resource availability (Next-PWA)
- [x] T031 [P] Refactor and consolidate client storage types in `src/services/storage.ts`
- [x] T032 Perform end-to-end user validation scenarios outlined in `specs/quickstart.md`
- [x] T033 [P] Update project documentation in `README.md` and complete code cleanup

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (US1 → US2 → US3)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - May integrate with US1 components (balancer.ts/storage.ts) but is independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but is independently testable

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel.
- All Foundational tasks marked [P] can run in parallel (within Phase 2).
- Once Foundational phase completes, User Story 1, User Story 2, and User Story 3 can start in parallel (different files, independent features).
- Models, unit tests, and utility libraries within a user story marked [P] can be written in parallel.

---

## Parallel Example: User Story 1

```bash
# Launch balancer logic tests and UI tests in parallel:
Task: "Create unit tests in src/__tests__/balancer.test.ts"
Task: "Create integration tests in src/__tests__/simulado.test.tsx"

# Build utility functions and presentation components in parallel:
Task: "Implement random-weighted discipline selection and proportional fallback in src/lib/balancer.ts"
Task: "Create large touch-friendly Alternative Button in src/components/OptionButton.tsx"
Task: "Create Triple Stop Watch component in src/components/Timer.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (4-hour simulation)
4. **STOP and VALIDATE**: Run unit tests (`npm run test`) and test User Story 1 manually on PWA setup
5. Deploy MVP to Vercel

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (Short sessions)
4. Add User Story 3 → Test independently → Deploy/Demo (Anxiety configurations)
5. Each story adds value without breaking previous stories.
