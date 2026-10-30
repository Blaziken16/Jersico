import React from 'react';
import { Search } from 'lucide-react';
import JerseyCard from './JerseyCard';

export default function ShopSection({
  categories = [],
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  products = [],
  onAddToCart,
  onOpenDetail,
  isLoading = false,
  coldStartNotice = '',
  hasLoadError = false,
  onRetry,
}) {
  return (
    <section id="shop" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 scroll-mt-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--mut)]">
            New Season Collection
          </span>
          <h2 className="font-anton text-3xl sm:text-5xl uppercase tracking-tight text-[var(--ink)]">
            Shop Jerseys
          </h2>
        </div>

        {/* Filter Chips & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
            <button
              onClick={() => onSelectCategory('All')}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                  : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id || cat.name}
                onClick={() => onSelectCategory(cat.name)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                  selectedCategory === cat.name
                    ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                    : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[200px] sm:min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mut)]" size={16} />
            <input
              type="text"
              placeholder="Search jerseys..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl pl-9 pr-3.5 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)] transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Render Cold Start Status Banner */}
      {coldStartNotice && (
        <div className="mb-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            <span className="font-medium">{coldStartNotice}</span>
          </div>
          <span className="text-[11px] text-amber-400/80 hidden sm:inline">Render free tier spins up in ~40-50s</span>
        </div>
      )}

      {/* Jersey Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-[var(--card)] rounded-2xl p-4 border border-[var(--line)]/50 animate-pulse h-80 flex flex-col justify-between"
            >
              <div className="w-full h-48 bg-[var(--line)]/50 rounded-xl" />
              <div className="space-y-2 pt-4">
                <div className="h-4 bg-[var(--line)]/50 rounded w-3/4" />
                <div className="h-4 bg-[var(--line)]/50 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <JerseyCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      ) : hasLoadError ? (
        <div className="text-center py-16 px-4 border border-dashed border-red-500/30 bg-red-500/5 rounded-2xl max-w-md mx-auto space-y-4">
          <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-400 mx-auto flex items-center justify-center font-bold text-base">
            ⚡
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--ink)]">Server Was Asleep</h3>
            <p className="text-xs text-[var(--mut)] leading-relaxed">
              Render free tier spins down after 15m of inactivity. The server is waking up now.
            </p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 transition-all cursor-pointer shadow-sm active:scale-95"
            >
              Retry Connection
            </button>
          )}
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-[var(--line)] rounded-2xl">
          <p className="text-[var(--mut)] text-sm font-medium">No jerseys found matching your search.</p>
        </div>
      )}
    </section>
  );
}
