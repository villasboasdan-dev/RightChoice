# Interface Contracts: Simulado Mobile MVP

This document defines the interface contracts for client-to-database (Supabase) integration and the ETL data-pipeline output format.

## 1. Supabase Fetch Contracts

The frontend queries Supabase directly to construct random, weighted simulated sessions.

### Fetch Questions with Options
**Query Pattern**: Fetch questions belonging to specific disciplines, joined with their concurso details and available multiple-choice options.

```typescript
// Client-side TypeScript Type definitions representing the raw database response
export interface DBConcurso {
  id: string;
  banca: string;
  orgao: string;
  ano: number;
}

export interface DBOpcao {
  id: string;
  texto: string;
  is_correta: boolean;
}

export interface DBQuestao {
  id: string;
  enunciado: string;
  disciplina: string;
  concursos: DBConcurso;
  opces: DBOpcao[];
}
```

**Supabase JS client query contract:**
```typescript
const { data, error } = await supabase
  .from('questoes')
  .select(`
    id,
    enunciado,
    disciplina,
    concursos (id, banca, orgao, ano),
    opcoes (id, texto, is_correta)
  `)
  .in('disciplina', ['Português', 'Matemática', 'Conhecimentos Específicos']);
```

---

## 2. ETL Output Contract (JSON Schema)

The Python ETL pipeline processes PDF exams and outputs a consolidated JSON file of this exact structure, which is then uploaded to Supabase.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "ConcursoQuestionsExport",
  "type": "object",
  "properties": {
    "concurso": {
      "type": "object",
      "properties": {
        "banca": { "type": "string" },
        "orgao": { "type": "string" },
        "ano": { "type": "integer" }
      },
      "required": ["banca", "orgao", "ano"]
    },
    "questoes": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "enunciado": { "type": "string" },
          "disciplina": { "type": "string" },
          "opcoes": {
            "type": "array",
            "minItems": 5,
            "maxItems": 5,
            "items": {
              "type": "object",
              "properties": {
                "texto": { "type": "string" },
                "is_correta": { "type": "boolean" }
              },
              "required": ["texto", "is_correta"]
            }
          }
        },
        "required": ["enunciado", "disciplina", "opcoes"]
      }
    }
  },
  "required": ["concurso", "questoes"]
}
```
