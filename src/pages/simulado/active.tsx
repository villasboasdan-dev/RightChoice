import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { storage, ActiveSession, UserPreferences, DEFAULT_PREFERENCES } from '../../services/storage';
import { Timer } from '../../components/Timer';
import { OptionButton } from '../../components/OptionButton';
import { SupportTextPanel } from '../../components/SupportTextPanel';
import { AnotacaoField } from '../../components/AnotacaoField';
import { ResumoAssunto } from '../../components/ResumoAssunto';
import { OrigemConcurso } from '../../components/OrigemConcurso';
import { FolhaRosto } from '../../components/FolhaRosto';
import { ExitDialog } from '../../components/ExitDialog';
import { WarningToast } from '../../components/WarningToast';
import { getAllQuestions } from '../../services/db';
import { generateBalancedSession, bucketOf, bucketLabel, Bucket } from '../../lib/balancer';
import { temGabarito as sessaoTemGabaritoFn } from '../../lib/scoring';
import { alertaNoTick, playMeiaHora, playDezMinutos, unlockAudio } from '../../services/alerts';

const VALID_HOURS = [1, 2, 4];

export default function ActiveSessionPage() {
  const router = useRouter();
  const revisao = router.query.revisao === '1';

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [showToast, setShowToast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLocking, setIsLocking] = useState(false);
  const [showExit, setShowExit] = useState(false);
  const [showResumo, setShowResumo] = useState(false);
  const [showAnotacao, setShowAnotacao] = useState(false);
  const [tentativa, setTentativa] = useState<Record<string, string>>({});
  const [travadas, setTravadas] = useState<Set<string>>(new Set());
  const [folhaRosto, setFolhaRosto] = useState<Bucket | null>(null);

  const lockTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blocosVistos = useRef<Set<Bucket>>(new Set());
  const alertsFired = useRef<Set<number>>(new Set());
  const prefsRef = useRef<UserPreferences>(DEFAULT_PREFERENCES);
  useEffect(() => { prefsRef.current = prefs; }, [prefs]);

  useEffect(() => () => {
    if (lockTimeout.current) clearTimeout(lockTimeout.current);
  }, []);

  // 1. Carga inicial.
  useEffect(() => {
    if (!router.isReady) return;
    setPrefs(storage.getUserPreferences());

    if (revisao) {
      const ultima = storage.getUltimaSessao();
      if (ultima && ultima.questoes_selecionadas.length > 0) {
        setSession(ultima);
        setCurrentIdx(0);
      } else {
        setError('Nenhuma sessão para revisar. Conclua um simulado primeiro.');
      }
      setLoading(false);
      return;
    }

    const existing = storage.getActiveSession();
    if (existing && existing.questoes_selecionadas.length > 0) {
      hydrate(existing);
    } else {
      initializeNewSession();
    }
  }, [router.isReady]);

  const hydrate = (s: ActiveSession) => {
    setSession(s);
    setTentativa({ ...s.respostas_usuario });
    const answers = s.respostas_usuario;
    const firstUnanswered = s.questoes_selecionadas.findIndex(q => !answers[q.id]);
    const idx = firstUnanswered >= 0 ? firstUnanswered : 0;
    setCurrentIdx(idx);
    blocosVistos.current = new Set(
      s.questoes_selecionadas.slice(0, idx).map((q: any) => bucketOf(q.disciplina))
    );
    setLoading(false);
  };

  // Painéis auxiliares + folha de rosto ao trocar de questão.
  useEffect(() => {
    if (!session || revisao) return;
    setShowResumo(false);
    setShowAnotacao(prefs.ver_anotacoes);

    const q = session.questoes_selecionadas[currentIdx];
    if (!q) return;
    const bucket = bucketOf(q.disciplina);
    if (!blocosVistos.current.has(bucket)) setFolhaRosto(bucket);
  }, [currentIdx, session?.id, revisao, prefs.ver_anotacoes]);

  // 2. Cronômetro (não roda na revisão; roda mesmo com a folha de rosto aberta).
  useEffect(() => {
    if (!session || loading || error || revisao) return;

    const interval = setInterval(() => {
      setSession(prev => {
        if (!prev) return null;
        const remaining = prev.tempo_restante_segundos - 1;
        const elapsed = prev.tempo_total_decorrido_segundos + 1;

        if (remaining <= 0) {
          clearInterval(interval);
          const done = { ...prev, tempo_restante_segundos: 0, tempo_total_decorrido_segundos: elapsed };
          storage.saveActiveSession(done);
          setTimeout(() => router.replace('/simulado/cartao?timeout=1'), 0);
          return done;
        }

        const currentQuestion = prev.questoes_selecionadas[currentIdx];
        const updatedQuestionTime = { ...prev.cronometro_questoes };
        if (currentQuestion) {
          updatedQuestionTime[currentQuestion.id] = (updatedQuestionTime[currentQuestion.id] || 0) + 1;
        }

        // Alertas sonoros (mesmo com o tempo por questão oculto).
        const fire = alertaNoTick(
          { tempoDecorridoSeg: elapsed, tempoRestanteSeg: remaining },
          alertsFired.current
        );
        if (fire && prefsRef.current.alertas_sonoros) {
          alertsFired.current.add(fire.marco);
          if (fire.tipo === 'meia-hora') playMeiaHora();
          else playDezMinutos();
        }

        const updated = {
          ...prev,
          tempo_restante_segundos: remaining,
          tempo_total_decorrido_segundos: elapsed,
          cronometro_questoes: updatedQuestionTime,
        };
        storage.saveActiveSession(updated);
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.id, currentIdx, loading, error, revisao]);

  const initializeNewSession = async () => {
    try {
      setLoading(true);
      setError(null);
      const parsed = parseInt(router.query.hours as string, 10);
      const hours = VALID_HOURS.includes(parsed) ? parsed : 4;

      const pool = await getAllQuestions();
      if (!pool || pool.length === 0) {
        throw new Error('Nenhuma questão encontrada no banco. Rode o seed das questões primeiro.');
      }

      const { questions, hasFallback } = generateBalancedSession(pool, hours);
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
        timestamp_inicio: new Date().toISOString(),
      };

      storage.saveActiveSession(newSession);
      setSession(newSession);
      setTentativa({});
      setCurrentIdx(0);
      blocosVistos.current = new Set();
      if (hasFallback) setShowToast(true);
      setLoading(false);
    } catch (err: any) {
      console.error('Error generating active session:', err);
      setError(err.message || 'Erro inesperado ao gerar a sessão de simulado.');
      setLoading(false);
    }
  };

  // Seleção provisória (debounce ~300ms contra duplo-toque).
  const escolher = (questaoId: string, opcaoId: string) => {
    if (isLocking || revisao || travadas.has(questaoId)) return;
    unlockAudio();
    setIsLocking(true);
    if (lockTimeout.current) clearTimeout(lockTimeout.current);
    lockTimeout.current = setTimeout(() => setIsLocking(false), 300);
    setTentativa(prev => ({ ...prev, [questaoId]: opcaoId }));
  };

  const confirmar = () => {
    if (!session) return;
    const q = session.questoes_selecionadas[currentIdx];
    const oid = tentativa[q.id];
    if (!oid || travadas.has(q.id)) return;

    setSession(prev => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        respostas_usuario: { ...prev.respostas_usuario, [q.id]: oid },
      };
      storage.saveActiveSession(updated);
      return updated;
    });

    if (prefs.feedback_imediato && sessaoTemGabaritoFn([q])) {
      setTravadas(prev => new Set(prev).add(q.id));
    }
  };

  const irPara = (idx: number) => {
    setCurrentIdx(Math.min(Math.max(0, idx), (session?.questoes_selecionadas.length || 1) - 1));
  };

  const avancar = () => {
    if (!session) return;
    const isLast = currentIdx >= session.questoes_selecionadas.length - 1;
    if (!isLast) irPara(currentIdx + 1);
    else if (revisao) router.push('/simulado/results');
    else router.push('/simulado/cartao');
  };

  const dismissFolha = () => {
    if (folhaRosto) blocosVistos.current.add(folhaRosto);
    setFolhaRosto(null);
    unlockAudio();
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
  const isLast = currentIdx >= totalQuestions - 1;
  const bloco = bucketLabel(bucketOf(currentQuestion.disciplina));

  const respostasVisiveis: Record<string, string> = revisao
    ? (session.cartao_respostas || session.respostas_usuario)
    : session.respostas_usuario;

  const temGabaritoQ = sessaoTemGabaritoFn([currentQuestion]);
  const answeredCount = session.questoes_selecionadas.filter(q => session.respostas_usuario[q.id]).length;
  const progressPercent = ((revisao ? currentIdx + 1 : answeredCount) / totalQuestions) * 100;

  const qTravada = travadas.has(currentQuestion.id);
  const podeConfirmar = !revisao && !qTravada && !!tentativa[currentQuestion.id]
    && tentativa[currentQuestion.id] !== session.respostas_usuario[currentQuestion.id];
  const jaConfirmadaIgual = !revisao && !!session.respostas_usuario[currentQuestion.id]
    && session.respostas_usuario[currentQuestion.id] === tentativa[currentQuestion.id];

  const handleExitClick = () => {
    if (revisao) router.push('/');
    else setShowExit(true);
  };

  return (
    <div className="h-[100dvh] bg-slate-50 flex flex-col font-sans overflow-hidden">
      {showToast && <WarningToast message="Atenção: Algumas faixas tiveram a quantidade adaptada por falta de questões no banco." />}
      {showExit && (
        <ExitDialog
          onClose={() => setShowExit(false)}
          onContinueLater={() => router.push('/')}
          onDiscard={() => { storage.clearActiveSession(); router.push('/'); }}
        />
      )}
      {folhaRosto && <FolhaRosto titulo={bucketLabel(folhaRosto)} onContinue={dismissFolha} />}

      {/* CABEÇALHO FIXO */}
      <header className="flex-shrink-0 p-4 bg-white shadow-sm border-b border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <button
            type="button"
            onClick={handleExitClick}
            aria-label={revisao ? 'Sair da revisão' : 'Sair do simulado'}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-lg font-bold active:scale-95 transition"
          >
            ✕
          </button>
          <span className="text-sm font-black uppercase tracking-wider text-indigo-600">{bloco}</span>
          <div className="w-9 h-9" aria-hidden="true" />
        </div>

        {!revisao && (
          <Timer
            totalSecondsRemaining={session.tempo_restante_segundos}
            totalElapsedSeconds={session.tempo_total_decorrido_segundos}
            questionTimeSeconds={session.cronometro_questoes[currentQuestion?.id] || 0}
            hideQuestionTime={prefs.ocultar_tempo_questao}
          />
        )}

        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-2 border border-slate-200/40">
          <div
            className="bg-indigo-600 h-full rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="text-center">
          <span className="text-slate-500 font-extrabold text-xs tracking-wider uppercase">
            Questão {currentIdx + 1} de {totalQuestions} · {currentQuestion?.disciplina}
          </span>
        </div>
      </header>

      {/* CORPO ROLÁVEL */}
      <main className="flex-1 overflow-y-auto p-4 max-w-md mx-auto w-full">
        {currentQuestion?.textos_de_apoio?.conteudo && (
          <SupportTextPanel
            titulo={currentQuestion.textos_de_apoio.titulo}
            conteudo={currentQuestion.textos_de_apoio.conteudo}
          />
        )}

        <p className="text-lg sm:text-xl font-bold text-slate-800 leading-relaxed mb-2 whitespace-pre-wrap">
          {currentQuestion?.enunciado}
        </p>

        <OrigemConcurso
          banca={currentQuestion?.concursos?.banca}
          orgao={currentQuestion?.concursos?.orgao}
          ano={currentQuestion?.concursos?.ano}
        />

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

        {currentQuestion?.opcoes.map((opt: any, i: number) => {
          const confirmada = respostasVisiveis[currentQuestion.id] === opt.id;
          return (
            <OptionButton
              key={opt.id}
              texto={opt.texto}
              index={i}
              isSelected={confirmada}
              tentative={!revisao && !confirmada && tentativa[currentQuestion.id] === opt.id}
              isCorrect={opt.is_correta}
              showImmediateFeedback={!revisao && prefs.feedback_imediato && temGabaritoQ}
              revealCorrect={revisao && sessaoTemGabaritoFn([currentQuestion])}
              locked={isLocking || revisao || qTravada}
              onClick={() => escolher(currentQuestion.id, opt.id)}
            />
          );
        })}

        {(revisao || prefs.feedback_imediato || prefs.ver_anotacoes) && (
          <div className="flex gap-2 mt-4">
            {(revisao || prefs.feedback_imediato) && (
              <button
                type="button"
                onClick={() => setShowResumo(v => !v)}
                aria-pressed={showResumo}
                className={`flex-1 px-4 py-2.5 rounded-2xl text-sm font-extrabold border transition active:scale-95 ${
                  showResumo ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-indigo-600 border-indigo-200'
                }`}
              >
                💡 Resumo do Assunto
              </button>
            )}
            {(revisao || prefs.ver_anotacoes) && (
              <button
                type="button"
                onClick={() => setShowAnotacao(v => !v)}
                aria-pressed={showAnotacao}
                className={`flex-1 px-4 py-2.5 rounded-2xl text-sm font-extrabold border transition active:scale-95 ${
                  showAnotacao ? 'bg-slate-700 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                ✏️ Anotações
              </button>
            )}
          </div>
        )}

        {(revisao || prefs.feedback_imediato) && showResumo && <ResumoAssunto resumo={currentQuestion?.resumo_assunto} />}
        {(revisao || prefs.ver_anotacoes) && showAnotacao && currentQuestion && (
          <AnotacaoField questaoId={currentQuestion.id} />
        )}
      </main>

      {/* RODAPÉ FIXO: < · Confirma · > */}
      <footer className="flex-shrink-0 p-3 bg-white border-t border-slate-100 flex items-center gap-2 max-w-md mx-auto w-full">
        <button
          onClick={() => irPara(currentIdx - 1)}
          disabled={currentIdx === 0}
          aria-label="Questão anterior"
          className="w-14 h-14 flex items-center justify-center bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 rounded-2xl font-black text-xl transition disabled:opacity-40"
        >
          &lt;
        </button>

        {revisao ? (
          <div className="flex-1 text-center text-xs font-bold uppercase tracking-widest text-slate-400">Modo revisão</div>
        ) : (
          <button
            onClick={confirmar}
            disabled={!podeConfirmar}
            className={`flex-1 h-14 rounded-2xl font-black text-base transition active:scale-95 ${
              podeConfirmar
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-100'
                : jaConfirmadaIgual
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            {jaConfirmadaIgual ? (qTravada ? 'Confirmada 🔒' : 'Confirmada ✓') : 'Confirma'}
          </button>
        )}

        <button
          onClick={avancar}
          aria-label={isLast ? (revisao ? 'Ver resultados' : 'Ir para o cartão') : 'Próxima questão'}
          className="w-14 h-14 flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-2xl font-black text-xl transition shadow-md shadow-indigo-100"
        >
          {isLast ? '✓' : '>'}
        </button>
      </footer>
    </div>
  );
}
