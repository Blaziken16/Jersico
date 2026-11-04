import React, { useState } from 'react';
import { Sparkles, X, ChevronRight } from 'lucide-react';

export default function AnnouncementBanner({ onOpenOffersModal }) {
  const [isDismissed, setIsDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('jersico_promo_banner_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      sessionStorage.setItem('jersico_promo_banner_dismissed', 'true');
    } catch {
      // Ignore storage errors
    }
  };

  if (isDismissed) return null;

  return (
    <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 text-black px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold relative flex items-center justify-between shadow-sm border-b border-amber-600/20 z-40">
      <div className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 text-center flex-wrap leading-tight">
        <span className="inline-flex items-center gap-1 bg-black text-amber-400 font-extrabold px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider shadow-xs shrink-0">
          <Sparkles size={11} className="text-amber-400" />
          <span>Special Offer</span>
        </span>

        <span className="font-bold tracking-tight text-black">
          Bundle & Save: Buy 2 get <strong className="underline decoration-black/40 underline-offset-2">₹100 OFF</strong> · Buy 3+ get <strong className="underline decoration-black/40 underline-offset-2">₹200 OFF</strong>!
        </span>

        <button
          onClick={onOpenOffersModal}
          className="inline-flex items-center gap-0.5 text-black hover:text-white font-extrabold underline underline-offset-2 transition-colors cursor-pointer ml-1"
        >
          <span>See Maths & Tiers</span>
          <ChevronRight size={13} />
        </button>
      </div>

      <button
        onClick={handleDismiss}
        title="Dismiss notice"
        className="text-black/70 hover:text-black p-1 rounded-md hover:bg-black/10 transition-colors shrink-0 ml-2 cursor-pointer"
        aria-label="Close banner"
      >
        <X size={14} />
      </button>
    </div>
  );
}
