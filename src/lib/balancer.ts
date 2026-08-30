import { DBQuestao } from '../services/db';

export interface GenerationResult {
  questions: DBQuestao[];
  hasFallback: boolean;
}

export type Bucket = 'portugues' | 'ingles' | 'bloco1' | 'bloco2' | 'bloco3';

export const SPECIFIC_KNOWLEDGE_ORDER = [
  // Bloco I (0–4)
  "Probabilidade e estatística",
  "Sinais e sistemas",
  "Instrumentação industrial",
  "Controle linear contínuo",
  "Controle linear discreto",
  // Bloco II (5–11)
  "Circuitos elétricos",
  "Eletrônica digital",
  "Eletrônica analógica",
  "Eletrônica de potência",
  "Máquinas elétricas",
  "Termodinâmica",
  "Mecânica dos fluidos",
  // Bloco III (12–17)
  "Redes de computadores",
  "Robótica",
  "Arquitetura de computadores",
  "Algoritmos e estruturas de dados",
  "Banco de dados relacional",
  "Sistemas operacionais",
];

export const BLOCOS: Record<'bloco1' | 'bloco2' | 'bloco3', string[]> = {
  bloco1: SPECIFIC_KNOWLEDGE_ORDER.slice(0, 5),
  bloco2: SPECIFIC_KNOWLEDGE_ORDER.slice(5, 12),
  bloco3: SPECIFIC_KNOWLEDGE_ORDER.slice(12, 18),
};

export const BUCKET_LABELS: Record<Bucket, string> = {
  portugues: 'Língua Portuguesa',
  ingles: 'Língua Inglesa',
  bloco1: 'Bloco I',
  bloco2: 'Bloco II',
  bloco3: 'Bloco III',
};

export function bucketLabel(bucket: Bucket): string {
  return BUCKET_LABELS[bucket];
}

function normalize(s: string): string {
  return (s || '').toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function matchesTopic(disciplina: string, topic: string): boolean {
  const d = normalize(disciplina);
  const t = normalize(topic);
  return d === t || d.includes(t) || t.includes(d);
}

export function bucketOf(disciplina: string): Bucket {
  const norm = normalize(disciplina);
  if (norm.includes("portugues")) return 'portugues';
  if (norm.includes("ingles")) return 'ingles';
  if (BLOCOS.bloco1.some(t => matchesTopic(disciplina, t))) return 'bloco1';
  if (BLOCOS.bloco2.some(t => matchesTopic(disciplina, t))) return 'bloco2';
  if (BLOCOS.bloco3.some(t => matchesTopic(disciplina, t))) return 'bloco3';
  return 'bloco3'; // específica não reconhecida — o fallback cross-bucket cobre o déficit
}

export function getDisciplineOrder(disciplina: string): number {
  const norm = normalize(disciplina);

  if (norm.includes("portugues")) return 1;
  if (norm.includes("ingles")) return 2;

  const specificIndex = SPECIFIC_KNOWLEDGE_ORDER.findIndex(topic => matchesTopic(disciplina, topic));
  if (specificIndex !== -1) return 3 + specificIndex;

  return 1000; // qualquer outra disciplina vai para o fim
}

// Alvo fixo de questões por faixa de duração e bloco (Cronograma de Estudos.xlsx).
export const TARGETS_BY_HOURS: Record<number, Record<Bucket, number>> = {
  4: { portugues: 10, ingles: 10, bloco1: 20, bloco2: 15, bloco3: 15 }, // 70
  2: { portugues: 5, ingles: 5, bloco1: 10, bloco2: 8, bloco3: 7 },     // 35
  1: { portugues: 4, ingles: 4, bloco1: 5, bloco2: 4, bloco3: 3 },      // 20
};

const BUCKET_ORDER: Bucket[] = ['portugues', 'ingles', 'bloco1', 'bloco2', 'bloco3'];

export function targetsForHours(hours: number): Record<Bucket, number> {
  return TARGETS_BY_HOURS[hours] || TARGETS_BY_HOURS[4];
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

/**
 * Monta uma sessão com a quantidade-alvo fixa por bloco (Português · Inglês ·
 * Bloco I · Bloco II · Bloco III). Déficit num bloco é completado com sobras de
 * qualquer bloco e marca `hasFallback`. Ordena o resultado na ordem dos blocos e,
 * dentro do bloco, pela ordem do Cronograma.
 */
export function generateBalancedSession(pool: DBQuestao[], hours: number): GenerationResult {
  const targets = targetsForHours(hours);

  const byBucket: Record<Bucket, DBQuestao[]> = {
    portugues: [], ingles: [], bloco1: [], bloco2: [], bloco3: [],
  };
  for (const q of pool) byBucket[bucketOf(q.disciplina)].push(q);
  BUCKET_ORDER.forEach(b => { byBucket[b] = shuffle(byBucket[b]); });

  const selected: DBQuestao[] = [];
  let deficit = 0;

  BUCKET_ORDER.forEach(b => {
    const want = targets[b];
    const take = byBucket[b].splice(0, want);
    selected.push(...take);
    if (take.length < want) deficit += want - take.length;
  });

  const hasFallback = deficit > 0;
  if (deficit > 0) {
    const sobras = shuffle(BUCKET_ORDER.flatMap(b => byBucket[b]));
    selected.push(...sobras.slice(0, deficit));
  }

  selected.sort((a, b) => {
    const ba = BUCKET_ORDER.indexOf(bucketOf(a.disciplina));
    const bb = BUCKET_ORDER.indexOf(bucketOf(b.disciplina));
    if (ba !== bb) return ba - bb;
    return getDisciplineOrder(a.disciplina) - getDisciplineOrder(b.disciplina);
  });

  return { questions: selected, hasFallback };
}
