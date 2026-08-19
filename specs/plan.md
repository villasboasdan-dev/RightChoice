# Implementation Plan: Simulado Mobile MVP

**Branch**: `feat-simulado-mvp` | **Date**: 2026-08-17 | **Spec**: `specs/spec.md`

**Input**: Feature specification from `specs/spec.md` and `specs/PRD.md`

## Summary
Implementation of a mobile-first, installable Web PWA built on Next.js, Tailwind CSS, and Supabase. To ensure low friction and absolute offline resilience, study session states, configurations, and completed historical progress are kept in browser local storage. A secondary Python ETL data pipeline extracts questions from raw PDF exam papers using pdfplumber and regex patterns and loads them into Supabase.

## Technical Context

**Language/Version**: TypeScript (Next.js 14+ / React 18+) | Python 3.11+ (ETL pipeline)

**Primary Dependencies**:
* Frontend: `next-pwa`, `supabase-js`, `lucide-react`
* ETL: `pdfplumber`, `requests`, `pydantic`

**Storage**:
* Remote Questions Database: Supabase PostgreSQL (read-only for the application)
* Client-Side State: Browser `localStorage` (for sessions, settings, and scores history)

**Testing**:
* Frontend: Jest + React Testing Library (mocking localStorage and Supabase calls)
* ETL: `pytest` (mocking PDF extraction and database loads)

**Target Platform**: Mobile Web / Installable Progressive Web Application (PWA)

**Project Type**: Web Application + ETL Data Pipeline

**Performance Goals**:
* High-speed offline session load/reload (< 100ms) by reading active states directly from local storage.
* Smooth 60fps quiz transition animations and high tactile responsiveness for cell phone touchscreen interactions.

**Constraints**:
* Fully operational without server-side writes for user session data (avoiding high BaaS compute/database costs).
* PDF Parser must reliably capture 5 options (A-E) per question with single correct-answer identification.

**Scale/Scope**:
* 3 primary User Stories (4hr exam simulation, 1-2hr rapid repetitions, local preference toggles).
* MVP scope targeted for quick release, designed to handle thousands of historical logs locally per device.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle / Gate | Status | Verification Detail |
| :--- | :--- | :--- |
| **I. Library-First** | **Passed** | ETL extractor logic is isolated into standalone Python library classes for robust testing. |
| **II. CLI Interface** | **Passed** | Python parser and database seed scripts expose clear CLI arguments and stdin/stdout interfaces. |
| **III. Test-First** | **Passed** | Client-side utilities (e.g., scoring logic, balance algorithms) are covered by Jest tests before UI integration. |
| **IV. Integration Testing** | **Passed** | LocalStorage/browser integration and Supabase data contract validations are fully verified. |
| **V. Simplicity** | **Passed** | Absolute alignment with MVP scope; local-first storage design avoids massive database and authentication system bloat. |

---

## Project Structure

### Documentation

```text
specs/
├── plan.md              # This implementation plan
├── spec.md              # Feature specification with clarifications
├── research.md          # Phase 0 output: Core architectural research decisions
├── data-model.md        # Phase 1 output: Client & database schemas
└── quickstart.md        # Phase 1 output: Validation and run guide
```

### Source Code

The project is structured as a dual-module repository separating the Next.js web client and Python ETL scripts.

```text
src/                     # Next.js Frontend App
├── components/          # Reusable UI components
│   ├── Timer.tsx        # Triple-stopwatch (Total, Remaining, Per-Question)
│   ├── OptionButton.tsx # Large touch-friendly alternative buttons
│   └── WarningToast.tsx # Non-blocking proportional fallback alerts
├── pages/               # Page routing (Setup, Active Session, Results)
├── services/            # Client interface integrations
│   ├── db.ts            # Supabase API client queries
│   └── storage.ts       # LocalStorage schemas and parsing utilities
└── lib/                 # Pure utility logic
    └── balancer.ts      # Rand-weighted discipline selection and fallback logic

scripts/                 # Python ETL pipeline
├── extractors/          
│   └── parse_exam.py    # pdfplumber and regex extraction logic
└── uploaders/           
    └── seed_supabase.py # Seeding questions into Supabase
```

**Structure Decision**: Web application with adjacent scripts. Source code resides in `src/` (Next.js app) and `scripts/` (data pipeline) for clear distinction of dependencies and running environments.

---

## Complexity Tracking

> *No complexity violations detected. The architecture remains strictly simple and aligns perfectly with the Project Constitution.*


Replaced

NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anon_key_mock_data
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321