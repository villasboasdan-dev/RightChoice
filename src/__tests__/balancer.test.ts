import { generateSession, DistributionConfig } from '../lib/balancer';
import { DBQuestao } from '../services/db';

describe('balancer logic', () => {
  it('should fall back to other disciplines when a discipline lacks questions', () => {
    const availableQuestions: DBQuestao[] = [
      { id: '1', disciplina: 'Português', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '2', disciplina: 'Português', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '3', disciplina: 'Matemática', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '4', disciplina: 'Matemática', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
      { id: '5', disciplina: 'Matemática', enunciado: '', concursos: { id: '', banca: '', orgao: '', ano: 2023 }, opcoes: [] },
    ];
    
    // Request 2 Português and 3 Matemática, but only 2 Português are available.
    const config: DistributionConfig = {
      'Português': 3, // Requesting 3, but only 2 available
      'Matemática': 2
    };

    const result = generateSession(availableQuestions, config, 5);
    
    expect(result.questions.length).toBe(5);
    expect(result.questions.filter(q => q.disciplina === 'Português').length).toBe(2);
    expect(result.questions.filter(q => q.disciplina === 'Matemática').length).toBe(3);
    expect(result.hasFallback).toBe(true);
  });
});