import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { storage, SessionHistoryEntry } from '../../services/storage';
import { userData } from '../../services/userData';

function formatTime(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function ResultsPage() {
  const router = useRouter();
  const [result, setResult] = useState<SessionHistoryEntry | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [podeRevisar, setPodeRevisar] = useState(false);

  useEffect(() => {
    userData.listSessoes().then(list => {
      if (list.length > 0) setResult(list[list.length - 1]);
      setCarregando(false);
    });
    setPodeRevisar(!!storage.getUltimaSessao());
  }, []);

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <p className="text-slate-500 font-semibold">Calculando resultado…</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <p className="text-slate-500 font-semibold">Nenhum resultado recente encontrado.</p>
        <button onClick={() => router.push('/')} className="ml-4 text-indigo-600 font-bold underline">Voltar</button>
      </div>
    );
  }

  const breakdown = (result.desempenho_por_bloco && Object.keys(result.desempenho_por_bloco).length > 0)
    ? result.desempenho_por_bloco
    : result.desempenho_por_disciplina;
  const breakdownTitulo = (result.desempenho_por_bloco && Object.keys(result.desempenho_por_bloco).length > 0)
    ? 'Desempenho por Bloco'
    : 'Desempenho por Disciplina';

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 font-sans">
      <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8 text-center mt-6">
        <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
          <span className="text-4xl">🏆</span>
        </div>
        <h1 className="text-3xl font-black text-slate-900 mb-1">Simulado Concluído!</h1>
        <p className="text-slate-400 text-sm font-semibold tracking-wide uppercase mb-6">Excelente esforço!</p>

        <div className="grid grid-cols-3 gap-2 mb-6">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Planejado</span>
            <span className="text-sm font-extrabold text-slate-700">{result.duracao_planejada_minutos} min</span>
          </div>
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Simulado</span>
            <span className="text-sm font-extrabold text-slate-700">{formatTime(result.tempo_gasto_segundos)}</span>
          </div>
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cartão</span>
            <span className="text-sm font-extrabold text-slate-700">
              {result.tempo_cartao_segundos != null ? formatTime(result.tempo_cartao_segundos) : '—'}
            </span>
          </div>
        </div>

        <div className="bg-indigo-600 text-white rounded-3xl p-6 mb-6 shadow-xl shadow-indigo-100">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">Sua Pontuação</p>
          <p className="text-5xl font-black mt-2">
            {result.pontuacao_total} <span className="text-2xl text-indigo-300">/ {result.total_questoes}</span>
          </p>
          <p className="text-xs text-indigo-200/80 mt-1.5 font-medium">Conta só o que foi pintado no cartão</p>
        </div>

        <div className="text-left mb-8">
          <h2 className="text-lg font-black text-slate-800 mb-4 border-b border-slate-100 pb-2">{breakdownTitulo}</h2>
          {(!breakdown || Object.keys(breakdown).length === 0) ? (
            <p className="text-sm text-slate-500 italic">Sem dados disponíveis.</p>
          ) : (
            <div className="space-y-4">
              {Object.entries(breakdown).map(([chave, stats]) => {
                const percent = stats.total > 0 ? Math.round((stats.corretas / stats.total) * 100) : 0;
                let barColor = 'bg-indigo-600';
                if (percent >= 70) barColor = 'bg-emerald-500';
                else if (percent < 50) barColor = 'bg-rose-500';
                return (
                  <div key={chave} className="bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="font-bold text-sm text-slate-700 leading-tight">{chave}</span>
                      <span className="text-xs font-extrabold text-slate-500 shrink-0 ml-3">{stats.corretas} / {stats.total} ({percent}%)</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                      <div className={`${barColor} h-full rounded-full transition-all duration-300`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {podeRevisar && (
          <button
            onClick={() => router.push('/simulado/active?revisao=1')}
            className="w-full mb-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl active:scale-95 transition shadow-lg shadow-indigo-100"
          >
            Revisar questões
          </button>
        )}
        <button
          onClick={() => router.push('/')}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl active:scale-95 transition shadow-lg shadow-slate-200"
        >
          Voltar ao Início
        </button>
      </div>
    </div>
  );
}
