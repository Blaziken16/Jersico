import React, { useState, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  X,
  Star,
  RotateCcw,
  Check,
  ArrowUpDown,
} from 'lucide-react';
import JerseyCard from './JerseyCard';
import { getProductCategories } from '../api';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating_desc', label: 'Avg. Customer Review' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

const PRICE_PRESETS = [
  { id: 'all', label: 'All Prices' },
  { id: 'under_2500', label: 'Under ₹2,500', max: 2499 },
  { id: '2500_3500', label: '₹2,500 – ₹3,500', min: 2500, max: 3500 },
  { id: 'above_3500', label: 'Over ₹3,500', min: 3501 },
];

export default function ShopSection({
  categories = [],
  selectedCategory = 'All',
  onSelectCategory,
  searchQuery = '',
  onSearchChange,
  products = [],
  onAddToCart,
  onOpenDetail,
  isLoading = false,
  coldStartNotice = '',
  hasLoadError = false,
  onRetry,
}) {
  // Sort and Filter States
  const [sortBy, setSortBy] = useState('featured');
  const [selectedPricePreset, setSelectedPricePreset] = useState('all');
  const [customMinPrice, setCustomMinPrice] = useState('');
  const [customMaxPrice, setCustomMaxPrice] = useState('');
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);

  // Lazy Column / Progressive Loading Limit
  const [visibleCount, setVisibleCount] = useState(12);

  // Mobile Pop-up Drawer State
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Extract available brands dynamically from all products
  const availableBrands = useMemo(() => {
    const brandsSet = new Set();
    products.forEach((p) => {
      if (p.brand && p.brand.trim()) {
        brandsSet.add(p.brand.trim());
      }
    });
    return Array.from(brandsSet);
  }, [products]);

  // Compute counts for categories based on current products (supports multiple tags per jersey)
  const categoryCounts = useMemo(() => {
    const counts = { All: products.length };
    products.forEach((p) => {
      const seen = new Set();
      getProductCategories(p).forEach((cat) => {
        if (cat.name && !seen.has(cat.name)) {
          seen.add(cat.name);
          counts[cat.name] = (counts[cat.name] || 0) + 1;
        }
      });
    });
    return counts;
  }, [products]);

  // Multi-facet Filtering & Sorting Pipeline
  const filteredAndSortedProducts = useMemo(() => {
    let list = [...products];

    // 1. Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) => {
        return (
          p.title?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          getProductCategories(p).some((c) => c.name?.toLowerCase().includes(q))
        );
      });
    }

    // 2. Category filter (matches any assigned category tag)
    if (selectedCategory && selectedCategory !== 'All') {
      list = list.filter((p) =>
        getProductCategories(p).some((c) => c.name === selectedCategory)
      );
    }

    // 3. Price Filter (Preset or Custom)
    if (selectedPricePreset === 'under_2500') {
      list = list.filter((p) => Number(p.price || 0) < 2500);
    } else if (selectedPricePreset === '2500_3500') {
      list = list.filter((p) => {
        const pr = Number(p.price || 0);
        return pr >= 2500 && pr <= 3500;
      });
    } else if (selectedPricePreset === 'above_3500') {
      list = list.filter((p) => Number(p.price || 0) > 3500);
    } else if (selectedPricePreset === 'custom') {
      const min = customMinPrice ? parseFloat(customMinPrice) : null;
      const max = customMaxPrice ? parseFloat(customMaxPrice) : null;
      if (min !== null) {
        list = list.filter((p) => Number(p.price || 0) >= min);
      }
      if (max !== null) {
        list = list.filter((p) => Number(p.price || 0) <= max);
      }
    }

    // 4. Brands filter
    if (selectedBrands.length > 0) {
      list = list.filter((p) => selectedBrands.includes(p.brand));
    }

    // 5. Rating filter
    if (minRating > 0) {
      list = list.filter((p) => Number(p.rating || 4.5) >= minRating);
    }

    // 6. Availability filter
    if (inStockOnly) {
      list = list.filter((p) => p.stock === undefined || p.stock > 0);
    }

    // 7. Sorting
    list.sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.price || 0) - Number(b.price || 0);
      if (sortBy === 'price_desc') return Number(b.price || 0) - Number(a.price || 0);
      if (sortBy === 'rating_desc') return Number(b.rating || 4.5) - Number(a.rating || 4.5);
      if (sortBy === 'newest') return Number(b.id || 0) - Number(a.id || 0);
      if (sortBy === 'name_asc') return (a.title || '').localeCompare(b.title || '');
      return 0; // 'featured' keeps original ranking
    });

    return list;
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedPricePreset,
    customMinPrice,
    customMaxPrice,
    selectedBrands,
    minRating,
    inStockOnly,
    sortBy,
  ]);

  // Visible items for lazy column layout
  const displayedProducts = useMemo(() => {
    return filteredAndSortedProducts.slice(0, visibleCount);
  }, [filteredAndSortedProducts, visibleCount]);

  // Brand Toggle Helper
  const handleBrandToggle = (brand) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  // Reset All Filters
  const handleResetFilters = () => {
    if (onSelectCategory) onSelectCategory('All');
    setSelectedPricePreset('all');
    setCustomMinPrice('');
    setCustomMaxPrice('');
    setSelectedBrands([]);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('featured');
    if (onSearchChange) onSearchChange('');
  };

  // Calculate active filter count for badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategory && selectedCategory !== 'All') count++;
    if (selectedPricePreset !== 'all') count++;
    if (selectedBrands.length > 0) count += selectedBrands.length;
    if (minRating > 0) count++;
    if (inStockOnly) count++;
    if (sortBy !== 'featured') count++;
    if (searchQuery.trim()) count++;
    return count;
  }, [selectedCategory, selectedPricePreset, selectedBrands, minRating, inStockOnly, sortBy, searchQuery]);

  // Shared Filter Controls Panel Content (Used in Desktop Sidebar & Mobile Pop-up)
  const renderFilterPanel = () => (
    <div className="space-y-6 text-[var(--ink)] text-xs">
      {/* 1. Sort By */}
      <div>
        <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--mut)] mb-3 flex items-center justify-between">
          <span>Sort By</span>
          <ArrowUpDown size={14} className="text-[var(--mut)]" />
        </h4>
        <div className="space-y-1.5">
          {SORT_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                sortBy === opt.value
                  ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold shadow-sm'
                  : 'hover:bg-[var(--line)]/40 text-[var(--ink)]'
              }`}
            >
              <span>{opt.label}</span>
              <input
                type="radio"
                name="sortBy"
                value={opt.value}
                checked={sortBy === opt.value}
                onChange={() => setSortBy(opt.value)}
                className="hidden"
              />
              {sortBy === opt.value && <Check size={14} />}
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--line)]/60 pt-5">
        {/* 2. Department / Category */}
        <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--mut)] mb-3">
          Category
        </h4>
        <div className="space-y-1 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
          <button
            type="button"
            onClick={() => onSelectCategory && onSelectCategory('All')}
            className={`w-full flex items-center justify-between p-2 rounded-xl text-left cursor-pointer transition-colors ${
              selectedCategory === 'All'
                ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                : 'hover:bg-[var(--line)]/40 text-[var(--ink)]'
            }`}
          >
            <span>All Jerseys</span>
            <span className="text-[10px] opacity-75 font-mono">({categoryCounts['All'] || 0})</span>
          </button>
          {categories.map((cat) => {
            const count = categoryCounts[cat.name] || 0;
            const isSelected = selectedCategory === cat.name;
            return (
              <button
                key={cat.id || cat.name}
                type="button"
                onClick={() => onSelectCategory && onSelectCategory(cat.name)}
                className={`w-full flex items-center justify-between p-2 rounded-xl text-left cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                    : 'hover:bg-[var(--line)]/40 text-[var(--ink)]'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-[10px] opacity-75 font-mono">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--line)]/60 pt-5">
        {/* 3. Price Filter */}
        <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--mut)] mb-3">
          Price
        </h4>
        <div className="space-y-1.5 mb-3">
          {PRICE_PRESETS.map((preset) => (
            <label
              key={preset.id}
              className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                selectedPricePreset === preset.id
                  ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                  : 'hover:bg-[var(--line)]/40 text-[var(--ink)]'
              }`}
            >
              <span>{preset.label}</span>
              <input
                type="radio"
                name="pricePreset"
                checked={selectedPricePreset === preset.id}
                onChange={() => {
                  setSelectedPricePreset(preset.id);
                  setCustomMinPrice('');
                  setCustomMaxPrice('');
                }}
                className="hidden"
              />
              {selectedPricePreset === preset.id && <Check size={14} />}
            </label>
          ))}
        </div>

        {/* Custom Min/Max Input Row */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="number"
            placeholder="₹ Min"
            value={customMinPrice}
            onChange={(e) => {
              setCustomMinPrice(e.target.value);
              setSelectedPricePreset('custom');
            }}
            className="w-1/2 bg-[var(--bg)] border border-[var(--line)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
          <span className="text-[var(--mut)]">-</span>
          <input
            type="number"
            placeholder="₹ Max"
            value={customMaxPrice}
            onChange={(e) => {
              setCustomMaxPrice(e.target.value);
              setSelectedPricePreset('custom');
            }}
            className="w-1/2 bg-[var(--bg)] border border-[var(--line)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
        </div>
      </div>

      {/* 4. Brand Filter */}
      {availableBrands.length > 0 && (
        <div className="border-t border-[var(--line)]/60 pt-5">
          <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--mut)] mb-3">
            Brands
          </h4>
          <div className="space-y-1.5">
            {availableBrands.map((brand) => {
              const checked = selectedBrands.includes(brand);
              return (
                <label
                  key={brand}
                  onClick={() => handleBrandToggle(brand)}
                  className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-[var(--line)]/40 cursor-pointer select-none"
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      checked
                        ? 'bg-[var(--ink)] border-[var(--ink)] text-[var(--bg)]'
                        : 'border-[var(--line)] bg-[var(--bg)]'
                    }`}
                  >
                    {checked && <Check size={12} />}
                  </div>
                  <span className="text-xs">{brand}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Customer Reviews Rating */}
      <div className="border-t border-[var(--line)]/60 pt-5">
        <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--mut)] mb-3">
          Customer Reviews
        </h4>
        <div className="space-y-1.5">
          {[
            { val: 4.5, label: '4.5 & Up' },
            { val: 4.0, label: '4.0 & Up' },
          ].map((r) => {
            const isSelected = minRating === r.val;
            return (
              <button
                key={r.val}
                type="button"
                onClick={() => setMinRating(isSelected ? 0 : r.val)}
                className={`w-full flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--ink)] text-[var(--bg)] font-semibold'
                    : 'hover:bg-[var(--line)]/40 text-[var(--ink)]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={13}
                        className={s <= Math.floor(r.val) ? 'fill-amber-400' : 'text-amber-400/40'}
                      />
                    ))}
                  </div>
                  <span className="ml-1 text-xs">{r.label}</span>
                </div>
                {isSelected && <Check size={14} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Availability */}
      <div className="border-t border-[var(--line)]/60 pt-5">
        <label
          onClick={() => setInStockOnly((prev) => !prev)}
          className="flex items-center justify-between p-2 rounded-xl hover:bg-[var(--line)]/40 cursor-pointer select-none"
        >
          <span className="font-medium text-xs">In Stock Only</span>
          <div
            className={`w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 ${
              inStockOnly ? 'bg-emerald-500' : 'bg-[var(--line)]'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                inStockOnly ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </div>
        </label>
      </div>
    </div>
  );

  return (
    <section id="shop" className="max-w-7xl mx-auto px-3 sm:px-6 py-8 sm:py-12 scroll-mt-28 font-inter">
      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4 sm:mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--mut)]">
            Authentic Matchwear & Kits
          </span>
          <h2 className="font-anton text-3xl sm:text-5xl uppercase tracking-tight text-[var(--ink)]">
            Shop Catalog
          </h2>
        </div>

        {/* Global Catalog Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mut)]" size={16} />
          <input
            type="text"
            placeholder="Search team, player, club..."
            value={searchQuery}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            className="w-full bg-[var(--card)] border border-[var(--line)] rounded-xl pl-9 pr-8 py-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)] transition-colors shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange && onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mut)] hover:text-[var(--ink)]"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Jersey Styles & Craftsmanship Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-4 scrollbar-none text-xs">
        {[
          { label: 'All Kits', filterType: 'all', val: '' },
          { label: 'Embroidered Kits', filterType: 'search', val: 'Embroidered' },
          { label: 'Sublimation Printed', filterType: 'search', val: 'Sublimation' },
          { label: 'Full Sleeve', filterType: 'search', val: 'Full Sleeve' },
          { label: 'Half Sleeve', filterType: 'search', val: 'Half Sleeve' },
          ...categories.map((cat) => ({
            label: cat.name,
            filterType: 'cat',
            val: cat.name,
          })),
        ].map((item) => {
          const isActive =
            (item.filterType === 'all' && !searchQuery && selectedCategory === 'All') ||
            (item.filterType === 'cat' && selectedCategory === item.val) ||
            (item.filterType === 'search' && searchQuery.toLowerCase().includes(item.val.toLowerCase()));

          return (
            <button
              key={`${item.filterType}-${item.label}`}
              type="button"
              onClick={() => {
                if (item.filterType === 'all') {
                  onSelectCategory('All');
                  onSearchChange('');
                } else if (item.filterType === 'cat') {
                  onSelectCategory(item.val);
                  onSearchChange('');
                } else {
                  onSearchChange(item.val);
                }
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                  : 'bg-[var(--card)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]/50'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Render Cold Start Status Notice Banner */}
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

      {/* Mobile Pop-up Trigger Bar (< md) */}
      <div className="md:hidden flex items-center justify-between gap-3 mb-6 bg-[var(--card)] p-3 rounded-2xl border border-[var(--line)] shadow-sm">
        <div className="text-xs text-[var(--mut)]">
          <span className="font-semibold text-[var(--ink)]">{filteredAndSortedProducts.length}</span> items
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[var(--bg)] border border-[var(--line)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--ink)] outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Filter Pop-up Modal Button */}
          <button
            onClick={() => setIsMobileFilterOpen(true)}
            className="bg-[var(--ink)] text-[var(--bg)] px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[var(--bg)] text-[var(--ink)] text-[10px] font-bold flex items-center justify-center ml-0.5">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Desktop Main 2-Column Amazon Layout (Sidebar Left + Lazy Column Grid Right) */}
      <div className="flex flex-col md:flex-row items-start gap-8">
        {/* LEFT COLUMN: Amazon-style Desktop Filter & Sort Sidebar */}
        <aside className="hidden md:block w-64 lg:w-72 flex-shrink-0 sticky top-24">
          <div className="bg-[var(--card)] border border-[var(--line)]/70 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[var(--line)]/60 pb-3.5 mb-5">
              <div className="flex items-center gap-2 font-bold text-sm tracking-tight text-[var(--ink)]">
                <SlidersHorizontal size={16} />
                <span>Filters & Refine</span>
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[11px] font-semibold text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={11} />
                  <span>Clear all</span>
                </button>
              )}
            </div>

            {renderFilterPanel()}
          </div>
        </aside>

        {/* RIGHT COLUMN: Product Catalog Grid with Amazon Summary Bar */}
        <div className="flex-1 min-w-0 w-full">
          {/* Results Summary Bar & Active Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-[var(--line)]/40 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--mut)]">
                Showing{' '}
                <strong className="text-[var(--ink)]">
                  {displayedProducts.length > 0 ? `1–${displayedProducts.length}` : 0}
                </strong>{' '}
                of <strong className="text-[var(--ink)]">{filteredAndSortedProducts.length}</strong> jerseys
              </span>

              {/* Active Filter Badges */}
              {selectedCategory !== 'All' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--line)] text-[11px] font-medium text-[var(--ink)]">
                  Cat: {selectedCategory}
                  <button
                    onClick={() => onSelectCategory && onSelectCategory('All')}
                    className="hover:text-rose-500 ml-0.5 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </span>
              )}

              {selectedPricePreset !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--line)] text-[11px] font-medium text-[var(--ink)]">
                  {PRICE_PRESETS.find((p) => p.id === selectedPricePreset)?.label || 'Custom Price'}
                  <button
                    onClick={() => {
                      setSelectedPricePreset('all');
                      setCustomMinPrice('');
                      setCustomMaxPrice('');
                    }}
                    className="hover:text-rose-500 ml-0.5 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </span>
              )}

              {selectedBrands.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--line)] text-[11px] font-medium text-[var(--ink)]"
                >
                  {b}
                  <button onClick={() => handleBrandToggle(b)} className="hover:text-rose-500 ml-0.5 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              ))}

              {minRating > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--line)] text-[11px] font-medium text-[var(--ink)]">
                  {minRating}★ & Up
                  <button onClick={() => setMinRating(0)} className="hover:text-rose-500 ml-0.5 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {inStockOnly && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--line)] text-[11px] font-medium text-[var(--ink)]">
                  In Stock Only
                  <button onClick={() => setInStockOnly(false)} className="hover:text-rose-500 ml-0.5 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {activeFilterCount > 1 && (
                <button
                  onClick={handleResetFilters}
                  className="text-rose-500 hover:underline font-semibold ml-1 cursor-pointer text-[11px]"
                >
                  Reset all
                </button>
              )}
            </div>

            {/* Desktop Top-Right Sort Dropdown */}
            <div className="hidden md:flex items-center gap-2">
              <span className="text-[var(--mut)] text-xs">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[var(--card)] border border-[var(--line)] rounded-xl px-3 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)] cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amazon Lazy Multi-Column Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-[var(--card)] rounded-2xl p-4 border border-[var(--line)]/50 animate-pulse h-84 flex flex-col justify-between"
                >
                  <div className="w-full h-52 bg-[var(--line)]/50 rounded-xl" />
                  <div className="space-y-2 pt-4">
                    <div className="h-4 bg-[var(--line)]/50 rounded w-3/4" />
                    <div className="h-4 bg-[var(--line)]/50 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayedProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedProducts.map((product) => (
                  <JerseyCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                    onOpenDetail={onOpenDetail}
                  />
                ))}
              </div>

              {/* Lazy Column "Load More" Pagination Control */}
              {displayedProducts.length < filteredAndSortedProducts.length && (
                <div className="mt-10 text-center">
                  <button
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                    className="px-8 py-3 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--card)] border border-[var(--line)] text-[var(--ink)] hover:border-[var(--ink)] hover:shadow-md transition-all active:scale-95 cursor-pointer shadow-sm"
                  >
                    Load More Jerseys ({filteredAndSortedProducts.length - displayedProducts.length} remaining)
                  </button>
                </div>
              )}
            </>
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
            <div className="text-center py-20 border border-dashed border-[var(--line)] rounded-2xl p-8 space-y-3">
              <p className="text-[var(--ink)] font-semibold text-sm">No jerseys match your selected filters.</p>
              <p className="text-[var(--mut)] text-xs max-w-sm mx-auto">
                Try loosening your filters, choosing a different category, or resetting your price range.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-2 px-5 py-2 rounded-full text-xs font-semibold bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE POP-UP MODAL (Bottom-Sheet Drawer for Mobile Sorting & Filters) */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileFilterOpen(false)}
          />

          {/* Pop-up Drawer Container */}
          <div className="relative bg-[var(--bg)] border-t border-[var(--line)] rounded-t-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl z-10 animate-in slide-in-from-bottom duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]/60 bg-[var(--card)]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={16} />
                <h3 className="font-bold text-sm text-[var(--ink)]">Filter & Sort</h3>
                {activeFilterCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--ink)] text-[var(--bg)] text-[10px] font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    onClick={handleResetFilters}
                    className="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="w-8 h-8 rounded-full bg-[var(--line)]/40 text-[var(--ink)] flex items-center justify-center hover:bg-[var(--line)] transition-colors cursor-pointer"
                  aria-label="Close filters"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Scrollable Filters Content */}
            <div className="p-5 overflow-y-auto max-h-[calc(85vh-130px)]">
              {renderFilterPanel()}
            </div>

            {/* Sticky Drawer Footer */}
            <div className="p-4 border-t border-[var(--line)]/60 bg-[var(--card)] flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-1/3 py-3 rounded-xl border border-[var(--line)] font-semibold text-xs text-[var(--ink)] hover:bg-[var(--line)]/40 transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-2/3 py-3 rounded-xl bg-[var(--ink)] text-[var(--bg)] font-bold text-xs uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
              >
                Apply ({filteredAndSortedProducts.length} Items)
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
