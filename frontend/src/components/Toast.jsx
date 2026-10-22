import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function Toast({ message, onClose }) {
  if (!message) return null;

  return (
    <div className="fixed left-1/2 bottom-8 -translate-x-1/2 z-50 bg-[var(--ink)] text-[var(--bg)] px-5 py-3 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2.5 max-w-sm animate-bounce-short">
      <CheckCircle2 size={16} className="text-green-400 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
