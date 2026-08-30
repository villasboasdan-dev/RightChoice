import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { storage, ActiveSession, SessionHistoryEntry } from '../../services/storage';
import { userData } from '../../services/userData';
import { pontuar, desempenhoPorBloco, desempenhoPorDisciplina } from '../../lib/scoring';

const LETRAS = ['A', 'B', 'C', 'D', 'E'];

function fmt(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export default function CartaoRespostaPage() {
  const router = useRouter();
  const esgotado = router.query.timeout === '1';

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [pintadas, setPintadas] = useState<Record<string, string>>({});
  const [tempoCartao, setTempoCartao] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const s = storage.getActiveSession();
    if (!s || s.questoes_selecionadas.length === 0) {
      router.replace('/');
      return;
    }
    setSession(s);
  }, []);

  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => setTempoCartao(v => v + 1), 1000);
    return () => clearInterval(t);
  }, [session?.id]);

  const questoes = session?.questoes_selecionadas || [];
  const nPintadas = Object.keys(pintadas).length;

  const togglePintar = (questaoId: string, opcaoId: string) => {
    setPintadas(prev => {
      const next = { ...prev };
      if (next[questaoId] === opcaoId) delete next[questaoId];
      else next[questaoId] = opcaoId;
      return next;
    });
  };

  const submeter = async () => {
    if (!session) return;
    setSubmitting(true);

    const pontuacao = pontuar(questoes as any, pintadas);
    const entry: SessionHistoryEntry = {
      session_id: session.id,
      data_conclusao: new Date().toISOString(),
      duracao_planejada_minutos: session.duracao_total_minutos,
      tempo_gasto_segundos: session.tempo_total_decorrido_segundos,
      tempo_cartao_segundos: tempoCartao,
      pontuacao_total: pontuacao,
      total_questoes: questoes.length,
      desempenho_por_disciplina: desempenhoPorDisciplina(questoes as any, pintadas),
      desempenho_por_bloco: desempenhoPorBloco(questoes as any, pintadas),
    };

    const finalizada: ActiveSession = {
      ...session,
      cartao_respostas: pintadas,
      tempo_cartao_segundos: tempoCartao,
    };

    await userData.addSessao(entry);
    storage.saveUltimaSessao(finalizada);
    storage.clearActiveSession();
    router.replace('/simulado/results');
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <p className="text-slate-500 font-semibold">Carregando cartão…</p>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] bg-slate-50 flex flex-col font-sans overflow-hidden">
      {confirmSubmit && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-4" onClick={() => setConfirmSubmit(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-black text-slate-900 mb-1">Submeter o cartão?</h2>
            <p className="text-sm text-slate-500 mb-5">
              {questoes.length - nPintadas} questã{questoes.length - nPintadas === 1 ? 'o' : 'es'} em branco —
              não pintadas contam como zero.
            </p>
            <button onClick={submeter} disabled={submitting}
              className="w-full mb-3 px-5 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold active:scale-95 transition disabled:opacity-60">
              Submeter assim mesmo
            </button>
            <button onClick={() => setConfirmSubmit(false)}
              className="w-full px-5 py-3 rounded-2xl text-slate-500 font-bold hover:bg-slate-50 transition">
              Continuar preenchendo
            </button>
          </div>
        </div>
      )}

      <header className="flex-shrink-0 p-4 bg-white border-b border-slate-100 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black text-slate-900">Cartão-Resposta</h1>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pinte a bolha de cada resposta para ela valer
            </p>
          </div>
          <div className="text-right">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 block leading-none">Tempo de cartão</span>
            <span className="text-lg font-black text-indigo-600 tracking-tight">{fmt(tempoCartao)}</span>
          </div>
        </div>
        {esgotado && (
          <p className="mt-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
            ⏱️ Tempo do simulado esgotado — transfira o que conseguiu para o cartão.
          </p>
        )}
      </header>

      <main className="flex-1 overflow-y-auto p-3 max-w-md mx-auto w-full">
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {questoes.map((q: any, idx: number) => {
            const respondidaNoSimulado = session.respostas_usuario[q.id];
            return (
              <div key={q.id} className="flex items-center gap-2 px-3 py-2">
                <span className="w-7 text-right text-sm font-black text-slate-500 tabular-nums">{idx + 1}</span>
                <div className="flex gap-1.5 flex-1 justify-around">
                  {q.opcoes.slice(0, 5).map((opt: any, i: number) => {
                    const pintada = pintadas[q.id] === opt.id;
                    const dica = !pintada && respondidaNoSimulado === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => togglePintar(q.id, opt.id)}
                        aria-label={`Questão ${idx + 1} alternativa ${LETRAS[i]}`}
                        aria-pressed={pintada}
                        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black transition active:scale-90 ${
                          pintada
                            ? 'bg-slate-800 border-slate-800 text-white'
                            : dica
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-400'
                            : 'bg-white border-slate-300 text-slate-400'
                        }`}
                      >
                        {LETRAS[i]}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400 text-center mt-3 mb-2">
          Contorno azul = alternativa que você marcou no simulado (dica). Só a bolha pintada de escuro conta.
        </p>
      </main>

      <footer className="flex-shrink-0 p-3 bg-white border-t border-slate-100 max-w-md mx-auto w-full">
        <button
          onClick={() => (nPintadas < questoes.length ? setConfirmSubmit(true) : submeter())}
          disabled={submitting}
          className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-base active:scale-95 transition shadow-md shadow-indigo-100 disabled:opacity-60"
        >
          Submeter cartão · {nPintadas}/{questoes.length} pintadas
        </button>
      </footer>
    </div>
  );
}
