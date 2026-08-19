import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { storage, ActiveSession, UserPreferences } from '../../services/storage';
import { Timer } from '../../components/Timer';
import { OptionButton } from '../../components/OptionButton';
import { WarningToast } from '../../components/WarningToast';

export default function ActiveSessionPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [prefs, setPrefs] = useState<UserPreferences>({ feedback_imediato: false, ocultar_tempo_questao: false });
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    setPrefs(storage.getUserPreferences());
    const existing = storage.getActiveSession();
    if (existing) {
      setSession(existing);
      // find first unanswered question, or start at 0
      const answers = existing.respostas_usuario;
      const firstUnanswered = existing.questoes_selecionadas.findIndex(q => !answers[q.id]);
      setCurrentIdx(firstUnanswered >= 0 ? firstUnanswered : 0);
    } else {
      // Mock generation for MVP without running full DB hook inside page
      const hours = parseInt(router.query.hours as string) || 4;
      const scaleFactor = hours / 4;
      
      const newSession: ActiveSession = {
        id: crypto.randomUUID(),
        duracao_total_minutos: hours * 60,
        tempo_restante_segundos: hours * 3600,
        tempo_total_decorrido_segundos: 0,
        questoes_selecionadas: [], // Would use scaleDistribution here when integrated with real DB
        respostas_usuario: {},
        cronometro_questoes: {},
        timestamp_inicio: new Date().toISOString()
      };
      storage.saveActiveSession(newSession);
      setSession(newSession);
      setShowToast(true); // Mock fallback for testing WarningToast
    }
  }, []);

  const handleTimeout = () => {
    // Auto-submit logic
    if (session) {
      storage.addSessionHistory({
        session_id: session.id,
        data_conclusao: new Date().toISOString(),
        duracao_planejada_minutos: session.duracao_total_minutos,
        tempo_gasto_segundos: session.tempo_total_decorrido_segundos,
        pontuacao_total: Object.keys(session.respostas_usuario).length, // mock score
        total_questoes: session.questoes_selecionadas.length,
        desempenho_por_disciplina: {}
      });
      storage.clearActiveSession();
    }
    router.replace('/simulado/results');
  };

  if (!session) return <div className="p-8 text-center">Carregando sessão...</div>;

  const currentQuestion = session.questoes_selecionadas[currentIdx] || { enunciado: 'Questão simulada. Banco de dados vazio ou não conectado.', opcoes: [] };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {showToast && <WarningToast message="Atenção: Algumas disciplinas tiveram quantidade adaptada devido ao banco de questões." />}
      <div className="p-4 bg-white shadow-sm flex-shrink-0">
        <Timer 
          totalSecondsRemaining={session.tempo_restante_segundos} 
          questionTimeSeconds={session.cronometro_questoes[currentQuestion.id] || 0}
          onTimeout={handleTimeout}
          hideQuestionTime={prefs.ocultar_tempo_questao}
        />
        <div className="flex justify-between items-center text-sm font-medium text-gray-500 mb-2">
          <span>Questão {currentIdx + 1} de {Math.max(session.questoes_selecionadas.length, 1)}</span>
        </div>
        <p className="text-lg font-medium text-gray-900 leading-relaxed">
          {currentQuestion.enunciado}
        </p>
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        {currentQuestion.opcoes.map((opt: any) => (
          <OptionButton 
            key={opt.id}
            texto={opt.texto}
            isSelected={session.respostas_usuario[currentQuestion.id] === opt.id}
            isCorrect={opt.is_correta}
            showImmediateFeedback={prefs.feedback_imediato}
            onClick={() => {
              const updated = { ...session };
              updated.respostas_usuario[currentQuestion.id] = opt.id;
              setSession(updated);
              storage.saveActiveSession(updated);
            }}
          />
        ))}
      </div>

      <div className="p-4 bg-white border-t flex justify-between">
        <button 
          onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
          className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold active:bg-gray-300"
        >
          Anterior
        </button>
        <button 
          onClick={() => {
            if (currentIdx < session.questoes_selecionadas.length - 1) {
              setCurrentIdx(currentIdx + 1);
            } else {
              handleTimeout();
            }
          }}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold active:bg-blue-700"
        >
          {currentIdx < session.questoes_selecionadas.length - 1 ? 'Próxima' : 'Finalizar'}
        </button>
      </div>
    </div>
  );
}