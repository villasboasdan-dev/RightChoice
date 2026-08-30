import { pontuar, respondidas, temGabarito, desempenhoPorBloco } from '../lib/scoring';
import { DBQuestao } from '../services/db';

const q = (id: string, disciplina: string, corretaId: string | null): DBQuestao => ({
  id, disciplina, enunciado: '',
  concursos: { id: '', banca: '', orgao: '', ano: 2023 },
  opcoes: ['a', 'b', 'c'].map(s => ({ id: `${id}-${s}`, texto: s, is_correta: `${id}-${s}` === corretaId })),
});

const questoes: DBQuestao[] = [
  q('1', 'Língua Portuguesa', '1-a'),
  q('2', 'Língua Inglesa', '2-b'),
  q('3', 'Sinais e sistemas', '3-c'),
  q('4', 'Circuitos elétricos', null), // sem gabarito
];

describe('scoring', () => {
  it('pontua só as respostas informadas; o resto é branco (0)', () => {
    // acerta a 1, erra a 2, não responde 3 e 4
    const respostas = { '1': '1-a', '2': '2-a' };
    expect(pontuar(questoes, respostas)).toBe(1);
    expect(respondidas(questoes, respostas)).toBe(2);
  });

  it('questão sem opção correta nunca pontua', () => {
    expect(pontuar([questoes[3]], { '4': '4-a' })).toBe(0);
  });

  it('temGabarito detecta ao menos uma questão com gabarito', () => {
    expect(temGabarito(questoes)).toBe(true);
    expect(temGabarito([questoes[3]])).toBe(false);
  });

  it('desempenho agrupado por bloco', () => {
    const respostas = { '1': '1-a', '2': '2-b', '3': '3-a' };
    const d = desempenhoPorBloco(questoes, respostas);
    expect(d['Língua Portuguesa']).toEqual({ corretas: 1, total: 1 });
    expect(d['Língua Inglesa']).toEqual({ corretas: 1, total: 1 });
    expect(d['Bloco I']).toEqual({ corretas: 0, total: 1 });
    expect(d['Bloco II']).toEqual({ corretas: 0, total: 1 });
  });
});
