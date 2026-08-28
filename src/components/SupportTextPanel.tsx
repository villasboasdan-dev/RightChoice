import React, { useState } from 'react';

interface SupportTextPanelProps {
  titulo?: string | null;
  conteudo: string;
}

// Texto de apoio (comum a várias questões) num painel recolhível — neutro,
// sem competir visualmente com o enunciado (Constituição I).
export const SupportTextPanel: React.FC<SupportTextPanelProps> = ({ titulo, conteudo }) => {
  const [open, setOpen] = useState(true);

  return (
    <div className="mb-4 border border-slate-200 rounded-2xl bg-slate-50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-3 text-left active:scale-[0.99] transition"
      >
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          📄 {titulo || 'Texto de apoio'}
        </span>
        <span className="text-slate-400 text-sm font-bold">{open ? 'ocultar' : 'ver'}</span>
      </button>
      {open && (
        <div className="px-4 pb-4 max-h-64 overflow-y-auto">
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{conteudo}</p>
        </div>
      )}
    </div>
  );
};
