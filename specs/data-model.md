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

-- Questoes Table
CREATE TABLE questoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concurso_id UUID REFERENCES concursos(id) ON DELETE CASCADE,
    enunciado TEXT NOT NULL,
    disciplina VARCHAR(100) NOT NULL, -- e.g., 'Português', 'Matemática', 'Conhecimentos Específicos'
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
```

---

## 2. Client-Side Schema (`localStorage`)

All keys are prefixed with `rightchoice_` to prevent namespace collisions.

### Key: `rightchoice_user_preferences`
Stores persistent configurations.
```json
{
  "feedback_imediato": false,
  "ocultar_tempo_questao": false
}
```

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
      "disciplina": "Português",
      "concurso": { "banca": "Cesgranrio", "orgao": "Petrobras", "ano": 2023 },
      "opcoes": [
        { "id": "1", "texto": "Fazem dez anos que não o vejo." },
        { "id": "2", "texto": "Faz dez anos que não o vejo." }
      ]
    }
  ],
  "respostas_usuario": {
    "a9880f12-0051-460f-90b1-4fbf01d1dcb3": "2"
  },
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
      "Português": { "corretas": 18, "total": 20 },
      "Matemática": { "corretas": 12, "total": 20 },
      "Conhecimentos Específicos": { "corretas": 55, "total": 60 }
    }
  }
]
```
