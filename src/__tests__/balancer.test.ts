import { generateBalancedSession, bucketOf, bucketLabel, TARGETS_BY_HOURS } from '../lib/balancer';
import { DBQuestao } from '../services/db';

const mk = (id: string, disciplina: string): DBQuestao => ({
  id, disciplina, enunciado: '',
  concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [],
});

// pool grande: 20 PT · 20 EN · 40 Bloco I · 40 Bloco II · 40 Bloco III
const pool: DBQuestao[] = [
  ...Array.from({ length: 20 }, (_, i) => mk(`p${i}`, 'Língua Portuguesa II')),
  ...Array.from({ length: 20 }, (_, i) => mk(`e${i}`, 'Língua Inglesa')),
  ...Array.from({ length: 40 }, (_, i) => mk(`b1-${i}`, 'Sinais e sistemas')),
  ...Array.from({ length: 40 }, (_, i) => mk(`b2-${i}`, 'Circuitos elétricos')),
  ...Array.from({ length: 40 }, (_, i) => mk(`b3-${i}`, 'Redes de computadores')),
];

const conta = (qs: DBQuestao[], b: string) => qs.filter(q => bucketOf(q.disciplina) === b).length;

describe('bucketOf / bucketLabel', () => {
  it('classifica português, inglês e os 3 blocos', () => {
    expect(bucketOf('LÍNGUA PORTUGUESA II')).toBe('portugues');
    expect(bucketOf('Língua Inglesa')).toBe('ingles');
    expect(bucketOf('Controle linear discreto')).toBe('bloco1');
    expect(bucketOf('Máquinas elétricas')).toBe('bloco2');
    expect(bucketOf('Sistemas operacionais')).toBe('bloco3');
    expect(bucketOf('Conhecimentos Específicos')).toBe('bloco3'); // fallback
  });
  it('rótulos dos blocos', () => {
    expect(bucketLabel('bloco1')).toBe('Bloco I');
    expect(bucketLabel('portugues')).toBe('Língua Portuguesa');
  });
});

describe('generateBalancedSession — alvo por bloco', () => {
  it('4h = 10/10/20/15/15 = 70', () => {
    const { questions, hasFallback } = generateBalancedSession(pool, 4);
    expect(questions.length).toBe(70);
    expect(conta(questions, 'portugues')).toBe(10);
    expect(conta(questions, 'ingles')).toBe(10);
    expect(conta(questions, 'bloco1')).toBe(20);
    expect(conta(questions, 'bloco2')).toBe(15);
    expect(conta(questions, 'bloco3')).toBe(15);
    expect(hasFallback).toBe(false);
  });

  it('2h = 5/5/10/8/7 = 35 · 1h = 4/4/5/4/3 = 20', () => {
    const s2 = generateBalancedSession(pool, 2).questions;
    expect(s2.length).toBe(35);
    expect([conta(s2, 'portugues'), conta(s2, 'ingles'), conta(s2, 'bloco1'), conta(s2, 'bloco2'), conta(s2, 'bloco3')])
      .toEqual([5, 5, 10, 8, 7]);

    const s1 = generateBalancedSession(pool, 1).questions;
    expect(s1.length).toBe(20);
    expect([conta(s1, 'portugues'), conta(s1, 'ingles'), conta(s1, 'bloco1'), conta(s1, 'bloco2'), conta(s1, 'bloco3')])
      .toEqual([4, 4, 5, 4, 3]);
  });

  it('completa déficit de um bloco com sobras e marca hasFallback', () => {
    const magro: DBQuestao[] = [
      mk('p0', 'Língua Portuguesa II'),
      ...Array.from({ length: 30 }, (_, i) => mk(`b1-${i}`, 'Sinais e sistemas')),
    ];
    const { questions, hasFallback } = generateBalancedSession(magro, 1); // quer 20
    expect(questions.length).toBe(20);
    expect(hasFallback).toBe(true);
    expect(conta(questions, 'bloco1')).toBe(19); // 5 do alvo + 14 completando o déficit de PT/EN/II/III
  });

  it('ordena Português → Inglês → Bloco I → II → III', () => {
    const { questions } = generateBalancedSession(pool, 2);
    const ord = ['portugues', 'ingles', 'bloco1', 'bloco2', 'bloco3'];
    const idxs = questions.map(q => ord.indexOf(bucketOf(q.disciplina)));
    for (let i = 1; i < idxs.length; i++) expect(idxs[i]).toBeGreaterThanOrEqual(idxs[i - 1]);
  });

  it('TARGETS_BY_HOURS soma ao total esperado', () => {
    const soma = (h: number) => Object.values(TARGETS_BY_HOURS[h]).reduce((a, b) => a + b, 0);
    expect(soma(4)).toBe(70);
    expect(soma(2)).toBe(35);
    expect(soma(1)).toBe(20);
  });
});
