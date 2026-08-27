import React from 'react';

interface TimerProps {
  totalSecondsRemaining: number;
  totalElapsedSeconds: number;
  questionTimeSeconds: number;
  hideQuestionTime?: boolean;
}

const formatTime = (secs: number) => {
  const safe = Math.max(0, Math.floor(secs));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
};

const Chip: React.FC<{ label: string; value: string; tone?: 'primary' | 'neutral' }> = ({
  label,
  value,
  tone = 'neutral',
}) => (
  <div
    className={`flex flex-col items-center flex-1 rounded-xl px-2 py-1.5 border ${
      tone === 'primary'
        ? 'bg-indigo-50 border-indigo-100 text-indigo-900'
        : 'bg-white border-slate-200 text-slate-700'
    }`}
  >
    <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-slate-400 leading-none">
      {label}
    </span>
    <span className="text-sm sm:text-base font-black tracking-tight mt-0.5">{value}</span>
  </div>
);

// Cronômetro triplo (FR-003): Total Decorrido + Questão Atual (ocultável) + Restante.
export const Timer: React.FC<TimerProps> = ({
  totalSecondsRemaining,
  totalElapsedSeconds,
  questionTimeSeconds,
  hideQuestionTime = false,
}) => {
  return (
    <div className="flex gap-2 mb-4">
      <Chip label="Decorrido" value={formatTime(totalElapsedSeconds)} />
      {!hideQuestionTime && <Chip label="Questão" value={formatTime(questionTimeSeconds)} />}
      <Chip label="Restante" value={formatTime(totalSecondsRemaining)} tone="primary" />
    </div>
  );
};
