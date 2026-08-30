import { storage, UserPreferences, DEFAULT_PREFERENCES, ANOTACAO_MAX } from '../services/storage';

describe('User Preferences Storage', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') window.localStorage.clear();
  });

  it('retorna os defaults quando não há nada salvo', () => {
    expect(storage.getUserPreferences()).toEqual({
      feedback_imediato: false,
      ocultar_tempo_questao: false,
      ver_anotacoes: false,
      alertas_sonoros: true,
    });
  });

  it('faz merge com os defaults para prefs antigas (ver_anotacoes / alertas_sonoros)', () => {
    window.localStorage.setItem(
      'rightchoice_user_preferences',
      JSON.stringify({ feedback_imediato: true, ocultar_tempo_questao: false })
    );
    expect(storage.getUserPreferences().ver_anotacoes).toBe(false);
    expect(storage.getUserPreferences().alertas_sonoros).toBe(true);
    expect(storage.getUserPreferences().feedback_imediato).toBe(true);
  });

  it('salva e recupera preferências', () => {
    const novo: UserPreferences = { ...DEFAULT_PREFERENCES, feedback_imediato: true, ver_anotacoes: true };
    storage.saveUserPreferences(novo);
    expect(storage.getUserPreferences()).toEqual(novo);
  });
});

describe('Anotações por questão', () => {
  beforeEach(() => {
    if (typeof window !== 'undefined') window.localStorage.clear();
  });

  it('salva, recupera e trunca em 100 caracteres', () => {
    storage.saveAnotacao('q1', 'lembrar da regra de concordância');
    expect(storage.getAnotacao('q1')).toBe('lembrar da regra de concordância');

    const longo = 'x'.repeat(250);
    storage.saveAnotacao('q2', longo);
    expect(storage.getAnotacao('q2').length).toBe(ANOTACAO_MAX);
  });

  it('texto vazio remove a anotação', () => {
    storage.saveAnotacao('q1', 'algo');
    storage.saveAnotacao('q1', '');
    expect(storage.getAnotacao('q1')).toBe('');
    expect(storage.getAnotacoes()).toEqual({});
  });
});
