# Quickstart — Frontend do Simulado

## Pré-requisitos

- Node 18+ e npm.
- Arquivo `.env.local` na raiz com:
  ```
  NEXT_PUBLIC_SUPABASE_URL=...
  NEXT_PUBLIC_SUPABASE_ANON_KEY=...
  ```
- Banco Supabase semeado (`concursos`, `questoes`, `opcoes`). Para semear:
  `python scripts/uploaders/seed_supabase.py output.json`
  (usa `SUPABASE_SERVICE_ROLE_KEY` se presente, senão a `anon`).

## Rodar localmente

```bash
npm install
npm run dev        # http://localhost:3000
```

Testar num viewport mobile (~390 px de largura) via DevTools.

## Fluxo de validação manual

1. **Home** (`/`): painel "Configurações do Jogo" (2 toggles), 3 modos de
   sessão, streak e histórico. Alternar um toggle → recarregar → estado persiste.
2. **Iniciar "1 Hora Expresso"** → sessão carrega com ~25% do pool, questões
   ordenadas Língua Portuguesa → Língua Inglesa → conhecimentos específicos.
3. **Sessão ativa** (`/simulado/active`):
   - Header: `✕` à esquerda, Score central, cronômetro triplo (Decorrido /
     Questão / Restante) abaixo.
   - Barra de progresso `rounded-full` avança a cada resposta.
   - 5 alternativas empilhadas; ao tocar, o botão afunda (`translate-y-1`);
     toque duplo rápido conta só 1×.
   - Com "Feedback imediato" ligado: a alternativa fica verde/vermelha na hora.
   - Tocar `✕` → volta à home; reabrir a sessão → retoma na primeira não
     respondida.
   - Toast amarelo aparece quando o balanceador precisou adaptar disciplinas.
4. **Finalizar** (ou zerar o tempo) → `/simulado/results` com pontuação total e
   barras por disciplina. Voltar à home → item novo no histórico.

## Testes e build

```bash
npm test           # Jest + RTL (balancer, preferences, simulado)
npx tsc --noEmit   # checagem de tipos
npm run build      # produção; deve gerar .next/static/css/*.css não-vazio
```
