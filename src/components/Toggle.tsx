import React from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}

// Switch tátil com classes Tailwind válidas (as antigas — h-6.5 / w-4.5 — não
// existem e deixavam o controle sem área de clique).
export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, hint }) => (
  <div className="flex items-center justify-between gap-3">
    <div>
      <span className="text-sm font-bold text-slate-700 block">{label}</span>
      {hint && <span className="text-[11px] text-slate-400 leading-none">{hint}</span>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`shrink-0 w-11 h-6 rounded-full relative transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-300 ${
        checked ? 'bg-indigo-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);
