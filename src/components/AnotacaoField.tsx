import React, { useEffect, useRef, useState } from 'react';
import { ANOTACAO_MAX } from '../services/storage';
import { userData } from '../services/userData';

interface AnotacaoFieldProps {
  questaoId: string;
}

// Anotação pessoal por questão (máx. 100 chars). Logado -> Supabase; anônimo ->
// localStorage. Save com debounce para não bater no banco a cada tecla.
export const AnotacaoField: React.FC<AnotacaoFieldProps> = ({ questaoId }) => {
  const [texto, setTexto] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let ativo = true;
    userData.getAnotacao(questaoId).then(t => { if (ativo) setTexto(t); });
    return () => {
      ativo = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [questaoId]);

  const onChange = (valor: string) => {
    const limitado = valor.slice(0, ANOTACAO_MAX);
    setTexto(limitado);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      userData.saveAnotacao(questaoId, limitado).catch(() => {});
    }, 500);
  };

  return (
    <div className="mt-3 border border-slate-200 rounded-2xl bg-white p-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">✏️ Anotações</span>
        <span className="text-[11px] font-bold text-slate-400">{texto.length}/{ANOTACAO_MAX}</span>
      </div>
      <textarea
        value={texto}
        maxLength={ANOTACAO_MAX}
        onChange={e => onChange(e.target.value)}
        rows={2}
        placeholder="Anote algo para consultar depois…"
        className="w-full text-sm text-slate-700 bg-slate-50 rounded-xl p-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-200 border border-slate-100"
      />
    </div>
  );
};
