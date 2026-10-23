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
  isLoading = false,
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
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-[var(--line)] rounded-2xl">
          <p className="text-[var(--mut)] text-sm font-medium">No jerseys found matching your search.</p>
        </div>
      )}
    </section>
  );
}
