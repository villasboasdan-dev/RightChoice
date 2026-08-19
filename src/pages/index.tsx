import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { storage, SessionHistoryEntry, UserPreferences } from '../services/storage';

export default function Dashboard() {
  const router = useRouter();
  const [history, setHistory] = useState<SessionHistoryEntry[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>({ feedback_imediato: false, ocultar_tempo_questao: false });

  useEffect(() => {
    setHistory(storage.getSessionHistory());
    setPrefs(storage.getUserPreferences());
  }, []);

  const startSession = (hours: number) => {
    // Navigate to active session with config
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

  return (
    <div className="min-h-screen bg-gray-50 p-4 font-sans text-gray-900">
      <header className="py-6 mb-4 text-center">
        <h1 className="text-3xl font-extrabold text-blue-700 tracking-tight">Simulado Mobile</h1>
        <p className="text-gray-500 mt-2">Escolha a duração do simulado</p>
      </header>

      <main className="max-w-md mx-auto space-y-6">
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold mb-4">Configurações</h2>
          
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-700 font-medium">Feedback imediato de resposta</span>
            <button 
              onClick={toggleFeedback}
              className={`w-12 h-6 rounded-full transition-colors relative ${prefs.feedback_imediato ? 'bg-blue-600' : 'bg-gray-300'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${prefs.feedback_imediato ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
          
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-700 font-medium">Ocultar tempo por questão</span>
            <button 
              onClick={toggleTimer}
              className={`w-12 h-6 rounded-full transition-colors relative ${prefs.ocultar_tempo_questao ? 'bg-blue-600' : 'bg-gray-300'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${prefs.ocultar_tempo_questao ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        </section>

        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold mb-4">Iniciar Novo Simulado</h2>
          
          <button 
            onClick={() => startSession(4)}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl mb-3 shadow-md active:bg-blue-700 transition"
          >
            4 Horas (100% Edital)
          </button>
          
          <button 
            onClick={() => startSession(2)}
            className="w-full bg-blue-100 text-blue-800 font-bold py-4 rounded-xl mb-3 active:bg-blue-200 transition"
          >
            2 Horas (50% Edital)
          </button>
          
          <button 
            onClick={() => startSession(1)}
            className="w-full bg-blue-50 text-blue-700 font-bold py-4 rounded-xl active:bg-blue-100 transition"
          >
            1 Hora (25% Edital)
          </button>
        </section>

        <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold mb-4">Histórico Recente</h2>
          {history.length === 0 ? (
            <p className="text-gray-500 text-center py-4">Nenhum simulado concluído ainda.</p>
          ) : (
            <div className="space-y-3">
              {history.map(entry => (
                <div key={entry.session_id} className="p-3 border rounded-lg flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{new Date(entry.data_conclusao).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-500">{entry.duracao_planejada_minutos} min</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-blue-600">{entry.pontuacao_total} pts</p>
                    <p className="text-xs text-gray-500">{entry.total_questoes} q</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}