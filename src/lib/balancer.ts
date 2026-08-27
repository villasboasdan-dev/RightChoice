import { DBQuestao } from '../services/db';

export type DistributionConfig = Record<string, number>;

export interface GenerationResult {
  questions: DBQuestao[];
  hasFallback: boolean;
}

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

export function getDisciplineOrder(disciplina: string): number {
  const norm = disciplina.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  
  if (norm.includes("portuguesa") || norm === "portugues") {
    return 1;
  }
  if (norm.includes("inglesa") || norm === "ingles") {
    return 2;
  }
  
  // Find index in specific knowledge
  const specificIndex = SPECIFIC_KNOWLEDGE_ORDER.findIndex(topic => {
    const topicNorm = topic.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return norm === topicNorm || norm.includes(topicNorm) || topicNorm.includes(norm);
  });
  
  if (specificIndex !== -1) {
    return 3 + specificIndex;
  }
  
  // Any other discipline goes after
  return 1000;
}

export function scaleDistribution(config: DistributionConfig, scaleFactor: number): DistributionConfig {
  const scaled: DistributionConfig = {};
  for (const [disc, count] of Object.entries(config)) {
    scaled[disc] = Math.max(1, Math.round(count * scaleFactor));
  }
  return scaled;
}

export function generateSession(
  pool: DBQuestao[],
  config: DistributionConfig,
  totalQuestions: number
): GenerationResult {
  let hasFallback = false;
  let selected: DBQuestao[] = [];
  
  const poolByDiscipline: Record<string, DBQuestao[]> = {};
  for (const q of pool) {
    if (!poolByDiscipline[q.disciplina]) {
      poolByDiscipline[q.disciplina] = [];
    }
    poolByDiscipline[q.disciplina].push(q);
  }

  // Shuffle pools
  for (const key in poolByDiscipline) {
    poolByDiscipline[key].sort(() => Math.random() - 0.5);
  }

  let deficit = 0;

  // First pass: fulfill exactly the requested amounts if possible
  for (const [disc, targetCount] of Object.entries(config)) {
    const available = poolByDiscipline[disc] || [];
    if (available.length < targetCount) {
      hasFallback = true;
      deficit += (targetCount - available.length);
      selected.push(...available);
      poolByDiscipline[disc] = []; // all used
    } else {
      selected.push(...available.slice(0, targetCount));
      poolByDiscipline[disc] = available.slice(targetCount); // remaining
    }
  }

  // Fallback pass: fill deficit with remaining questions from any discipline
  if (deficit > 0) {
    const remainingPool = Object.values(poolByDiscipline).flat().sort(() => Math.random() - 0.5);
    selected.push(...remainingPool.slice(0, deficit));
  }

  // Sort selected questions: Portuguese, then English, then Specific Knowledge in Cronograma order
  selected.sort((a, b) => getDisciplineOrder(a.disciplina) - getDisciplineOrder(b.disciplina));

  return {
    questions: selected.slice(0, totalQuestions),
    hasFallback
  };
}
