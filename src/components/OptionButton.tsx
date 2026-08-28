import React from 'react';

interface OptionButtonProps {
  texto: string;
  isSelected: boolean;
  isCorrect?: boolean | null; // null if not revealed yet
  onClick: () => void;
  showImmediateFeedback?: boolean;
  /** Trava tátil transitória: desabilita hover/afundamento e ignora cliques (debounce). */
  locked?: boolean;
  /** Posição 0-based; vira o badge A–E padronizado. */
  index?: number;
}

export const OptionButton: React.FC<OptionButtonProps> = ({
  texto,
  isSelected,
  isCorrect,
  onClick,
  showImmediateFeedback = false,
  locked = false,
  index,
}) => {
  const letra = typeof index === 'number' ? String.fromCharCode(65 + index) : null;
  // Tons neutros por padrão; cores absolutas só após a interação (Constituição I / IV).
  let bgColor = 'bg-white text-slate-800';
  let borderColor = 'border-slate-200 border-b-slate-300';

  if (showImmediateFeedback && isSelected) {
    if (isCorrect) {
      bgColor = 'bg-emerald-500 text-white font-bold';
      borderColor = 'border-emerald-600 border-b-emerald-700';
    } else {
      bgColor = 'bg-rose-500 text-white font-bold';
      borderColor = 'border-rose-600 border-b-rose-700';
    }
  } else if (isSelected) {
    bgColor = 'bg-indigo-600 text-white font-bold';
    borderColor = 'border-indigo-700 border-b-indigo-800';
  }

  // Profundidade mecânica 3D (Constituição III): borda inferior espessa + afundamento no toque.
  const tactile = locked
    ? 'border-b-[6px] cursor-default'
    : 'border-b-[6px] hover:brightness-[0.98] active:translate-y-1 active:border-b-[2px]';

  return (
    <button
      type="button"
      onClick={() => {
        if (locked) return;
        onClick();
      }}
      aria-pressed={isSelected}
      aria-disabled={locked}
      className={`w-full text-left px-5 py-4 my-3 rounded-2xl border-2 transition-all duration-100 min-h-[64px] focus:outline-none flex items-center gap-3 ${bgColor} ${borderColor} ${tactile}`}
    >
      {letra && (
        <span
          className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-black border ${
            isSelected ? 'bg-white/20 border-white/40 text-white' : 'bg-slate-100 border-slate-200 text-slate-500'
          }`}
          aria-hidden="true"
        >
          {letra}
        </span>
      )}
      <span className="text-base sm:text-lg leading-relaxed">{texto}</span>
    </button>
  );
};
