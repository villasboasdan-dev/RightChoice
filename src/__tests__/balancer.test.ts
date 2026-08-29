import { generateBalancedSession, bucketOf, TARGETS_BY_HOURS } from '../lib/balancer';
import { DBQuestao } from '../services/db';

const mk = (id: string, disciplina: string): DBQuestao => ({
  id,
  disciplina,
  enunciado: '',
  concursos: { id: '', banca: '', orgao: '', ano: 2023 },
  opcoes: [],
});

// pool grande: 20 PT, 20 EN, 80 específicas variadas
const pool: DBQuestao[] = [
  ...Array.from({ length: 20 }, (_, i) => mk(`p${i}`, 'Língua Portuguesa II')),
  ...Array.from({ length: 20 }, (_, i) => mk(`e${i}`, 'Língua Inglesa')),
  ...Array.from({ length: 40 }, (_, i) => mk(`s${i}`, 'Sinais e sistemas')),
  ...Array.from({ length: 40 }, (_, i) => mk(`c${i}`, 'Circuitos elétricos')),
];

describe('bucketOf', () => {
  it('classifica em portugues / ingles / especificos', () => {
    expect(bucketOf('LÍNGUA PORTUGUESA II')).toBe('portugues');
    expect(bucketOf('Língua Inglesa')).toBe('ingles');
    expect(bucketOf('Instrumentação industrial')).toBe('especificos');
    expect(bucketOf('Conhecimentos Específicos')).toBe('especificos');
  });
});

describe('generateBalancedSession', () => {
  it('1 hora -> 4 + 4 + 12 = 20 questões', () => {
    const { questions, hasFallback } = generateBalancedSession(pool, 1);
    expect(questions.length).toBe(20);
    expect(questions.filter(q => bucketOf(q.disciplina) === 'portugues').length).toBe(4);
    expect(questions.filter(q => bucketOf(q.disciplina) === 'ingles').length).toBe(4);
    expect(questions.filter(q => bucketOf(q.disciplina) === 'especificos').length).toBe(12);
    expect(hasFallback).toBe(false);
  });

  it('2 horas -> 5 + 5 + 25 = 35; 4 horas -> 10 + 10 + 50 = 70', () => {
    expect(generateBalancedSession(pool, 2).questions.length).toBe(35);
    expect(generateBalancedSession(pool, 4).questions.length).toBe(70);
  });

  it('completa o déficit com outra faixa e marca hasFallback', () => {
    const magro: DBQuestao[] = [
      mk('p0', 'Língua Portuguesa II'),
      ...Array.from({ length: 30 }, (_, i) => mk(`s${i}`, 'Sinais e sistemas')),
    ];
    // 1h quer 4 PT + 4 EN + 12 CE = 20; só há 1 PT e 0 EN -> 7 vêm de específicas
    const { questions, hasFallback } = generateBalancedSession(magro, 1);
    expect(questions.length).toBe(20);
    expect(hasFallback).toBe(true);
    expect(questions.filter(q => bucketOf(q.disciplina) === 'especificos').length).toBe(19);
  });

  it('ordena Português -> Inglês -> específicas (ordem do Cronograma)', () => {
    const { questions } = generateBalancedSession(pool, 1);
    const buckets = questions.map(q => bucketOf(q.disciplina));
    expect(buckets.indexOf('ingles')).toBeGreaterThan(buckets.lastIndexOf('portugues'));
    expect(buckets.indexOf('especificos')).toBeGreaterThan(buckets.lastIndexOf('ingles'));
    // "Sinais e sistemas" vem antes de "Circuitos elétricos" na SPECIFIC_KNOWLEDGE_ORDER
    const especificas = questions.filter(q => bucketOf(q.disciplina) === 'especificos').map(q => q.disciplina);
    const primeiroCirc = especificas.indexOf('Circuitos elétricos');
    const ultimoSinais = especificas.lastIndexOf('Sinais e sistemas');
    if (primeiroCirc !== -1 && ultimoSinais !== -1) {
      expect(primeiroCirc).toBeGreaterThan(ultimoSinais);
    }
  });

  it('TARGETS_BY_HOURS soma ao total esperado', () => {
    const soma = (h: number) => Object.values(TARGETS_BY_HOURS[h]).reduce((a, b) => a + b, 0);
    expect(soma(4)).toBe(70);
    expect(soma(2)).toBe(35);
    expect(soma(1)).toBe(20);
  });
});
