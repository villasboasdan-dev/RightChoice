import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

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

export interface DBQuestao {
  id: string;
  enunciado: string;
  disciplina: string;
  concursos: DBConcurso;
  opcoes: DBOpcao[];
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
      concursos (id, banca, orgao, ano),
      opcoes (id, texto, is_correta)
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
      concursos (id, banca, orgao, ano),
      opcoes (id, texto, is_correta)
    `);

  if (error) {
    console.error('Error fetching questions:', error);
    throw new Error('Failed to fetch questions from database');
  }

  return (data as unknown) as DBQuestao[];
}