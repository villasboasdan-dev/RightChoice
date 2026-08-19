import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { storage, SessionHistoryEntry } from '../../services/storage';

export default function ResultsPage() {
  const router = useRouter();
  const [result, setResult] = useState<SessionHistoryEntry | null>(null);

  useEffect(() => {
    const history = storage.getSessionHistory();
    if (history.length > 0) {
      setResult(history[history.length - 1]);
    }
  }, []);

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  if (!result) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <p className="text-gray-500">Nenhum resultado recente encontrado.</p>
        <button onClick={() => router.push('/')} className="ml-4 text-blue-600 underline">Voltar</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border p-8 text-center mt-10">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Simulado Concluído!</h1>
        <p className="text-gray-500 mb-4">Tempo planejado: {result.duracao_planejada_minutos} minutos</p>
        <p className="text-sm text-gray-400 mb-6">Tempo decorrido: {formatTime(result.tempo_gasto_segundos)}</p>
        
        <div className="bg-blue-50 text-blue-800 rounded-xl p-6 mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide">Sua Pontuação</p>
          <p className="text-5xl font-black mt-2">
            {result.pontuacao_total} <span className="text-2xl text-blue-400">/ {result.total_questoes}</span>
          </p>
        </div>

        {/* Breakdown per Discipline */}
        <div className="text-left mb-8">
          <h2 className="text-lg font-bold text-gray-800 mb-3 border-b pb-2">Desempenho por Disciplina</h2>
          {(!result.desempenho_por_disciplina || Object.entries(result.desempenho_por_disciplina).length === 0) ? (
            <p className="text-sm text-gray-500 italic">Nenhum dado por disciplina disponível.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(result.desempenho_por_disciplina).map(([disc, stats]) => {
                const percent = stats.total > 0 ? Math.round((stats.corretas / stats.total) * 100) : 0;
                return (
                  <div key={disc} className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-sm text-gray-700">{disc}</span>
                      <span className="text-xs font-bold text-gray-500">{stats.corretas} / {stats.total} ({percent}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full rounded-full" 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button 
          onClick={() => router.push('/')}
          className="w-full bg-gray-900 text-white font-bold py-4 rounded-xl active:bg-gray-800 transition"
        >
          Voltar ao Início
        </button>
      </div>
    </div>
  );
}
