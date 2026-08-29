import { DBQuestao } from '../services/db';

export interface GenerationResult {
  questions: DBQuestao[];
  hasFallback: boolean;
}

export type Bucket = 'portugues' | 'ingles' | 'especificos';

export const SPECIFIC_KNOWLEDGE_ORDER = [
  "Probabilidade e estatística",
  "Sinais e sistemas",
  "Instrumentação industrial",
  "Controle linear contínuo",
  "Controle linear discreto",
  "Circuitos elétricos",
  "Eletrônica digital",
  "Eletrônica analógica",
  "Eletrônica de potência",
  "Máquinas elétricas",
  "Termodinâmica",
  "Mecânica dos fluidos",
  "Redes de computadores",
  "Robótica",
  "Arquitetura de computadores",
  "Algoritmos e estruturas de dados",
  "Banco de dados relacional",
  "Sistemas operacionais"
];

function normalize(s: string): string {
  return (s || '').toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function bucketOf(disciplina: string): Bucket {
  const norm = normalize(disciplina);
  if (norm.includes("portugues")) return 'portugues';
  if (norm.includes("ingles")) return 'ingles';
  return 'especificos';
}

export function getDisciplineOrder(disciplina: string): number {
  const norm = normalize(disciplina);

  if (norm.includes("portugues")) return 1;
  if (norm.includes("ingles")) return 2;

  const specificIndex = SPECIFIC_KNOWLEDGE_ORDER.findIndex(topic => {
    const topicNorm = normalize(topic);
    return norm === topicNorm || norm.includes(topicNorm) || topicNorm.includes(norm);
  });
  if (specificIndex !== -1) return 3 + specificIndex;

  return 1000; // qualquer outra disciplina vai para o fim
}

// Alvo fixo de questões por faixa de duração (banca Cesgranrio: 10 + 10 + 50).
export const TARGETS_BY_HOURS: Record<number, Record<Bucket, number>> = {
  4: { portugues: 10, ingles: 10, especificos: 50 },
  2: { portugues: 5, ingles: 5, especificos: 25 },
  1: { portugues: 4, ingles: 4, especificos: 12 },
};

export function targetsForHours(hours: number): Record<Bucket, number> {
  return TARGETS_BY_HOURS[hours] || TARGETS_BY_HOURS[4];
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

/**
 * Monta uma sessão com a quantidade-alvo fixa por bucket (Português / Inglês /
 * Conhecimentos Específicos). Se faltar questão em um bucket, completa o total com
 * sobras de qualquer bucket e marca `hasFallback`. Ordena o resultado
 * Português → Inglês → específicas na ordem do Cronograma.
 */
export function generateBalancedSession(pool: DBQuestao[], hours: number): GenerationResult {
  const targets = targetsForHours(hours);

  const byBucket: Record<Bucket, DBQuestao[]> = { portugues: [], ingles: [], especificos: [] };
  for (const q of pool) byBucket[bucketOf(q.disciplina)].push(q);
  (Object.keys(byBucket) as Bucket[]).forEach(b => { byBucket[b] = shuffle(byBucket[b]); });

  const selected: DBQuestao[] = [];
  let deficit = 0;

  (Object.keys(targets) as Bucket[]).forEach(b => {
    const want = targets[b];
    const take = byBucket[b].splice(0, want);
    selected.push(...take);
    if (take.length < want) deficit += want - take.length;
  });

  let hasFallback = deficit > 0;
  if (deficit > 0) {
    const sobras = shuffle([...byBucket.portugues, ...byBucket.ingles, ...byBucket.especificos]);
    selected.push(...sobras.slice(0, deficit));
  }

  selected.sort((a, b) => getDisciplineOrder(a.disciplina) - getDisciplineOrder(b.disciplina));

  return { questions: selected, hasFallback };
}
