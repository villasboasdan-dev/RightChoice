import React, { useEffect, useState } from 'react';
import { storage, ANOTACAO_MAX } from '../services/storage';

interface AnotacaoFieldProps {
  questaoId: string;
}

// Anotação pessoal por questão (máx. 100 chars), salva localmente e reaproveitada
// em sessões futuras / na revisão.
export const AnotacaoField: React.FC<AnotacaoFieldProps> = ({ questaoId }) => {
  const [texto, setTexto] = useState('');

  useEffect(() => {
    setTexto(storage.getAnotacao(questaoId));
  }, [questaoId]);

  const onChange = (valor: string) => {
    const limitado = valor.slice(0, ANOTACAO_MAX);
    setTexto(limitado);
    storage.saveAnotacao(questaoId, limitado);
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
