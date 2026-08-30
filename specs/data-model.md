# Data Model: Simulado Mobile MVP

This document specifies the database schemas (Supabase PostgreSQL) and client-side schemas (`localStorage`) for the Simulado Mobile PWA.

## 1. Database Schema (Supabase / PostgreSQL)

This schema represents the read-only questions repository populated by the ETL pipeline.

```sql
-- Concursos Table
CREATE TABLE concursos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    banca VARCHAR(100) NOT NULL DEFAULT 'Cesgranrio',
    orgao VARCHAR(100) NOT NULL, -- e.g., 'Petrobras', 'Transpetro'
    ano INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Textos de Apoio Table (comprehension passages shared by multiple questions)
CREATE TABLE textos_de_apoio (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concurso_id UUID REFERENCES concursos(id) ON DELETE CASCADE,
    chave_extracao VARCHAR(50),   -- temporary id from the ETL pipeline (e.g. 'texto_01')
    titulo TEXT,
    conteudo TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Questoes Table
CREATE TABLE questoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concurso_id UUID REFERENCES concursos(id) ON DELETE CASCADE,
    texto_apoio_id UUID REFERENCES textos_de_apoio(id) ON DELETE SET NULL, -- nullable
    enunciado TEXT NOT NULL,
    disciplina VARCHAR(100) NOT NULL, -- e.g. 'Língua Portuguesa', 'Língua Inglesa', 'Circuitos elétricos'
    numero INTEGER,                 -- question number in the source exam
    possui_imagem BOOLEAN NOT NULL DEFAULT false,
    descricao_imagem TEXT,          -- LLM description of the figure (fallback when no file)
    imagem_url TEXT,                -- public URL in Storage bucket 'question-images'
    resumo_assunto TEXT,           -- "Resumo do Assunto": AI-generated explainer (future), nullable
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Opcoes Table
CREATE TABLE opcoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    questao_id UUID REFERENCES questoes(id) ON DELETE CASCADE,
    texto TEXT NOT NULL,
    is_correta BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for fast random retrieval and discipline filtering
CREATE INDEX idx_questoes_disciplina ON questoes(disciplina);
CREATE INDEX idx_questoes_texto_apoio ON questoes(texto_apoio_id);
```

> **Frontend read shape** (`src/services/db.ts` → `DBQuestao`): `getAllQuestions()`
> seleciona `id, enunciado, disciplina, possui_imagem, descricao_imagem, imagem_url,
> resumo_assunto` + join de `concursos (id, banca, orgao, ano)`,
> `opcoes (id, texto, is_correta)` e `textos_de_apoio (id, titulo, conteudo)`.
>
> **Storage**: bucket público `question-images` (criado pela migration
> `20260827120000_media_and_support_texts.sql`); o `seed_supabase.py` sobe o PNG da
> página em `<concurso_id>/q<numero>.png` e grava a URL pública em `questoes.imagem_url`.

### 1.1 Dados por usuário (login Google — migration `20260829120000_auth_e_dados_usuario.sql`)

```sql
CREATE TABLE sessoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    data_conclusao TIMESTAMPTZ NOT NULL DEFAULT now(),
    duracao_planejada_minutos INT,
    tempo_gasto_segundos INT,
    tempo_cartao_segundos INT,          -- tempo de preenchimento do cartão-resposta
    pontuacao_total INT,
    total_questoes INT,
    desempenho JSONB,                   -- { por_bloco: {...}, por_disciplina: {...} }
    created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_sessoes_user ON sessoes(user_id, data_conclusao DESC);

CREATE TABLE anotacoes (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    questao_id UUID NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
    texto VARCHAR(100) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, questao_id)
);
-- RLS em ambas: FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())
```

> **Login opcional.** Anônimo → `localStorage`. Logado → `sessoes`/`anotacoes` via
> `src/services/userData.ts` (fachada). No 1º login, `migrarDadosLocais()` faz
> upsert do histórico/anotações locais e marca `rightchoice_migrado`. Config do
> provider Google: Auth > Providers + Google Cloud OAuth (ver README).

---

## 2. Client-Side Schema (`localStorage`)

All keys are prefixed with `rightchoice_` to prevent namespace collisions.

### Key: `rightchoice_user_preferences`
Stores persistent configurations. `getUserPreferences()` faz merge com
`DEFAULT_PREFERENCES`, então chaves faltando (prefs antigas) assumem o default.
```json
{
  "feedback_imediato": false,
  "ocultar_tempo_questao": false,
  "ver_anotacoes": false,
  "alertas_sonoros": true
}
```

### Key: `rightchoice_anotacoes`
Anotações pessoais por questão (máx. 100 chars), persistem entre sessões
(apenas anônimo; logado usa a tabela `anotacoes`).
```json
{ "a9880f12-0051-460f-90b1-4fbf01d1dcb3": "revisar concordância verbal" }
```

### Key: `rightchoice_migrado`
`true` depois que o histórico/anotações locais foram enviados para a conta logada.

### Key: `rightchoice_ultima_sessao`
Cópia da última sessão concluída (mesmo shape de `rightchoice_active_session`).
Usada pelo modo revisão (`/simulado/active?revisao=1`); **não** é limpa ao sair.

### Key: `rightchoice_active_session`
Stores active session progress to enable resumption and guard against browser reloads.
```json
{
  "id": "e2920f26-bc94-4d1c-b635-c3d5e2a6d8db",
  "duracao_total_minutos": 240,
  "tempo_restante_segundos": 14400,
  "tempo_total_decorrido_segundos": 0,
  "questoes_selecionadas": [
    {
      "id": "a9880f12-0051-460f-90b1-4fbf01d1dcb3",
      "enunciado": "De acordo com as regras de concordância, a frase correta é...",
      "disciplina": "Língua Portuguesa",
      "concursos": { "id": "...", "banca": "Cesgranrio", "orgao": "Petrobras", "ano": 2023 },
      "opcoes": [
        { "id": "1", "texto": "Fazem dez anos que não o vejo.", "is_correta": false },
        { "id": "2", "texto": "Faz dez anos que não o vejo.", "is_correta": true }
      ]
    }
  ],
  "respostas_usuario": {          // confirmadas no simulado
    "a9880f12-0051-460f-90b1-4fbf01d1dcb3": "2"
  },
  "cartao_respostas": {           // pintadas no cartão (só estas contam) — só após o cartão
    "a9880f12-0051-460f-90b1-4fbf01d1dcb3": "2"
  },
  "tempo_cartao_segundos": 95,    // preenchido pelo cartão-resposta
  "cronometro_questoes": {
    "a9880f12-0051-460f-90b1-4fbf01d1dcb3": 45
  },
  "timestamp_inicio": "2026-08-17T14:30:00Z"
}
```

### Key: `rightchoice_session_history`
Stores an array of completed sessions.
```json
[
  {
    "session_id": "e2920f26-bc94-4d1c-b635-c3d5e2a6d8db",
    "data_conclusao": "2026-08-17T18:30:00Z",
    "duracao_planejada_minutos": 240,
    "tempo_gasto_segundos": 14320,
    "pontuacao_total": 85,
    "total_questoes": 100,
    "desempenho_por_disciplina": {
      "Língua Portuguesa": { "corretas": 8, "total": 10 },
      "Língua Inglesa": { "corretas": 6, "total": 10 },
      "Circuitos elétricos": { "corretas": 4, "total": 6 }
    }
  }
]
```
