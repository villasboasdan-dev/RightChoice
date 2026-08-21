import React from 'react';

interface OptionButtonProps {
  texto: string;
  isSelected: boolean;
  isCorrect?: boolean | null; // null if not revealed yet
  onClick: () => void;
  showImmediateFeedback?: boolean;
}

export const OptionButton: React.FC<OptionButtonProps> = ({ 
  texto, 
  isSelected, 
  isCorrect, 
  onClick,
  showImmediateFeedback = false
}) => {
  let bgColor = 'bg-white hover:bg-slate-50 text-gray-800';
  let borderColor = 'border-slate-200';
  let shadowColor = 'shadow-sm';
  
  if (showImmediateFeedback && isSelected) {
    if (isCorrect) {
      bgColor = 'bg-emerald-500 text-white font-semibold';
      borderColor = 'border-emerald-600';
      shadowColor = 'shadow-md shadow-emerald-100';
    } else {
      bgColor = 'bg-rose-500 text-white font-semibold';
      borderColor = 'border-rose-600';
      shadowColor = 'shadow-md shadow-rose-100';
    }
  } else if (isSelected) {
    bgColor = 'bg-indigo-600 text-white font-semibold';
    borderColor = 'border-indigo-700';
    shadowColor = 'shadow-md shadow-indigo-200';
  }

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-6 py-4 my-3 rounded-2xl border-2 transition-all duration-150 active:scale-[0.99] min-h-[64px] focus:outline-none flex items-center ${bgColor} ${borderColor} ${shadowColor}`}
    >
      <span className="text-base sm:text-lg leading-relaxed">{texto}</span>
    </button>
  );
};
