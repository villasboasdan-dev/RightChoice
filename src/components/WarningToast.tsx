import React, { useEffect, useState } from 'react';

interface WarningToastProps {
  message: string;
  durationMs?: number;
}

export const WarningToast: React.FC<WarningToastProps> = ({ message, durationMs = 5000 }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), durationMs);
    return () => clearTimeout(t);
  }, [durationMs]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded shadow-lg max-w-sm w-full z-50 transition-opacity">
      <p className="font-medium text-sm">{message}</p>
    </div>
  );
};