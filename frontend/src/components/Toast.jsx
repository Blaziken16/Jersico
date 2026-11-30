import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function Toast({ message }) {
  if (!message) return null;

  // Defensive formatting: ensure message is strictly a string so React never crashes on object/array children
  let text = '';
  if (typeof message === 'string') {
    text = message;
  } else if (Array.isArray(message)) {
    text = message
      .map((m) => (m && typeof m === 'object' ? m.msg || m.message || JSON.stringify(m) : String(m)))
      .join(', ');
  } else if (typeof message === 'object') {
    text = message.msg || message.message || JSON.stringify(message);
  } else {
    text = String(message);
  }

  return (
    <div className="fixed left-1/2 bottom-8 -translate-x-1/2 z-50 bg-[var(--ink)] text-[var(--bg)] px-5 py-3 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2.5 max-w-sm sm:max-w-md animate-bounce-short">
      <CheckCircle2 size={16} className="text-green-400 shrink-0" />
      <span className="line-clamp-3">{text}</span>
    </div>
  );
}
