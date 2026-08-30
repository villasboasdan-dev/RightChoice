# Simulado Mobile MVP (RightChoice)

**Versão:** 1.1.0 — fonte única no campo `version` do `package.json`; exposta ao
cliente via `next.config.js` → `NEXT_PUBLIC_APP_VERSION` e importável de
`src/version.ts` (`APP_VERSION`). Aparece no rodapé da tela inicial e na meta tag
`version`. Para lançar uma nova versão, altere só o `package.json`.

A mobile-first, installable Web PWA built on Next.js, Tailwind CSS, and Supabase. The goal of this application is to provide a zero-friction, offline-resilient exam preparation tool focusing on high-repetition practice for the Cesgranrio / Petrobras contests.

## Architecture

* **Frontend**: Next.js (TypeScript) + Tailwind CSS + Next-PWA
* **Storage**: 
  * Remote Questions DB: Supabase (PostgreSQL) - Read-only for the client application.
  * Local State: Browser `localStorage` - Holds active session state, user preferences, and historical session logs to ensure offline resilience and reduce database writes.
* **ETL Pipeline**: Python scripts. `pdfplumber` + PyMuPDF render each exam page (text + image); a vision LLM (**Gemini or Claude**, selectable) extracts the structured questions, support texts and figures; `seed_supabase.py` loads rows into Supabase and uploads question images to Storage.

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

### Login com Google (opcional)

O login é opcional — sem ele o app roda anônimo no `localStorage`. Para ativar:

1. Aplicar as migrations em `supabase/migrations/` (SQL Editor do Supabase). A
   `20260829120000_auth_e_dados_usuario.sql` cria `sessoes`/`anotacoes` com RLS.
2. **Google Cloud Console** → APIs & Services → Credentials → *OAuth 2.0 Client ID*
   (tipo "Web application"). Authorized redirect URI:
   `https://<seu-ref>.supabase.co/auth/v1/callback`.
3. **Supabase** → Authentication → Providers → **Google**: colar Client ID e Secret.
4. **Supabase** → Authentication → URL Configuration → adicionar em *Redirect URLs*:
   `http://localhost:3000/` e a URL de produção na Vercel (`https://.../`).

Ao logar pela 1ª vez, o histórico/anotações locais são migrados para a conta.

### Python ETL Pipeline

1. Setup the virtual environment:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. Add the extractor keys to `.env.local` (only the provider you use):
   ```
   GEMINI_API_KEY=...            # or GOOGLE_API_KEY
   ANTHROPIC_API_KEY=...         # needed for --provider claude
   # optional overrides: EXTRACTOR_PROVIDER, GEMINI_MODEL, ANTHROPIC_MODEL
   ```
3. Apply the DB migrations to Supabase (creates `textos_de_apoio`, the media
   columns on `questoes`, and the public `question-images` Storage bucket):
   run every file in `supabase/migrations/` via the Supabase SQL editor or CLI.
4. Parse a PDF exam (default provider: Gemini):
   ```bash
   python scripts/extractors/parse_exam.py --input questions_base/2018_PROVA21.pdf \
       --output out/2018_prova21.json --provider claude
   # metadata is read from the cover page + filename; override when needed:
   #   --banca CESGRANRIO --orgao PETROBRAS --ano 2018
   # question figures are saved next to the JSON in <stem>_assets/
   ```
   Gemini processes the whole exam in one call; Claude splits it into ~5-page
   chunks. If a chunk's output is blocked by content filtering (long verbatim
   passages), that chunk is retried in *reduced mode* — questions/options are still
   extracted and the support text is marked `PREENCHER MANUALMENTE ...` for you to
   paste in later. A failed chunk never aborts the run; the summary lists which
   page ranges to review.
5. Seed Supabase (uses `SUPABASE_SERVICE_ROLE_KEY`, falls back to the anon key):
   ```bash
   python scripts/uploaders/seed_supabase.py --input out/2018_prova21.json
   ```

## Testing

* **Frontend Tests**: `npm run test` (Jest + React Testing Library)
* **Python Tests**: `pytest scripts/tests/`

## Mobile Access & PWA Deployment

Since this application is a Progressive Web App (PWA) designed specifically for mobile-first environments, it requires **HTTPS** to activate its offline resilience, service worker caching, and to display the "Install" (Add to Home Screen) button on mobile devices.

Below are the options to access, test, and deploy the application on your mobile device.

### Option 1: Production Deployment (Vercel - Recommended)

The absolute easiest and most secure way to run the PWA with full HTTPS and automatic builds is deploying to **Vercel** (it's free and optimized for Next.js).

1. **Push your code** to a GitHub repository.
2. **Sign in to Vercel** (https://vercel.com) using your GitHub account.
3. **Import the repository**: Click "Add New" -> "Project" and select your repository.
4. **Configure Environment Variables**: Under the "Environment Variables" section during setup, add:
   * `NEXT_PUBLIC_SUPABASE_URL` = `your_supabase_url`
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your_supabase_anon_key`
5. **Deploy**: Click "Deploy".
6. **Access on Mobile**: Open the generated `https://your-project.vercel.app` URL on your phone's browser (Safari on iOS, Chrome on Android).
7. **Install the PWA**:
   * **iOS (Safari)**: Tap the **Share** button (box with an up arrow) and select **"Add to Home Screen"**.
   * **Android (Chrome)**: Tap the **three dots** icon and select **"Install app"** or tap the prompt at the bottom.

---

### Option 2: Local Testing via HTTPS Tunnel (ngrok / VS Code Port Forwarding)

If you want to run the application locally on your computer and test it on your phone **before deploying to production**, you must expose your local server with HTTPS so the browser recognizes PWA capability.

#### Prerequisites for PWA Local Testing
By default, `next-pwa` is disabled in development mode (`process.env.NODE_ENV === 'development'`). To test PWA features locally, you need to run the production build:
```bash
npm run build
npm run start
```
This runs the local production server on port `3000`.

#### Exposing with ngrok (Highly Recommended)
1. Install [ngrok](https://ngrok.com/).
2. Start the tunnel:
   ```bash
   ngrok http 3000
   ```
3. Copy the secure forwarding URL (`https://xxxx-xxxx.ngrok-free.app`).
4. Open this `https://` URL in your mobile browser. You can now install it as a PWA!

#### Exposing with VS Code Port Forwarding (If using VS Code)
1. Go to the **Ports** panel in VS Code (usually next to the Terminal panel).
2. Click **"Forward a Port"** and type `3000`.
3. Right-click the **Port Visibility** column and set it to **"Public"**.
4. Right-click the **Address** column and copy the local address.
5. Send that address to your phone and open it (it uses HTTPS by default).

---

### Option 3: Local Network Access (Simple Browser View, No PWA Installation)

If you only want to test the UI/UX responsive layouts on your mobile phone's browser and do not need to test offline capabilities, service workers, or install the application:

1. Connect both your computer and your phone to the **same Wi-Fi network**.
2. Find your computer's local IP address:
   * **Windows**: Open PowerShell/CMD and run `ipconfig`. Look for the IPv4 Address (e.g., `192.168.1.15`).
   * **macOS/Linux**: Run `ifconfig` or check network settings.
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. On your mobile phone, open the browser and type your computer's IP address and port `3000` (e.g., `http://192.168.1.15:3000`).

