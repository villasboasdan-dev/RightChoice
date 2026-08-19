import React, { useEffect, useState } from 'react';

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
    <div className="flex justify-between items-center p-4 bg-gray-100 rounded-lg shadow-sm mb-4">
      <div className="flex flex-col">
        <span className="text-sm text-gray-500">Restante</span>
        <span className="text-xl font-bold text-gray-800">{formatTime(totalSecondsRemaining)}</span>
      </div>
      
      {!hideQuestionTime && (
        <div className="flex flex-col items-end">
          <span className="text-sm text-gray-500">Questão atual</span>
          <span className="text-lg font-semibold text-gray-700">{formatTime(questionTimeSeconds)}</span>
        </div>
      )}
    </div>
  );
};