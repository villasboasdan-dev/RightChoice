// Types for local storage schemas

export interface UserPreferences {
  feedback_imediato: boolean;
  ocultar_tempo_questao: boolean;
}

export interface ActiveSession {
  id: string;
  duracao_total_minutos: number;
  tempo_restante_segundos: number;
  tempo_total_decorrido_segundos: number;
  questoes_selecionadas: any[]; // using any for now, will type properly later
  respostas_usuario: Record<string, string>; // questao_id -> opcao_id
  cronometro_questoes: Record<string, number>; // questao_id -> segundos
  timestamp_inicio: string;
}

export interface SessionHistoryEntry {
  session_id: string;
  data_conclusao: string;
  duracao_planejada_minutos: number;
  tempo_gasto_segundos: number;
  pontuacao_total: number;
  total_questoes: number;
  desempenho_por_disciplina: Record<string, { corretas: number; total: number }>;
}

const PREFIX = 'rightchoice_';

export const storage = {
  get<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;
    try {
      const item = window.localStorage.getItem(`${PREFIX}${key}`);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error reading ${key} from localStorage:`, error);
      return null;
    }
  },
  
  set<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    } catch (error) {
      console.error(`Error saving ${key} to localStorage:`, error);
    }
  },

  remove(key: string): void {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(`${PREFIX}${key}`);
  },
  
  getUserPreferences(): UserPreferences {
    const prefs = this.get<UserPreferences>('user_preferences');
    return prefs || { feedback_imediato: false, ocultar_tempo_questao: false };
  },
  
  saveUserPreferences(prefs: UserPreferences): void {
    this.set('user_preferences', prefs);
  },
  
  getActiveSession(): ActiveSession | null {
    return this.get<ActiveSession>('active_session');
  },
  
  saveActiveSession(session: ActiveSession): void {
    this.set('active_session', session);
  },
  
  clearActiveSession(): void {
    this.remove('active_session');
  },
  
  getSessionHistory(): SessionHistoryEntry[] {
    return this.get<SessionHistoryEntry[]>('session_history') || [];
  },
  
  addSessionHistory(entry: SessionHistoryEntry): void {
    const history = this.getSessionHistory();
    history.push(entry);
    this.set('session_history', history);
  }
};