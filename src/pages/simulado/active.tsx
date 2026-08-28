import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { storage, ActiveSession, UserPreferences } from '../../services/storage';
import { Timer } from '../../components/Timer';
import { OptionButton } from '../../components/OptionButton';
import { SupportTextPanel } from '../../components/SupportTextPanel';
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
  const [isLocking, setIsLocking] = useState(false);
  const lockTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (lockTimeout.current) clearTimeout(lockTimeout.current);
  }, []);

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

  // Seleção de alternativa com trava tátil transitória (debounce ~400ms) contra duplo-clique.
  const selectOption = (questaoId: string, opcaoId: string) => {
    if (isLocking) return;
    setIsLocking(true);
    if (lockTimeout.current) clearTimeout(lockTimeout.current);
    lockTimeout.current = setTimeout(() => setIsLocking(false), 400);

    setSession(prev => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        respostas_usuario: { ...prev.respostas_usuario, [questaoId]: opcaoId },
      };
      storage.saveActiveSession(updated);
      return updated;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-14 h-14 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-6"></div>
        <p className="text-slate-700 font-bold text-lg">Preparando seu Simulado...</p>
        <p className="text-sm text-slate-400 mt-2">Buscando questões do concurso no banco de dados.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-sans text-center">
        <div className="bg-red-50 text-red-700 p-6 rounded-3xl border border-red-100 max-w-md shadow-lg shadow-red-100/50 mb-6">
          <h2 className="font-bold text-xl mb-3">Ops! Ocorreu um Erro</h2>
          <p className="text-sm leading-relaxed">{error}</p>
        </div>
        <button 
          onClick={() => router.push('/')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-8 py-4 rounded-2xl active:scale-95 transition shadow-md shadow-indigo-100"
        >
          Voltar ao Início
        </button>
      </div>
    );
  }

  if (!session || session.questoes_selecionadas.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <p className="text-slate-500 font-semibold">Nenhum simulado ativo encontrado.</p>
      </div>
    );
  }

  const totalQuestions = session.questoes_selecionadas.length;
  const currentQuestion = session.questoes_selecionadas[currentIdx];
  const answeredCount = session.questoes_selecionadas.filter(
    q => session.respostas_usuario[q.id]
  ).length;
  const correctCount = session.questoes_selecionadas.filter(q => {
    const ans = session.respostas_usuario[q.id];
    const correct = q.opcoes?.find((o: any) => o.is_correta);
    return ans && correct && ans === correct.id;
  }).length;
  const progressPercent = (answeredCount / totalQuestions) * 100;
  const scoreLabel = prefs.feedback_imediato
    ? `${correctCount} pts`
    : `${answeredCount}/${totalQuestions}`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {showToast && <WarningToast message="Atenção: Algumas disciplinas tiveram quantidade adaptada devido ao banco de questões." />}

      <div className="p-4 bg-white shadow-sm flex-shrink-0 border-b border-slate-100">
        {/* Header: saída · Score · (cronômetro abaixo) */}
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => router.push('/')}
            aria-label="Sair do simulado"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-lg font-bold active:scale-95 transition"
          >
            ✕
          </button>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 leading-none">Score</span>
            <span className="text-base font-black text-indigo-600 tracking-tight mt-0.5">{scoreLabel}</span>
          </div>
          <div className="w-9 h-9" aria-hidden="true" />
        </div>

        <Timer
          totalSecondsRemaining={session.tempo_restante_segundos}
          totalElapsedSeconds={session.tempo_total_decorrido_segundos}
          questionTimeSeconds={session.cronometro_questoes[currentQuestion?.id] || 0}
          hideQuestionTime={prefs.ocultar_tempo_questao}
        />

        {/* Visual Progress Bar */}
        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-4 border border-slate-200/40">
          <div 
            className="bg-indigo-600 h-full rounded-full transition-all duration-300 ease-out" 
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-sm font-semibold mb-1 mt-2">
          <span className="text-slate-500 font-extrabold text-xs tracking-wider uppercase">Questão {currentIdx + 1} de {totalQuestions}</span>
          <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase">{currentQuestion?.disciplina}</span>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto max-w-md mx-auto w-full">
        {currentQuestion?.textos_de_apoio?.conteudo && (
          <SupportTextPanel
            titulo={currentQuestion.textos_de_apoio.titulo}
            conteudo={currentQuestion.textos_de_apoio.conteudo}
          />
        )}

        <p className="text-lg sm:text-xl font-bold text-slate-800 leading-relaxed mb-2 whitespace-pre-wrap">
          {currentQuestion?.enunciado}
        </p>

        {currentQuestion?.possui_imagem && currentQuestion?.imagem_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentQuestion.imagem_url}
            alt={currentQuestion.descricao_imagem || 'Figura da questão'}
            className="max-w-full rounded-xl border border-slate-200 my-3"
          />
        )}
        {currentQuestion?.possui_imagem && !currentQuestion?.imagem_url && currentQuestion?.descricao_imagem && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3 my-3">
            🖼️ Esta questão possui uma figura: {currentQuestion.descricao_imagem}
          </p>
        )}

        {currentQuestion?.opcoes.map((opt: any, i: number) => (
          <OptionButton
            key={opt.id}
            texto={opt.texto}
            index={i}
            isSelected={session.respostas_usuario[currentQuestion.id] === opt.id}
            isCorrect={opt.is_correta}
            showImmediateFeedback={prefs.feedback_imediato}
            locked={isLocking}
            onClick={() => selectOption(currentQuestion.id, opt.id)}
          />
        ))}
      </div>

      <div className="p-4 bg-white border-t border-slate-100 flex justify-between flex-shrink-0 max-w-md mx-auto w-full rounded-t-3xl shadow-lg">
        <button 
          onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
          className="px-6 py-4 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 rounded-2xl font-extrabold transition duration-150 disabled:opacity-50"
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
          className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-2xl font-extrabold transition duration-150 shadow-md shadow-indigo-100"
        >
          {currentIdx < session.questoes_selecionadas.length - 1 ? 'Próxima' : 'Finalizar'}
        </button>
      </div>
    </div>
  );
}
