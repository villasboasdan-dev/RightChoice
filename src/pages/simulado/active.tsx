import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { storage, ActiveSession, UserPreferences } from '../../services/storage';
import { Timer } from '../../components/Timer';
import { OptionButton } from '../../components/OptionButton';
import { WarningToast } from '../../components/WarningToast';
import { getAllQuestions } from '../../services/db';
import { generateSession, scaleDistribution, DistributionConfig } from '../../lib/balancer';

export default function ActiveSessionPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [prefs, setPrefs] = useState<UserPreferences>({ feedback_imediato: false, ocultar_tempo_questao: false });
  const [showToast, setShowToast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 1. Initial Load: load preferences and resume session or fetch questions to start a new one
  useEffect(() => {
    if (!router.isReady) return;

    setPrefs(storage.getUserPreferences());
    const existing = storage.getActiveSession();

    if (existing && existing.questoes_selecionadas.length > 0) {
      setSession(existing);
      const answers = existing.respostas_usuario;
      const firstUnanswered = existing.questoes_selecionadas.findIndex(q => !answers[q.id]);
      setCurrentIdx(firstUnanswered >= 0 ? firstUnanswered : 0);
      setLoading(false);
    } else {
      initializeNewSession();
    }
  }, [router.isReady]);

  // 2. Real-time timer ticker
  useEffect(() => {
    if (!session || loading || error) return;

    const interval = setInterval(() => {
      setSession(prev => {
        if (!prev) return null;

        const remaining = prev.tempo_restante_segundos - 1;
        const elapsed = prev.tempo_total_decorrido_segundos + 1;

        if (remaining <= 0) {
          clearInterval(interval);
          // Trigger timeout auto-submit
          setTimeout(() => handleTimeout(prev), 0);
          return prev;
        }

        const currentQuestion = prev.questoes_selecionadas[currentIdx];
        const updatedQuestionTime = { ...prev.cronometro_questoes };
        if (currentQuestion) {
          updatedQuestionTime[currentQuestion.id] = (updatedQuestionTime[currentQuestion.id] || 0) + 1;
        }

        const updated = {
          ...prev,
          tempo_restante_segundos: remaining,
          tempo_total_decorrido_segundos: elapsed,
          cronometro_questoes: updatedQuestionTime
        };

        storage.saveActiveSession(updated);
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.id, currentIdx, loading, error]);

  const initializeNewSession = async () => {
    try {
      setLoading(true);
      setError(null);
      const hours = parseInt(router.query.hours as string) || 4;
      const scaleFactor = hours / 4;

      // Fetch questions from Supabase
      const pool = await getAllQuestions();

      if (!pool || pool.length === 0) {
        throw new Error('Nenhuma questão encontrada no banco de dados do Supabase. Certifique-se de realizar o seed das questões primeiro.');
      }

      // Calculate available distribution
      const originalConfig: DistributionConfig = {};
      pool.forEach(q => {
        originalConfig[q.disciplina] = (originalConfig[q.disciplina] || 0) + 1;
      });

      // Scale targets and balance session
      const scaledConfig = scaleDistribution(originalConfig, scaleFactor);
      const targetTotal = Math.round(pool.length * scaleFactor);

      const { questions, hasFallback } = generateSession(pool, scaledConfig, targetTotal);

      if (questions.length === 0) {
        throw new Error('Não foi possível gerar um simulado com as questões disponíveis.');
      }

      const newSession: ActiveSession = {
        id: crypto.randomUUID(),
        duracao_total_minutos: hours * 60,
        tempo_restante_segundos: hours * 3600,
        tempo_total_decorrido_segundos: 0,
        questoes_selecionadas: questions,
        respostas_usuario: {},
        cronometro_questoes: {},
        timestamp_inicio: new Date().toISOString()
      };

      storage.saveActiveSession(newSession);
      setSession(newSession);
      if (hasFallback) {
        setShowToast(true);
      }
      setLoading(false);
    } catch (err: any) {
      console.error('Error generating active session:', err);
      setError(err.message || 'Erro inesperado ao gerar a sessão de simulado.');
      setLoading(false);
    }
  };

  const handleTimeout = (latestSession?: ActiveSession) => {
    const s = latestSession || session;
    if (s) {
      let correct = 0;
      const total = s.questoes_selecionadas.length;
      const performance: Record<string, { corretas: number; total: number }> = {};

      s.questoes_selecionadas.forEach(q => {
        const disc = q.disciplina || 'Outros';
        if (!performance[disc]) {
          performance[disc] = { corretas: 0, total: 0 };
        }
        performance[disc].total += 1;

        const userAnswerId = s.respostas_usuario[q.id];
        const correctOption = q.opcoes.find((o: any) => o.is_correta);

        if (userAnswerId && correctOption && userAnswerId === correctOption.id) {
          correct += 1;
          performance[disc].corretas += 1;
        }
      });

      storage.addSessionHistory({
        session_id: s.id,
        data_conclusao: new Date().toISOString(),
        duracao_planejada_minutos: s.duracao_total_minutos,
        tempo_gasto_segundos: s.tempo_total_decorrido_segundos,
        pontuacao_total: correct,
        total_questoes: total,
        desempenho_por_disciplina: performance
      });
      storage.clearActiveSession();
    }
    router.replace('/simulado/results');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-600 font-medium">Buscando questões no banco de dados...</p>
        <p className="text-xs text-gray-400 mt-2">Isso pode levar alguns segundos dependendo da rede.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 font-sans text-center">
        <div className="bg-red-50 text-red-700 p-4 rounded-2xl border border-red-100 max-w-md shadow-sm mb-6">
          <h2 className="font-bold text-lg mb-2">Erro de Carregamento</h2>
          <p className="text-sm leading-relaxed">{error}</p>
        </div>
        <button 
          onClick={() => router.push('/')}
          className="bg-gray-900 text-white font-bold px-8 py-3 rounded-xl hover:bg-gray-800 transition"
        >
          Voltar ao Início
        </button>
      </div>
    );
  }

  if (!session || session.questoes_selecionadas.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <p className="text-gray-500">Nenhum simulado ativo encontrado.</p>
      </div>
    );
  }

  const currentQuestion = session.questoes_selecionadas[currentIdx];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {showToast && <WarningToast message="Atenção: Algumas disciplinas tiveram quantidade adaptada devido ao banco de questões." />}
      <div className="p-4 bg-white shadow-sm flex-shrink-0 border-b border-gray-100">
        <Timer 
          totalSecondsRemaining={session.tempo_restante_segundos} 
          questionTimeSeconds={session.cronometro_questoes[currentQuestion?.id] || 0}
          onTimeout={() => handleTimeout()}
          hideQuestionTime={prefs.ocultar_tempo_questao}
        />
        <div className="flex justify-between items-center text-sm font-semibold text-blue-600 mb-2 mt-2">
          <span>Questão {currentIdx + 1} de {session.questoes_selecionadas.length}</span>
          <span className="bg-blue-50 px-2.5 py-1 rounded-md text-xs font-bold uppercase">{currentQuestion?.disciplina}</span>
        </div>
        <p className="text-lg font-medium text-gray-900 leading-relaxed mt-3 whitespace-pre-wrap">
          {currentQuestion?.enunciado}
        </p>
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3 max-w-md mx-auto w-full">
        {currentQuestion?.opcoes.map((opt: any) => (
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

      <div className="p-4 bg-white border-t border-gray-100 flex justify-between flex-shrink-0">
        <button 
          onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
          className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold transition disabled:opacity-50"
          disabled={currentIdx === 0}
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
          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition shadow-md shadow-blue-100"
        >
          {currentIdx < session.questoes_selecionadas.length - 1 ? 'Próxima' : 'Finalizar'}
        </button>
      </div>
    </div>
  );
}
