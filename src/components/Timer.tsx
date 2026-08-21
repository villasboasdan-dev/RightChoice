import React from 'react';

interface TimerProps {
  totalSecondsRemaining: number;
  onTimeout: () => void;
  hideQuestionTime?: boolean;
  questionTimeSeconds: number;
}

export const Timer: React.FC<TimerProps> = ({ 
  totalSecondsRemaining, 
  onTimeout, 
  hideQuestionTime = false,
  questionTimeSeconds 
}) => {
  
  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  };

  return (
    <div className="flex justify-between items-center p-3 sm:p-4 bg-indigo-50 border border-indigo-100 rounded-2xl shadow-sm mb-4">
      <div className="flex flex-col">
        <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-indigo-500">Tempo Restante</span>
        <span className="text-lg sm:text-xl font-black text-indigo-900 tracking-tight">{formatTime(totalSecondsRemaining)}</span>
      </div>
      
      {!hideQuestionTime && (
        <div className="flex flex-col items-end bg-white/70 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-indigo-200/50">
          <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">Questão Atual</span>
          <span className="text-sm sm:text-base font-bold text-slate-700">{formatTime(questionTimeSeconds)}</span>
        </div>
      )}
    </div>
  );
};
