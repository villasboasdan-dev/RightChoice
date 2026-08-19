import { DBQuestao } from '../services/db';

export type DistributionConfig = Record<string, number>;

export interface GenerationResult {
  questions: DBQuestao[];
  hasFallback: boolean;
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

  // Final shuffle of the selected questions so subjects are mixed
  selected.sort(() => Math.random() - 0.5);

  return {
    questions: selected.slice(0, totalQuestions),
    hasFallback
  };
}