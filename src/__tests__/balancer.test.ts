import { generateSession, DistributionConfig } from '../lib/balancer';
import { DBQuestao } from '../services/db';

describe('balancer logic', () => {
  it('should fall back to other disciplines when a discipline lacks questions', () => {
    const availableQuestions: DBQuestao[] = [
      { id: '1', disciplina: 'Língua Portuguesa', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '2', disciplina: 'Língua Portuguesa', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '3', disciplina: 'Sinais e sistemas', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '4', disciplina: 'Sinais e sistemas', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '5', disciplina: 'Sinais e sistemas', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
    ];
    
    // Request 2 Língua Portuguesa and 3 Sinais e sistemas
    const config: DistributionConfig = {
      'Língua Portuguesa': 3, // Requesting 3, but only 2 available
      'Sinais e sistemas': 2
    };

    const result = generateSession(availableQuestions, config, 5);
    
    expect(result.questions.length).toBe(5);
    expect(result.questions.filter(q => q.disciplina === 'Língua Portuguesa').length).toBe(2);
    expect(result.questions.filter(q => q.disciplina === 'Sinais e sistemas').length).toBe(3);
    expect(result.hasFallback).toBe(true);
  });

  it('should strictly order questions: Portuguese, English, then Specific Knowledge (per Cronograma order)', () => {
    const availableQuestions: DBQuestao[] = [
      { id: '1', disciplina: 'Sistemas operacionais', enunciado: 'SO q', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '2', disciplina: 'Língua Inglesa', enunciado: 'Ing q', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '3', disciplina: 'Língua Portuguesa', enunciado: 'Port q', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '4', disciplina: 'Circuitos elétricos', enunciado: 'Circ q', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '5', disciplina: 'Sinais e sistemas', enunciado: 'Sinais q', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
    ];

    const config: DistributionConfig = {
      'Língua Portuguesa': 1,
      'Língua Inglesa': 1,
      'Circuitos elétricos': 1,
      'Sinais e sistemas': 1,
      'Sistemas operacionais': 1
    };

    const result = generateSession(availableQuestions, config, 5);

    expect(result.questions.length).toBe(5);
    // Correct Order should be:
    // 1. Língua Portuguesa
    // 2. Língua Inglesa
    // 3. Sinais e sistemas
    // 4. Circuitos elétricos
    // 5. Sistemas operacionais
    expect(result.questions[0].disciplina).toBe('Língua Portuguesa');
    expect(result.questions[1].disciplina).toBe('Língua Inglesa');
    expect(result.questions[2].disciplina).toBe('Sinais e sistemas');
    expect(result.questions[3].disciplina).toBe('Circuitos elétricos');
    expect(result.questions[4].disciplina).toBe('Sistemas operacionais');
  });
});
