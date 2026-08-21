import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { storage, SessionHistoryEntry, UserPreferences } from '../services/storage';
import { Settings, Trophy, Play, Sparkles, Check, Flame } from 'lucide-react';

export default function Dashboard() {
  const router = useRouter();
  const [history, setHistory] = useState<SessionHistoryEntry[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>({ feedback_imediato: false, ocultar_tempo_questao: false });

  useEffect(() => {
    setHistory(storage.getSessionHistory());
    setPrefs(storage.getUserPreferences());
  }, []);

  const startSession = (hours: number) => {
    router.push(`/simulado/active?hours=${hours}`);
  };

  const toggleFeedback = () => {
    const newPrefs = { ...prefs, feedback_imediato: !prefs.feedback_imediato };
    setPrefs(newPrefs);
    storage.saveUserPreferences(newPrefs);
  };

  const toggleTimer = () => {
    const newPrefs = { ...prefs, ocultar_tempo_questao: !prefs.ocultar_tempo_questao };
    setPrefs(newPrefs);
    storage.saveUserPreferences(newPrefs);
  };

  // Get total questions answered in history to show a mini-stat
  const totalCorrectHistory = history.reduce((acc, curr) => acc + curr.pontuacao_total, 0);
  const totalQuestionsHistory = history.reduce((acc, curr) => acc + curr.total_questoes, 0);

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 font-sans text-slate-800 flex flex-col justify-between">
      <div className="max-w-md mx-auto w-full space-y-6">
        
        {/* Header Block */}
        <header className="pt-6 pb-2 text-center relative">
          <div className="inline-flex p-3 bg-indigo-100 text-indigo-600 rounded-2xl shadow-inner mb-3">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-1.5">
            RightChoice <span className="bg-indigo-600 text-white text-[10px] uppercase px-2 py-0.5 rounded-md font-extrabold tracking-widest align-middle">PWA</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-semibold tracking-wide uppercase">Simulado de Alta Performance</p>
        </header>

        {/* Gamified Stat Streak Box */}
        {history.length > 0 && (
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white p-4 rounded-3xl shadow-lg shadow-orange-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2.5 rounded-xl">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-xs text-orange-100 font-extrabold uppercase tracking-wider">Seu Desempenho Total</p>
                <p className="text-lg font-black">{totalCorrectHistory} de {totalQuestionsHistory} acertos</p>
              </div>
            </div>
            <div className="bg-white/20 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider">
              {Math.round((totalCorrectHistory / totalQuestionsHistory) * 100)}%
            </div>
          </div>
        )}

        {/* Configuration Panel */}
        <section className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100/80">
          <h2 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-500" /> Configurações do Jogo
          </h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-slate-700 block">Feedback imediato</span>
                <span className="text-[11px] text-slate-400 leading-none">Mostra verde/vermelho ao tocar</span>
              </div>
              <button 
                onClick={toggleFeedback}
                className={`w-12 h-6.5 rounded-full transition-colors relative focus:outline-none ${prefs.feedback_imediato ? 'bg-indigo-600' : 'bg-slate-200'}`}
              >
                <div className={`w-4.5 h-4.5 bg-white rounded-full absolute top-1 transition-transform ${prefs.feedback_imediato ? 'left-6.5' : 'left-1'}`} />
              </button>
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-slate-700 block">Ocultar tempo por questão</span>
                <span className="text-[11px] text-slate-400 leading-none">Diminui a pressão por questão</span>
              </div>
              <button 
                onClick={toggleTimer}
                className={`w-12 h-6.5 rounded-full transition-colors relative focus:outline-none ${prefs.ocultar_tempo_questao ? 'bg-indigo-600' : 'bg-slate-200'}`}
              >
                <div className={`w-4.5 h-4.5 bg-white rounded-full absolute top-1 transition-transform ${prefs.ocultar_tempo_questao ? 'left-6.5' : 'left-1'}`} />
              </button>
            </div>
          </div>
        </section>

        {/* Play Modes Selection */}
        <section className="space-y-3">
          <h2 className="text-base font-black text-slate-900 mb-1 flex items-center gap-2">
            <Play className="w-5 h-5 text-indigo-500" /> Iniciar Novo Desafio
          </h2>
          
          {/* Mode 4 Hours */}
          <button 
            onClick={() => startSession(4)}
            className="w-full text-left bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white p-5 rounded-3xl shadow-lg shadow-indigo-100 flex items-center justify-between transition active:scale-[0.98]"
          >
            <div>
              <span className="bg-indigo-500/50 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md text-indigo-100">Super Simulado</span>
              <h3 className="text-xl font-black mt-1 leading-none">4 Horas Completo</h3>
              <p className="text-xs text-indigo-100/80 mt-1 font-semibold leading-tight">100% Edital • Resistência Total</p>
            </div>
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
              <span className="text-xl">🔥</span>
            </div>
          </button>
          
          {/* Mode 2 Hours */}
          <button 
            onClick={() => startSession(2)}
            className="w-full text-left bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white p-5 rounded-3xl shadow-lg shadow-blue-100 flex items-center justify-between transition active:scale-[0.98]"
          >
            <div>
              <span className="bg-blue-400/50 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md text-blue-50">Desafio Médio</span>
              <h3 className="text-xl font-black mt-1 leading-none">2 Horas Intensivo</h3>
              <p className="text-xs text-blue-100/80 mt-1 font-semibold leading-tight">50% Edital • Revisão Prática</p>
            </div>
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
              <span className="text-xl">⚡</span>
            </div>
          </button>
          
          {/* Mode 1 Hour */}
          <button 
            onClick={() => startSession(1)}
            className="w-full text-left bg-gradient-to-r from-violet-500 to-violet-600 hover:from-violet-600 hover:to-violet-700 text-white p-5 rounded-3xl shadow-lg shadow-violet-100 flex items-center justify-between transition active:scale-[0.98]"
          >
            <div>
              <span className="bg-violet-400/50 text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-md text-violet-50">Foco Rápido</span>
              <h3 className="text-xl font-black mt-1 leading-none">1 Hora Expresso</h3>
              <p className="text-xs text-violet-100/80 mt-1 font-semibold leading-tight">25% Edital • Estudo Corrente</p>
            </div>
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
              <span className="text-xl">⏱️</span>
            </div>
          </button>
        </section>

        {/* History List */}
        <section className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100/80">
          <h2 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-indigo-500" /> Seus Conquistas Recentes
          </h2>
          
          {history.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-slate-400 text-sm font-semibold">Nenhum simulado concluído.</p>
              <p className="text-xs text-slate-400/80 mt-1 leading-tight">Conclua seu primeiro simulado para ver seu histórico aqui!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.slice(-3).reverse().map((entry, idx) => {
                const percent = Math.round((entry.pontuacao_total / entry.total_questoes) * 100);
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
        </section>

      </div>
    </div>
  );
}
