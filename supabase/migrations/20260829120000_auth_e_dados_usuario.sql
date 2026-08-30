-- Dados por usuário (login social Google). Anônimo continua no localStorage.
-- Config no dashboard (não é SQL): Auth > Providers > Google (client id/secret do
-- Google Cloud, redirect https://<ref>.supabase.co/auth/v1/callback); Auth > URL
-- Configuration: Site URL + Redirect URLs do domínio Vercel e de http://localhost:3000.

CREATE TABLE IF NOT EXISTS sessoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    data_conclusao TIMESTAMPTZ NOT NULL DEFAULT now(),
    duracao_planejada_minutos INT,
    tempo_gasto_segundos INT,
    tempo_cartao_segundos INT,
    pontuacao_total INT,
    total_questoes INT,
    desempenho JSONB,               -- { por_bloco: {...}, por_disciplina: {...} }
    created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessoes_user ON sessoes(user_id, data_conclusao DESC);

CREATE TABLE IF NOT EXISTS anotacoes (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    questao_id UUID NOT NULL REFERENCES questoes(id) ON DELETE CASCADE,
    texto VARCHAR(100) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, questao_id)
);

ALTER TABLE sessoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE anotacoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dono das sessoes" ON sessoes;
CREATE POLICY "dono das sessoes" ON sessoes
    FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "dono das anotacoes" ON anotacoes;
CREATE POLICY "dono das anotacoes" ON anotacoes
    FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
