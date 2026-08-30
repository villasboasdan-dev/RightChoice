// Fachada de dados do usuário: logado -> Supabase (RLS por auth.uid());
// anônimo -> localStorage. Preferências e sessão ativa continuam sempre locais.
import { supabase } from './db';
import { storage, SessionHistoryEntry, ANOTACAO_MAX } from './storage';

let uid: string | null = null;

export function setUser(id: string | null): void {
  uid = id;
}

interface SessaoRow {
  id: string;
  data_conclusao: string;
  duracao_planejada_minutos: number | null;
  tempo_gasto_segundos: number | null;
  tempo_cartao_segundos: number | null;
  pontuacao_total: number | null;
  total_questoes: number | null;
  desempenho: { por_bloco?: any; por_disciplina?: any } | null;
}

function entryToRow(e: SessionHistoryEntry, userId: string) {
  return {
    user_id: userId,
    data_conclusao: e.data_conclusao,
    duracao_planejada_minutos: e.duracao_planejada_minutos,
    tempo_gasto_segundos: e.tempo_gasto_segundos,
    tempo_cartao_segundos: e.tempo_cartao_segundos ?? null,
    pontuacao_total: e.pontuacao_total,
    total_questoes: e.total_questoes,
    desempenho: {
      por_bloco: e.desempenho_por_bloco || {},
      por_disciplina: e.desempenho_por_disciplina || {},
    },
  };
}

function rowToEntry(r: SessaoRow): SessionHistoryEntry {
  return {
    session_id: r.id,
    data_conclusao: r.data_conclusao,
    duracao_planejada_minutos: r.duracao_planejada_minutos ?? 0,
    tempo_gasto_segundos: r.tempo_gasto_segundos ?? 0,
    tempo_cartao_segundos: r.tempo_cartao_segundos ?? undefined,
    pontuacao_total: r.pontuacao_total ?? 0,
    total_questoes: r.total_questoes ?? 0,
    desempenho_por_disciplina: r.desempenho?.por_disciplina || {},
    desempenho_por_bloco: r.desempenho?.por_bloco || {},
  };
}

export interface UserStats {
  total_simulados: number;
  tempo_medio_por_questao_seg: number;
  total_anotacoes: number;
  media_acertos_pct: number;
}

export const userData = {
  logado(): boolean {
    return !!uid;
  },

  async listSessoes(): Promise<SessionHistoryEntry[]> {
    if (!uid) return storage.getSessionHistory();
    const { data, error } = await supabase
      .from('sessoes')
      .select('*')
      .eq('user_id', uid)
      .order('data_conclusao', { ascending: true });
    if (error || !data) return [];
    return (data as SessaoRow[]).map(rowToEntry);
  },

  async addSessao(entry: SessionHistoryEntry): Promise<void> {
    if (!uid) {
      storage.addSessionHistory(entry);
      return;
    }
    const { error } = await supabase.from('sessoes').insert(entryToRow(entry, uid));
    if (error) {
      console.error('Falha ao gravar sessão no Supabase, salvando localmente:', error);
      storage.addSessionHistory(entry);
    }
  },

  async getAnotacao(questaoId: string): Promise<string> {
    if (!uid) return storage.getAnotacao(questaoId);
    const { data } = await supabase
      .from('anotacoes')
      .select('texto')
      .eq('user_id', uid)
      .eq('questao_id', questaoId)
      .maybeSingle();
    return (data?.texto as string) || '';
  },

  async saveAnotacao(questaoId: string, texto: string): Promise<void> {
    const limpo = (texto || '').slice(0, ANOTACAO_MAX);
    if (!uid) {
      storage.saveAnotacao(questaoId, texto);
      return;
    }
    if (!limpo) {
      await supabase.from('anotacoes').delete().eq('user_id', uid).eq('questao_id', questaoId);
      return;
    }
    await supabase.from('anotacoes').upsert({
      user_id: uid,
      questao_id: questaoId,
      texto: limpo,
      updated_at: new Date().toISOString(),
    });
  },

  async stats(): Promise<UserStats> {
    const sessoes = await this.listSessoes();
    const totalQ = sessoes.reduce((a, s) => a + s.total_questoes, 0);
    const totalT = sessoes.reduce((a, s) => a + s.tempo_gasto_segundos, 0);
    const totalAcertos = sessoes.reduce((a, s) => a + s.pontuacao_total, 0);

    let totalAnot: number;
    if (uid) {
      const { count } = await supabase
        .from('anotacoes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', uid);
      totalAnot = count || 0;
    } else {
      totalAnot = Object.keys(storage.getAnotacoes()).length;
    }

    return {
      total_simulados: sessoes.length,
      tempo_medio_por_questao_seg: totalQ ? Math.round(totalT / totalQ) : 0,
      total_anotacoes: totalAnot,
      media_acertos_pct: totalQ ? Math.round((100 * totalAcertos) / totalQ) : 0,
    };
  },
};

/** Envia histórico/anotações locais para a conta no 1º login. */
export async function migrarDadosLocais(userId: string): Promise<void> {
  setUser(userId);
  if (storage.isMigrado()) return;

  const localSessoes = storage.getSessionHistory();
  if (localSessoes.length) {
    await supabase.from('sessoes').insert(localSessoes.map(e => entryToRow(e, userId)));
  }
  const anotRows = Object.entries(storage.getAnotacoes()).map(([questao_id, texto]) => ({
    user_id: userId,
    questao_id,
    texto: (texto || '').slice(0, ANOTACAO_MAX),
  }));
  if (anotRows.length) await supabase.from('anotacoes').upsert(anotRows);

  storage.setMigrado();
}
