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
        <p className="text-gray-500 mb-8">Tempo planejado: {result.duracao_planejada_minutos} minutos</p>
        
        <div className="bg-blue-50 text-blue-800 rounded-xl p-6 mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide">Sua Pontuação</p>
          <p className="text-5xl font-black mt-2">{result.pontuacao_total} <span className="text-2xl text-blue-400">/ {result.total_questoes}</span></p>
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