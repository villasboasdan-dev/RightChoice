import { storage, UserPreferences } from '../services/storage';

describe('User Preferences Storage', () => {
  beforeEach(() => {
    // Clear mock localStorage
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
  });

  it('should return default preferences if none exist', () => {
    const prefs = storage.getUserPreferences();
    expect(prefs).toEqual({ feedback_imediato: false, ocultar_tempo_questao: false });
  });

  it('should save and retrieve user preferences', () => {
    const newPrefs: UserPreferences = {
      feedback_imediato: true,
      ocultar_tempo_questao: true
    };
    
    storage.saveUserPreferences(newPrefs);
    const retrieved = storage.getUserPreferences();
    
    expect(retrieved).toEqual(newPrefs);
  });
});