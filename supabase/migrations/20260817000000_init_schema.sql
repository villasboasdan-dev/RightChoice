-- Concursos Table
CREATE TABLE concursos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    banca VARCHAR(100) NOT NULL DEFAULT 'Cesgranrio',
    orgao VARCHAR(100) NOT NULL,
    ano INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Questoes Table
CREATE TABLE questoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concurso_id UUID REFERENCES concursos(id) ON DELETE CASCADE,
    enunciado TEXT NOT NULL,
    disciplina VARCHAR(100) NOT NULL,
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