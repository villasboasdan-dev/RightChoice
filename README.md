# Simulado Mobile MVP (RightChoice)

A mobile-first, installable Web PWA built on Next.js, Tailwind CSS, and Supabase. The goal of this application is to provide a zero-friction, offline-resilient exam preparation tool focusing on high-repetition practice for the Cesgranrio / Petrobras contests.

## Architecture

* **Frontend**: Next.js (TypeScript) + Tailwind CSS + Next-PWA
* **Storage**: 
  * Remote Questions DB: Supabase (PostgreSQL) - Read-only for the client application.
  * Local State: Browser `localStorage` - Holds active session state, user preferences, and historical session logs to ensure offline resilience and reduce database writes.
* **ETL Pipeline**: Python 3.11 scripts using `pdfplumber` and Regex to extract questions from raw PDF exams and load them directly into Supabase.

## Features

- **4-hour Resistance Simulado**: Simulates a full-length exam covering 100% of the required disciplines in correct proportions.
- **Short Sessions**: 1-hour and 2-hour mini-exams strictly maintaining the target discipline distribution percentages.
- **Zero Friction UI**: Large, touch-friendly option buttons ideal for mobile use.
- **Customizable Experience**: Toggle instant color feedback (correct/incorrect) and hide per-question timers.
- **Auto-Submit on Timeout**: Strictly forces completion and redirects to results when time runs out.

## Getting Started

### Web Application

1. Install dependencies:
   ```bash
   npm install
   ```
2. Setup environment variables (`.env.local`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

### Python ETL Pipeline

1. Setup the virtual environment:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. Parse a PDF exam:
   ```bash
   python scripts/extractors/parse_exam.py --input path/to/exam.pdf --output output.json
   ```
3. Seed Supabase (Requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`):
   ```bash
   python scripts/uploaders/seed_supabase.py --input output.json
   ```

## Testing

* **Frontend Tests**: `npm run test` (Jest + React Testing Library)
* **Python Tests**: `pytest scripts/tests/`
