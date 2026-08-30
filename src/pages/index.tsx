import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { storage, SessionHistoryEntry, UserPreferences, DEFAULT_PREFERENCES } from '../services/storage';
import { userData, UserStats } from '../services/userData';
import { useAuth } from '../context/AuthProvider';
import { Settings, Trophy, Play, Sparkles, Flame, LogIn, LogOut, ChevronDown } from 'lucide-react';
import { Toggle } from '../components/Toggle';
import { APP_VERSION } from '../version';

function fmtSeg(s: number) {
  if (s >= 60) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${s}s`;
}

export default function Dashboard() {
  const router = useRouter();
  const { user, loading: authLoading, signIn, logout } = useAuth();
  const [history, setHistory] = useState<SessionHistoryEntry[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [histAberto, setHistAberto] = useState(false);

  useEffect(() => {
    setPrefs(storage.getUserPreferences());
  }, []);

  useEffect(() => {
    if (authLoading) return;
    userData.listSessoes().then(setHistory);
    userData.stats().then(setStats);
  }, [authLoading, user?.id]);

  const startSession = (hours: number) => router.push(`/simulado/active?hours=${hours}`);

  const updatePref = (patch: Partial<UserPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    storage.saveUserPreferences(next);
  };

  const nome = (user?.user_metadata?.name as string) || user?.email || '';

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 font-sans text-slate-800 flex flex-col justify-between">
      <div className="max-w-md mx-auto w-full space-y-6">

        <header className="pt-6 pb-2 text-center relative">
          <div className="inline-flex p-3 bg-indigo-100 text-indigo-600 rounded-2xl shadow-inner mb-3">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-1.5">
            RightChoice <span className="bg-indigo-600 text-white text-[10px] uppercase px-2 py-0.5 rounded-md font-extrabold tracking-widest align-middle">PWA</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-semibold tracking-wide uppercase">Simulado de Alta Performance</p>
        </header>

        {/* Autenticação */}
        <div className="flex justify-center">
          {user ? (
            <div className="flex items-center gap-3 bg-white rounded-full pl-4 pr-2 py-1.5 border border-slate-200 shadow-sm">
              <span className="text-sm font-bold text-slate-600 truncate max-w-[180px]">{nome}</span>
              <button onClick={logout} aria-label="Sair" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn().catch(() => {})}
              className="flex items-center gap-2 bg-white text-slate-700 font-bold text-sm px-5 py-2.5 rounded-full border border-slate-200 shadow-sm hover:bg-slate-50 active:scale-95 transition"
            >
              <LogIn className="w-4 h-4 text-indigo-500" /> Entrar com Google
            </button>
          )}
        </div>

        {/* Stats do usuário logado / faixa anônima */}
        {user && stats && stats.total_simulados > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Simulados" valor={String(stats.total_simulados)} />
            <StatCard label="% média de acertos" valor={`${stats.media_acertos_pct}%`} />
            <StatCard label="Tempo médio / questão" valor={fmtSeg(stats.tempo_medio_por_questao_seg)} />
            <StatCard label="Anotações feitas" valor={String(stats.total_anotacoes)} />
          </div>
        )}
        {!user && history.length > 0 && (
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white p-4 rounded-3xl shadow-lg shadow-orange-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2.5 rounded-xl"><Flame className="w-6 h-6 text-white" /></div>
              <div>
                <p className="text-xs text-orange-100 font-extrabold uppercase tracking-wider">Seu Desempenho Total</p>
                <p className="text-lg font-black">
                  {history.reduce((a, c) => a + c.pontuacao_total, 0)} de {history.reduce((a, c) => a + c.total_questoes, 0)} acertos
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Configurações */}
        <section className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100/80">
          <h2 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-500" /> Configurações do Jogo
          </h2>
          <div className="space-y-4">
            <Toggle label="Feedback imediato" hint="Verde/vermelho ao confirmar (quando há gabarito); trava a questão"
              checked={prefs.feedback_imediato} onChange={v => updatePref({ feedback_imediato: v })} />
            <Toggle label="Ocultar tempo por questão" hint="Some só o cronômetro da questão atual"
              checked={prefs.ocultar_tempo_questao} onChange={v => updatePref({ ocultar_tempo_questao: v })} />
            <Toggle label="Ver anotações" hint="Mostra o campo de anotações durante o simulado"
              checked={prefs.ver_anotacoes} onChange={v => updatePref({ ver_anotacoes: v })} />
            <Toggle label="Alertas sonoros" hint="Bipe a cada 30 min e nos 10 min finais"
              checked={prefs.alertas_sonoros} onChange={v => updatePref({ alertas_sonoros: v })} />
          </div>
        </section>

        {/* Modos */}
        <section className="space-y-3">
          <h2 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
            <Play className="w-5 h-5 text-indigo-500" /> Iniciar Novo Desafio
          </h2>
          <ModoBtn onClick={() => startSession(4)} cor="from-indigo-600 to-indigo-700" tag="Super Simulado"
            titulo="4 Horas Completo" sub="70 questões • 10/10/20/15/15" emoji="🔥" />
          <ModoBtn onClick={() => startSession(2)} cor="from-blue-500 to-blue-600" tag="Desafio Médio"
            titulo="2 Horas Intensivo" sub="35 questões • 5/5/10/8/7" emoji="⚡" />
          <ModoBtn onClick={() => startSession(1)} cor="from-violet-500 to-violet-600" tag="Foco Rápido"
            titulo="1 Hora Expresso" sub="20 questões • 4/4/5/4/3" emoji="⏱️" />
        </section>

        {/* Histórico recolhível */}
        <section className="bg-white rounded-3xl shadow-sm border border-slate-100/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setHistAberto(v => !v)}
            aria-expanded={histAberto}
            className="w-full p-5 flex items-center justify-between active:bg-slate-50 transition"
          >
            <span className="text-base font-black text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-indigo-500" /> Histórico ({history.length})
            </span>
            <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${histAberto ? 'rotate-180' : ''}`} />
          </button>
          {histAberto && (
            <div className="px-5 pb-5">
              {history.length === 0 ? (
                <p className="text-slate-400 text-sm font-semibold text-center py-4">Nenhum simulado concluído ainda.</p>
              ) : (
                <div className="space-y-3">
                  {[...history].reverse().map(entry => {
                    const percent = entry.total_questoes ? Math.round((entry.pontuacao_total / entry.total_questoes) * 100) : 0;
                    return (
                      <div key={entry.session_id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center">
                        <div>
                          <p className="font-extrabold text-sm text-slate-700">{new Date(entry.data_conclusao).toLocaleDateString()}</p>
                          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{entry.duracao_planejada_minutos} min planejados</p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-indigo-600 text-base">{entry.pontuacao_total} / {entry.total_questoes}</p>
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mt-0.5 block">{percent}% acerto</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <footer className="max-w-md mx-auto w-full text-center pt-6 pb-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">RightChoice v{APP_VERSION}</span>
      </footer>
    </div>
  );
}

function StatCard({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm text-center">
      <span className="text-lg font-black text-indigo-600 block leading-none">{valor}</span>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
    </div>
  );
}

function ModoBtn({ onClick, cor, tag, titulo, sub, emoji }: {
  onClick: () => void; cor: string; tag: string; titulo: string; sub: string; emoji: string;
}) {
  return (
    <button onClick={onClick}
      className={`w-full text-left bg-gradient-to-r ${cor} text-white p-5 rounded-3xl shadow-lg shadow-indigo-100 flex items-center justify-between transition active:scale-[0.98]`}>
      <div>
        <span className="bg-white/20 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md text-white/90">{tag}</span>
        <h3 className="text-xl font-black mt-1 leading-none">{titulo}</h3>
        <p className="text-xs text-white/80 mt-1 font-semibold leading-tight">{sub}</p>
      </div>
      <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center shrink-0"><span className="text-xl">{emoji}</span></div>
    </button>
  );
}
