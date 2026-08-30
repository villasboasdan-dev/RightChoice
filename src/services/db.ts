import { createClient } from '@supabase/supabase-js';

// Placeholders evitam que `createClient` lance no import quando o .env não está
// carregado (testes/CI). Em produção/dev as variáveis vêm do .env.local / Vercel.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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

export interface DBTextoApoio {
  id: string;
  titulo: string | null;
  conteudo: string;
}

export interface DBQuestao {
  id: string;
  enunciado: string;
  disciplina: string;
  concursos: DBConcurso;
  opcoes: DBOpcao[];
  possui_imagem?: boolean;
  descricao_imagem?: string | null;
  imagem_url?: string | null;
  resumo_assunto?: string | null;
  textos_de_apoio?: DBTextoApoio | null;
}

/**
 * Fetches questions by discipline, joined with options and concurso info.
 */
export async function getQuestionsByDisciplines(disciplines: string[]): Promise<DBQuestao[]> {
  if (!disciplines.length) return [];
  
  const { data, error } = await supabase
    .from('questoes')
    .select(`
      id,
      enunciado,
      disciplina,
      possui_imagem,
      descricao_imagem,
      imagem_url,
      resumo_assunto,
      concursos (id, banca, orgao, ano),
      opcoes (id, texto, is_correta),
      textos_de_apoio (id, titulo, conteudo)
    `)
    .in('disciplina', disciplines);

  if (error) {
    console.error('Error fetching questions:', error);
    throw new Error('Failed to fetch questions from database');
  }

  return (data as unknown) as DBQuestao[];
}

/**
 * Fetches all questions from the database, joined with options and concurso info.
 */
export async function getAllQuestions(): Promise<DBQuestao[]> {
  const { data, error } = await supabase
    .from('questoes')
    .select(`
      id,
      enunciado,
      disciplina,
      possui_imagem,
      descricao_imagem,
      imagem_url,
      resumo_assunto,
      concursos (id, banca, orgao, ano),
      opcoes (id, texto, is_correta),
      textos_de_apoio (id, titulo, conteudo)
    `);

  if (error) {
    console.error('Error fetching questions:', error);
    throw new Error('Failed to fetch questions from database');
  }

  return (data as unknown) as DBQuestao[];
}