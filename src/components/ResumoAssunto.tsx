import React from 'react';

interface ResumoAssuntoProps {
  resumo?: string | null;
}

export const ResumoAssunto: React.FC<ResumoAssuntoProps> = ({ resumo }) => (
  <div className="mt-3 border border-indigo-100 rounded-2xl bg-indigo-50/60 p-3.5">
    <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-500 block mb-1.5">
      💡 Resumo do Assunto
    </span>
    {resumo ? (
      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{resumo}</p>
    ) : (
      <p className="text-sm text-slate-400 italic">
        Resumo do assunto em breve — será gerado com auxílio de IA.
      </p>
    )}
  </div>
);
