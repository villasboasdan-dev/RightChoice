-- Textos de apoio + mídia das questões
-- Idempotente: seguro rodar mesmo que o banco de produção já tenha sofrido drift.

CREATE TABLE IF NOT EXISTS textos_de_apoio (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concurso_id UUID REFERENCES concursos(id) ON DELETE CASCADE,
    chave_extracao VARCHAR(50),          -- id temporário vindo do ETL (ex.: 'texto_01')
    titulo TEXT,
    conteudo TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE questoes ADD COLUMN IF NOT EXISTS numero INTEGER;
ALTER TABLE questoes ADD COLUMN IF NOT EXISTS texto_apoio_id UUID
    REFERENCES textos_de_apoio(id) ON DELETE SET NULL;
ALTER TABLE questoes ADD COLUMN IF NOT EXISTS possui_imagem BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE questoes ADD COLUMN IF NOT EXISTS descricao_imagem TEXT;
ALTER TABLE questoes ADD COLUMN IF NOT EXISTS imagem_url TEXT;

CREATE INDEX IF NOT EXISTS idx_questoes_texto_apoio ON questoes(texto_apoio_id);

-- Leitura pública (chave anon) para o frontend.
ALTER TABLE textos_de_apoio ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "leitura publica textos_de_apoio" ON textos_de_apoio;
CREATE POLICY "leitura publica textos_de_apoio" ON textos_de_apoio
    FOR SELECT USING (true);

-- Bucket público das imagens das questões (Storage).
INSERT INTO storage.buckets (id, name, public)
VALUES ('question-images', 'question-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "leitura publica question-images" ON storage.objects;
CREATE POLICY "leitura publica question-images" ON storage.objects
    FOR SELECT USING (bucket_id = 'question-images');
