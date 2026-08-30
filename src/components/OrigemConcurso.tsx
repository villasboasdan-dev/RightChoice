import React, { useState } from 'react';

interface OrigemConcursoProps {
  banca?: string | null;
  orgao?: string | null;
  ano?: number | null;
}

// Botão recolhível: de qual concurso a questão foi originalmente tirada.
export const OrigemConcurso: React.FC<OrigemConcursoProps> = ({ banca, orgao, ano }) => {
  const [open, setOpen] = useState(false);
  if (!banca && !orgao && !ano) return null;

  const partes = [orgao, banca, ano ? String(ano) : null].filter(Boolean);

  return (
    <div className="my-3">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="text-xs font-extrabold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition"
      >
        ℹ️ Origem da questão {open ? '▲' : '▼'}
      </button>
      {open && (
        <p className="mt-1.5 text-sm font-bold text-slate-600 bg-slate-100 rounded-xl px-3 py-2">
          {partes.join(' · ')}
        </p>
      )}
    </div>
  );
};
