import React from 'react';

interface ExitDialogProps {
  onContinueLater: () => void;
  onDiscard: () => void;
  onClose: () => void;
}

export const ExitDialog: React.FC<ExitDialogProps> = ({ onContinueLater, onDiscard, onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6"
      onClick={e => e.stopPropagation()}
    >
      <h2 className="text-lg font-black text-slate-900 mb-1">Sair do simulado?</h2>
      <p className="text-sm text-slate-500 mb-5">Escolha o que fazer com esta tentativa.</p>

      <button
        type="button"
        onClick={onContinueLater}
        className="w-full mb-3 px-5 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold active:scale-95 transition"
      >
        Sair e continuar depois
      </button>
      <button
        type="button"
        onClick={onDiscard}
        className="w-full mb-3 px-5 py-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-extrabold active:scale-95 transition"
      >
        Cancelar e descartar
      </button>
      <button
        type="button"
        onClick={onClose}
        className="w-full px-5 py-3 rounded-2xl text-slate-500 font-bold hover:bg-slate-50 transition"
      >
        Voltar à prova
      </button>
    </div>
  </div>
);
