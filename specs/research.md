# Research & Decisions: Simulado Mobile MVP

This document records key technical decisions, research findings, and architectural choices for the Simulado Mobile MVP.

## Core Architectural Decisions

### 1. Anonymous Local Storage Architecture
* **Decision**: All active session states, configuration preferences, and historical session logs will be stored client-side in `localStorage`.
* **Rationale**:
  * **Zero Friction**: Candidates do not need to register or log in to use the application, which increases adoption.
  * **Offline/Transit Resilience**: Allows study sessions on subways, buses, or areas with poor internet connection without session-saving failures.
  * **Lower Backend Costs**: Drastically reduces database write load on Supabase.
* **Alternatives Considered**:
  * *Supabase-based Auth & Progress*: Rejected for the MVP because of high setup overhead and latency/offline issues.

### 2. Client-Side Data Schema
* **Decision**: We will define three distinct local storage schemas:
  * `simulado_active_session`: Captures the current question, selected answers, elapsed time, and metadata.
  * `user_preferences`: Stores persistent user preferences (such as instant feedback active and timer visibility).
  * `session_history`: A list of completed session records.
* **Rationale**: Separating concerns allows easy clearing of temporary active state while preserving historical progress and user preferences.
* **Alternatives Considered**:
  * *Single monolithic state*: Rejected because it increases parse/stringify overhead and risks data corruption.

### 3. Proportional Question Fallback Algorithm
* **Decision**: If a discipline question pool has fewer questions than the target proportion requires, the deficit is filled using random questions from other disciplines, and a non-blocking UI warning (toast) is shown.
* **Rationale**: Guarantees the candidate can complete a full-length study session (e.g., 4 hours, 100 questions) even if the question database is still being populated.
* **Alternatives Considered**:
  * *Strict Blocking*: Rejected because it prevents candidates from studying if the database is partially complete.
  * *Downscaling*: Rejected because it alters the stamina training aspect of the 1, 2, or 4-hour sessions.

### 4. Strict Timer Auto-Submit Behavior
* **Decision**: When the session timer reaches zero, the interface will lock inputs and automatically transition to the results page, scoring only answered questions.
* **Rationale**: Replicates the strict, high-pressure constraints of the actual Cesgranrio/Petrobras exam.
* **Alternatives Considered**:
  * *Overtime Continuation*: Rejected because MVP focuses on realistic simulation and time-management discipline.

### 5. Python-Based ETL Pipeline (pdfplumber + Regex)
* **Decision**: Parse PDF question packets using `pdfplumber` to extract clean text, followed by Regex patterns to separate question headers, bodies, options (A-E), and answers.
* **Rationale**: Python has robust libraries for text processing and PDF parsing. The pattern of 5-option multiple-choice questions in Cesgranrio exams is highly structured, making regex highly reliable.
* **Alternatives Considered**:
  * *Manual Database Entry*: Rejected as too slow and error-prone for a target database of hundreds of questions.
