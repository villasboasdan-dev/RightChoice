import { generateBalancedSession } from '../lib/balancer';
import { DBQuestao } from '../services/db';

const mk = (id: string, disciplina: string): DBQuestao => ({
  id, disciplina, enunciado: '',
  concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [],
});

describe('sessões curtas — alvo fixo independe do tamanho do banco', () => {
  it('mesma proporção com 1 ou vários concursos no pool', () => {
    const umConcurso = [
      ...Array.from({ length: 10 }, (_, i) => mk(`p${i}`, 'Língua Portuguesa')),
      ...Array.from({ length: 10 }, (_, i) => mk(`e${i}`, 'Língua Inglesa')),
      ...Array.from({ length: 50 }, (_, i) => mk(`c${i}`, 'Instrumentação industrial')),
    ];
    const quatroConcursos = Array.from({ length: 4 }).flatMap((_, k) => [
      ...Array.from({ length: 10 }, (_, i) => mk(`p${k}-${i}`, 'Língua Portuguesa')),
      ...Array.from({ length: 10 }, (_, i) => mk(`e${k}-${i}`, 'Língua Inglesa')),
      ...Array.from({ length: 50 }, (_, i) => mk(`c${k}-${i}`, 'Instrumentação industrial')),
    ]);

    for (const pool of [umConcurso, quatroConcursos]) {
      expect(generateBalancedSession(pool, 1).questions.length).toBe(20);
      expect(generateBalancedSession(pool, 2).questions.length).toBe(35);
    }
  });
});
