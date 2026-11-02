import React, { useState, useEffect, useCallback } from 'react';
import { DEFAULT_JERSEY_FALLBACK } from '../api';

// Permanent 4 showcase jerseys: Barca, Portugal, Argentina, Madrid
// Decoupled from dynamic product database so deletions in admin/DB never alter the slideshow
const SHOWCASE_JERSEYS = [
  {
    id: 'hero-barca',
    title: 'FC Barcelona Home',
    team: 'FC Barcelona',
    img: '/jerseys/seed1.webp',
    bgColor: '#F4845F',
  },
  {
    id: 'hero-portugal',
    title: 'Portugal Home',
    team: 'Portugal',
    img: '/jerseys/seed2.webp',
    bgColor: '#6BBF7A',
  },
  {
    id: 'hero-argentina',
    title: 'Argentina Home',
    team: 'Argentina',
    img: '/jerseys/seed3.webp',
    bgColor: '#E882B4',
  },
  {
    id: 'hero-madrid',
    title: 'Real Madrid Away',
    team: 'Real Madrid',
    img: '/jerseys/seed4.webp',
    bgColor: '#6EB5FF',
  },
];

export default function HeroCarousel({ onDiscover }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  // Manual navigation (one-sided big left arrow)
  const handleNav = useCallback((direction) => {
    if (isLocked) return;
    setIsLocked(true);
    setActiveIdx((prev) => (prev + direction + SHOWCASE_JERSEYS.length) % SHOWCASE_JERSEYS.length);
    setTimeout(() => setIsLocked(false), 500);
  }, [isLocked]);

  // Automatic slideshow moving every 10 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % SHOWCASE_JERSEYS.length);
    }, 10000);

    return () => clearInterval(timer);
  }, []);

  const currentBg = SHOWCASE_JERSEYS[activeIdx].bgColor;

  const getPositionClass = (idx) => {
    if (idx === activeIdx) return 'fig-c';
    if (idx === (activeIdx + 3) % 4) return 'fig-l';
    if (idx === (activeIdx + 1) % 4) return 'fig-r';
    return 'fig-b';
  };

  return (
    <section
      id="hero"
      className="hero-container relative pt-28 md:pt-20 transition-colors duration-700 ease-in-out"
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
        {SHOWCASE_JERSEYS.map((jersey, idx) => (
          <div
            key={jersey.id}
            className={`fig ${getPositionClass(idx)}`}
          >
            <img
              src={jersey.img}
              alt={jersey.title}
              draggable="false"
              className="select-none pointer-events-none drop-shadow-2xl"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
              }}
            />
          </div>
        ))}
      </div>

      {/* Big One-Sided Arrow Towards Left (Replaces old detail card) */}
      <button
        onClick={() => handleNav(-1)}
        aria-label="Previous Jersey"
        title="Previous Jersey"
        className="absolute left-4 bottom-5 sm:left-10 sm:bottom-8 z-30 text-white font-anton text-4xl sm:text-6xl md:text-7xl uppercase tracking-tighter opacity-80 hover:opacity-100 hover:-translate-x-2 active:scale-90 transition-all flex items-center gap-2 cursor-pointer select-none group"
      >
        <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1.5">
          ←
        </span>
      </button>

      {/* Slide Indicators (Clean minimal dots) */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-6 sm:bottom-9 z-30 flex items-center gap-2">
        {SHOWCASE_JERSEYS.map((_, i) => (
          <button
            key={i}
            onClick={() => setActiveIdx(i)}
            aria-label={`Slide ${i + 1}`}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              activeIdx === i ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>

      {/* "Discover It" Anchor Link on Right */}
      <button
        onClick={onDiscover}
        className="absolute right-4 bottom-5 sm:right-10 sm:bottom-8 z-30 text-white font-anton text-xl sm:text-4xl md:text-5xl uppercase tracking-tighter opacity-90 hover:opacity-100 hover:translate-x-1.5 active:scale-95 transition-all flex items-center gap-2 cursor-pointer select-none"
      >
        <span>DISCOVER IT</span>
        <span>→</span>
      </button>
    </section>
  );
}
