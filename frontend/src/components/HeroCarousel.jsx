import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { formatINR, getImageUrl } from '../api';

const BG_COLORS = ['#F4845F', '#6BBF7A', '#E882B4', '#6EB5FF'];

export default function HeroCarousel({ products = [], onDiscover }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  // Take first 4 products for the carousel hero
  const heroProducts = products.length >= 4 
    ? products.slice(0, 4) 
    : products.length > 0 
    ? [0, 1, 2, 3].map(i => products[i % products.length])
    : [];

  const handleNav = (direction) => {
    if (isLocked || heroProducts.length === 0) return;
    setIsLocked(true);
    setActiveIdx((prev) => (prev + direction + 4) % 4);
    setTimeout(() => setIsLocked(false), 650);
  };

  const currentBg = BG_COLORS[activeIdx % BG_COLORS.length];
  const activeProduct = heroProducts[activeIdx];

  const getPositionClass = (idx) => {
    if (idx === activeIdx) return 'fig-c';
    if (idx === (activeIdx + 3) % 4) return 'fig-l';
    if (idx === (activeIdx + 1) % 4) return 'fig-r';
    return 'fig-b';
  };

  return (
    <section
      id="hero"
      className="hero-container relative"
      style={{ backgroundColor: currentBg }}
    >
      {/* Noise Grain Effect */}
      <div className="hero-grain" />

      {/* Giant Typography Watermark */}
      <div className="hero-ghost text-white/20 select-none pointer-events-none">
        JERSICO
      </div>

      {/* 3D Floating Kits */}
      <div className="absolute inset-0 z-[3]">
        {heroProducts.map((p, idx) => (
          <div
            key={p.id || idx}
            className={`fig ${getPositionClass(idx)}`}
          >
            <img
              src={getImageUrl(p.thumbnail || p.images?.[0])}
              alt={p.title}
              draggable="false"
              className="select-none pointer-events-none drop-shadow-2xl"
            />
          </div>
        ))}
      </div>

      {/* Floating Info Pill */}
      <div className="absolute left-4 bottom-6 sm:left-12 sm:bottom-10 z-40 max-w-sm sm:max-w-md text-white bg-black/60 backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-white/10 shadow-2xl">
        <p className="text-xs font-bold tracking-widest uppercase text-white/70 mb-1">
          JERSICO JERSEYS
        </p>
        <h3 className="text-lg sm:text-xl font-bold mb-2">
          {activeProduct ? `${activeProduct.title} · ${formatINR(activeProduct.price)}` : 'Authentic Match Kits'}
        </h3>
        <p className="text-xs sm:text-sm text-white/80 line-clamp-2 leading-relaxed mb-4 hidden sm:block">
          Authentic match-day kits from the biggest clubs and nations. Premium fabric, fast delivery, cash on delivery available.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleNav(-1)}
            aria-label="Previous Jersey"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/40 flex items-center justify-center hover:bg-white/20 hover:scale-105 active:scale-95 transition-all text-white"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            onClick={() => handleNav(1)}
            aria-label="Next Jersey"
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/40 flex items-center justify-center hover:bg-white/20 hover:scale-105 active:scale-95 transition-all text-white"
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </div>

      {/* "Discover It" Anchor Link */}
      <button
        onClick={onDiscover}
        className="absolute right-4 bottom-6 sm:right-12 sm:bottom-12 z-40 text-white font-anton text-2xl sm:text-5xl uppercase tracking-tighter opacity-90 hover:opacity-100 hover:translate-x-2 transition-all flex items-center gap-2"
      >
        <span>DISCOVER IT</span>
        <span>→</span>
      </button>
    </section>
  );
}
