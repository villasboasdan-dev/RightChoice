// Types for local storage schemas

export interface UserPreferences {
  feedback_imediato: boolean;
  ocultar_tempo_questao: boolean;
  ver_anotacoes: boolean;
  alertas_sonoros: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  feedback_imediato: false,
  ocultar_tempo_questao: false,
  ver_anotacoes: false,
  alertas_sonoros: true,
};

export const ANOTACAO_MAX = 100;

export interface ActiveSession {
  id: string;
  duracao_total_minutos: number;
  tempo_restante_segundos: number;
  tempo_total_decorrido_segundos: number;
  questoes_selecionadas: any[]; // using any for now, will type properly later
  respostas_usuario: Record<string, string>; // questao_id -> opcao_id (confirmada no simulado)
  cartao_respostas?: Record<string, string>; // questao_id -> opcao_id (pintada no cartão)
  cronometro_questoes: Record<string, number>; // questao_id -> segundos
  tempo_cartao_segundos?: number; // tempo gasto preenchendo o cartão
  timestamp_inicio: string;
}

export interface SessionHistoryEntry {
  session_id: string;
  data_conclusao: string;
  duracao_planejada_minutos: number;
  tempo_gasto_segundos: number;
  tempo_cartao_segundos?: number;
  pontuacao_total: number;
  total_questoes: number;
  desempenho_por_disciplina: Record<string, { corretas: number; total: number }>;
  desempenho_por_bloco?: Record<string, { corretas: number; total: number }>;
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
    const prefs = this.get<Partial<UserPreferences>>('user_preferences');
    return { ...DEFAULT_PREFERENCES, ...(prefs || {}) };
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

  // Última sessão concluída — usada pelo modo revisão (não é limpa ao sair).
  getUltimaSessao(): ActiveSession | null {
    return this.get<ActiveSession>('ultima_sessao');
  },

  saveUltimaSessao(session: ActiveSession): void {
    this.set('ultima_sessao', session);
  },

  // Anotações pessoais por questão (persistem entre sessões).
  getAnotacoes(): Record<string, string> {
    return this.get<Record<string, string>>('anotacoes') || {};
  },

  getAnotacao(questaoId: string): string {
    return this.getAnotacoes()[questaoId] || '';
  },

  saveAnotacao(questaoId: string, texto: string): void {
    const anotacoes = this.getAnotacoes();
    const limpo = (texto || '').slice(0, ANOTACAO_MAX);
    if (limpo) {
      anotacoes[questaoId] = limpo;
    } else {
      delete anotacoes[questaoId];
    }
    this.set('anotacoes', anotacoes);
  },

  getSessionHistory(): SessionHistoryEntry[] {
    return this.get<SessionHistoryEntry[]>('session_history') || [];
  },

  addSessionHistory(entry: SessionHistoryEntry): void {
    const history = this.getSessionHistory();
    history.push(entry);
    this.set('session_history', history);
  },

  // Marca que o histórico/anotações locais já foram enviados para a conta logada.
  isMigrado(): boolean {
    return this.get<boolean>('migrado') === true;
  },

  setMigrado(): void {
    this.set('migrado', true);
  },
};