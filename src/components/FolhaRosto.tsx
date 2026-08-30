import React from 'react';

interface FolhaRostoProps {
  titulo: string;
  onContinue: () => void;
}

// Folha de rosto de bloco — interstício antes da 1ª questão de cada bloco,
// como na prova impressa. O cronômetro continua correndo por baixo.
export const FolhaRosto: React.FC<FolhaRostoProps> = ({ titulo, onContinue }) => (
  <div
    className="fixed inset-0 z-40 bg-indigo-600 text-white flex flex-col items-center justify-center p-8 text-center cursor-pointer"
    onClick={onContinue}
    role="button"
    aria-label={`Iniciar ${titulo}`}
  >
    <span className="text-xs font-extrabold uppercase tracking-[0.3em] text-indigo-200 mb-4">
      Próximo bloco
    </span>
    <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-8">{titulo}</h1>
    <span className="text-sm font-bold text-indigo-100/80 border border-white/30 rounded-full px-5 py-2">
      toque para começar
    </span>
  </div>
);
