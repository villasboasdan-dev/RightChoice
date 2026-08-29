-- Texto explicativo por questão ("Resumo do Assunto"), preenchido com auxílio de IA
-- em fase futura. Nullable; a UI mostra um placeholder enquanto estiver vazio.
ALTER TABLE questoes ADD COLUMN IF NOT EXISTS resumo_assunto TEXT;
