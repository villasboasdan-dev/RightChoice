import { DBQuestao } from '../services/db';
import { Bucket, bucketOf, bucketLabel } from './balancer';

export type RespostaMap = Record<string, string>; // questao_id -> opcao_id

export function opcaoCorreta(questao: DBQuestao): { id: string } | undefined {
  return questao.opcoes?.find((o: any) => o.is_correta);
}

export function acertou(questao: DBQuestao, respostas: RespostaMap): boolean {
  const escolhida = respostas[questao.id];
  const correta = opcaoCorreta(questao);
  return !!escolhida && !!correta && escolhida === correta.id;
}

export interface Desempenho {
  [chave: string]: { corretas: number; total: number };
}

/** Pontuação = nº de acertos sobre as respostas informadas (o resto conta como branco). */
export function pontuar(questoes: DBQuestao[], respostas: RespostaMap): number {
  return questoes.reduce((acc, q) => acc + (acertou(q, respostas) ? 1 : 0), 0);
}

export function respondidas(questoes: DBQuestao[], respostas: RespostaMap): number {
  return questoes.reduce((acc, q) => acc + (respostas[q.id] ? 1 : 0), 0);
}

export function temGabarito(questoes: DBQuestao[]): boolean {
  return questoes.some(q => !!opcaoCorreta(q));
}

/** Desempenho agrupado por bloco (Português · Inglês · Bloco I/II/III). */
export function desempenhoPorBloco(questoes: DBQuestao[], respostas: RespostaMap): Desempenho {
  const out: Desempenho = {};
  for (const q of questoes) {
    const chave = bucketLabel(bucketOf(q.disciplina));
    if (!out[chave]) out[chave] = { corretas: 0, total: 0 };
    out[chave].total += 1;
    if (acertou(q, respostas)) out[chave].corretas += 1;
  }
  return out;
}

/** Desempenho detalhado por disciplina. */
export function desempenhoPorDisciplina(questoes: DBQuestao[], respostas: RespostaMap): Desempenho {
  const out: Desempenho = {};
  for (const q of questoes) {
    const chave = q.disciplina || 'Outros';
    if (!out[chave]) out[chave] = { corretas: 0, total: 0 };
    out[chave].total += 1;
    if (acertou(q, respostas)) out[chave].corretas += 1;
  }
  return out;
}
