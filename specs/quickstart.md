# Quickstart & Validation Guide: Simulado Mobile MVP

This guide outlines runnable scenarios to validate the Simulado Mobile MVP features end-to-end. It details verification prerequisites, commands, and expected outcomes.

## 1. Prerequisites & Setup

Ensure the following environments are installed and configured:
* **Node.js**: v18 or later
* **npm**: v9 or later
* **Python**: v3.11 or later (with `pip`)
* **Supabase CLI**: Local emulation or connection keys configured in `.env.local`

### Initial Installation
```bash
# Clone the repository and install frontend dependencies
npm install

# Setup python virtual environment and install ETL dependencies
python -m venv .venv
source .venv/bin/activate  # Or .venv\Scripts\activate on Windows
pip install pdfplumber requests
```

---

## 2. Validation Scenarios

### Scenario 1: PDF Question Extraction (ETL Pipeline)
* **Goal**: Validate that the Python script successfully parses exam PDFs into structured, schema-compliant JSON.
* **Input**: A mock or official PDF exam (e.g., `tests/fixtures/prova-petrobras-2023.pdf`).
* **Execution**:
  ```bash
  python scripts/extractors/parse_exam.py --input tests/fixtures/prova-petrobras-2023.pdf --output output.json
  ```
* **Expected Outcome**:
  * An `output.json` file is generated matching the [ETL JSON Schema](contracts/api.md#2-etl-output-contract-json-schema).
  * Exactly 5 multiple-choice options (`A` to `E`) are captured for each question, with exactly one marked as `is_correta: true`.

---

### Scenario 2: Supabase Questions Seeding
* **Goal**: Verify parsed questions are successfully uploaded into Supabase with correct foreign keys.
* **Execution**:
  ```bash
  python scripts/uploaders/seed_supabase.py --input output.json
  ```
* **Expected Outcome**:
  * No database constraint errors.
  * DB tables `concursos`, `questoes`, and `opcoes` populated according to the [Database Schema](data-model.md#1-database-schema-supabase-postgresql).

---

### Scenario 3: PWA Offline-First & Local Storage Persistence
* **Goal**: Verify that a simulated study session persists and restores progress correctly, maintaining state on page refresh.
* **Steps to Verify**:
  1. Open the application locally: `npm run dev` and visit `http://localhost:3000`.
  2. Navigate to the Simulado setup screen. Choose a **1 hour (25% questions)** study session.
  3. Start the simulado. Answer the first 3 questions.
  4. Perform a hard browser refresh (`Ctrl+F5` or `Cmd+Shift+R`).
* **Expected Outcome**:
  * The session resumes instantly at question 4.
  * Previously selected answers are preserved, and the elapsed time continues from where it was prior to reload.
  * In the browser dev tools, the `localStorage` key `rightchoice_active_session` conforms to the [Active Session Schema](data-model.md#key-rightchoice_active_session).

---

### Scenario 4: Strict Time-out Auto-Submission
* **Goal**: Ensure the exam forcefully submits and transitions to results once the timer hits zero.
* **Steps to Verify**:
  1. For testing, configure a session duration of **1 minute**.
  2. Start the session, answer a few questions, and wait for the time to expire.
* **Expected Outcome**:
  * Inputs are locked immediately when `Tempo Restante` is zero.
  * The user is automatically redirected to `/simulado/results`.
  * The session state is deleted from `rightchoice_active_session`, and a new entry is saved under `rightchoice_session_history`.

---

## 3. Automated Test Verification

Execute the following commands to run unit and integration tests:

```bash
# Run unit and React integration tests (includes mock LocalStorage and timers check)
npm run test

# Run Python ETL parser tests
pytest scripts/tests/
```
