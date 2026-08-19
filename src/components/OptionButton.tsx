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
  let bgColor = 'bg-white';
  let borderColor = 'border-gray-300';
  
  if (showImmediateFeedback && isSelected) {
    if (isCorrect) {
      bgColor = 'bg-green-100';
      borderColor = 'border-green-500';
    } else {
      bgColor = 'bg-red-100';
      borderColor = 'border-red-500';
    }
  } else if (isSelected) {
    bgColor = 'bg-blue-100';
    borderColor = 'border-blue-500';
  }

  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 my-2 rounded-xl border-2 transition-colors duration-200 min-h-[60px] ${bgColor} ${borderColor}`}
    >
      <span className="text-lg">{texto}</span>
    </button>
  );
};