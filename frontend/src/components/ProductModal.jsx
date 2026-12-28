import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Ruler,
  ShieldCheck,
  Truck,
  RotateCcw,
  Plus,
  Minus,
  Check,
} from 'lucide-react';
import { formatINR, getImageUrl, DEFAULT_JERSEY_FALLBACK, getProductCategories } from '../api';

export default function ProductModal({
  product,
  isOpen,
  onClose,
  onAddToCart,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('M');
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
  const [prevProductId, setPrevProductId] = useState(product?.id);
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);
  const [activeChartTab, setActiveChartTab] = useState('oversized'); // 'oversized' | 'regular'

  // Synchronize state when product changes without cascading effect renders
  if (product?.id !== prevProductId) {
    setPrevProductId(product?.id);
    setActiveIdx(0);
    setQuantity(1);
    setSelectedSize('M');
    setIsAdded(false);
    setIsSizeChartOpen(false);
  }

  // Normalize image list
  const rawImages = (product?.images && product.images.length > 0)
    ? product.images
    : (product?.thumbnail ? [product.thumbnail] : []);
  const images = rawImages.length > 0 ? rawImages : [DEFAULT_JERSEY_FALLBACK];

  // Keyboard navigation (Arrow keys to slide, Escape to close)
  const handleKeyDown = useCallback(
    (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        if (isSizeChartOpen) {
          setIsSizeChartOpen(false);
        } else {
          onClose();
        }
      } else if (!isSizeChartOpen && e.key === 'ArrowLeft') {
        setActiveIdx((prev) => (prev > 0 ? prev - 1 : images.length - 1));
      } else if (!isSizeChartOpen && e.key === 'ArrowRight') {
        setActiveIdx((prev) => (prev < images.length - 1 ? prev + 1 : 0));
      }
    },
    [isOpen, onClose, images.length, isSizeChartOpen]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!isOpen || !product) return null;

  const handlePrev = () => {
    setActiveIdx((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const handleTouchStart = (e) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 40) {
      handleNext();
    } else if (diff < -40) {
      handlePrev();
    }
    setTouchStartX(null);
  };

  const maxStock = typeof product?.stock === 'number' ? product.stock : 50;
  const isOutOfStock = maxStock <= 0;
  const productCategories = getProductCategories(product);

  const handleAddToCartClick = () => {
    if (isOutOfStock) return;
    onAddToCart(product, selectedSize, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1200);
  };

  const activeImageUrl = getImageUrl(images[activeIdx]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm animate-fadeIn">
      {/* Backdrop Click Outside */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Amazon-style Modal Container */}
      <div className="relative bg-[var(--card)] text-[var(--ink)] w-full max-w-5xl max-h-[92vh] rounded-3xl border border-[var(--line)] shadow-2xl overflow-y-auto flex flex-col md:flex-row z-10">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-[var(--bg)]/80 hover:bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] transition-colors shadow-sm cursor-pointer"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {/* LEFT / CENTER: Amazon Gallery (Thumbnails + Main Slide Stage) */}
        <div className="md:w-3/5 p-4 sm:p-6 flex flex-col-reverse md:flex-row gap-4 border-b md:border-b-0 md:border-r border-[var(--line)]">
          {/* Vertical Thumbnail Strip (Desktop) / Horizontal (Mobile) */}
          {images.length > 1 && (
            <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto md:max-h-[460px] pb-2 md:pb-0 scrollbar-thin">
              {images.map((img, idx) => {
                const thumbUrl = getImageUrl(img);
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveIdx(idx)}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`flex-shrink-0 w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden p-1 bg-gradient-to-b from-[#f5f5f5] to-[#e8e8e8] dark:from-[#242424] dark:to-[#1a1a1a] border-2 transition-all cursor-pointer ${
                      isActive
                        ? 'border-amber-500 ring-2 ring-amber-500/30 scale-105'
                        : 'border-[var(--line)] hover:border-amber-400/60 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={thumbUrl}
                      alt={`${product.title} view ${idx + 1}`}
                      className="w-full h-full object-contain select-none"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
                      }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Main Large Image Stage with Amazon-style Slide Controls */}
          <div
            className="flex-1 relative aspect-[3/4] md:aspect-auto md:min-h-[460px] rounded-2xl bg-gradient-to-b from-[#f2f2f2] to-[#dedede] dark:from-[#222] dark:to-[#181818] p-6 flex items-center justify-center overflow-hidden select-none group"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Main Image */}
            <img
              key={activeIdx}
              src={activeImageUrl}
              alt={product.title}
              className="max-h-full max-w-full object-contain transition-all duration-300 transform scale-100 group-hover:scale-105"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
              }}
            />

            {/* Slide Arrows (Like Amazon Desktop Carousel) */}
            {images.length > 1 && (
              <>
                <button
                  onClick={handlePrev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm transition-all shadow-lg hover:scale-110 active:scale-95 cursor-pointer z-10"
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={22} />
                </button>

                <button
                  onClick={handleNext}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm transition-all shadow-lg hover:scale-110 active:scale-95 cursor-pointer z-10"
                  aria-label="Next photo"
                >
                  <ChevronRight size={22} />
                </button>

                {/* Photo Position Counter & Indicator Dots */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-sm text-white text-xs z-10">
                  <span className="font-semibold text-[11px]">
                    {activeIdx + 1} / {images.length}
                  </span>
                  <div className="flex items-center gap-1">
                    {images.map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 rounded-full transition-all ${
                          i === activeIdx ? 'w-4 bg-amber-400' : 'w-1.5 bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Discount Badge */}
            {product.discount_percentage > 0 && (
              <span className="absolute top-4 left-4 bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                {product.discount_percentage}% OFF
              </span>
            )}
          </div>
        </div>

        {/* RIGHT: Amazon Buy Box & Product Details */}
        <div className="md:w-2/5 p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Category & Brand Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                  {product.brand}
                </span>
                {productCategories.length > 0 ? (
                  productCategories.map((cat) => (
                    <span
                      key={cat.id || cat.name}
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--bg)] border border-[var(--line)] text-[var(--mut)]"
                    >
                      {cat.name}
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                    · Football Kit
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-green-600 dark:text-green-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
                In Stock ({product.stock || 50} units)
              </span>
            </div>

            {/* Title */}
            <h2 className="font-anton text-2xl sm:text-3xl tracking-tight text-[var(--ink)] leading-tight">
              {product.title}
            </h2>

            {/* Price Block */}
            <div className="pt-2 border-t border-[var(--line)]">
              <div className="flex items-baseline gap-3">
                <span className="font-anton text-3xl sm:text-4xl text-[var(--ink)]">
                  {formatINR(product.price)}
                </span>
                <span className="text-sm line-through text-[var(--mut)]">
                  {formatINR(Math.round(product.price * 1.35))}
                </span>
                <span className="text-xs font-bold text-red-600 bg-red-500/10 px-2 py-0.5 rounded-md">
                  Save 26%
                </span>
              </div>
              <p className="text-[11px] text-[var(--mut)] mt-1">Inclusive of all taxes · Cash on Delivery eligible</p>
            </div>

            {/* Description */}
            <div className="text-xs text-[var(--mut)] leading-relaxed space-y-1.5 pt-2">
              <p className="font-semibold text-[var(--ink)]">About this match jersey:</p>
              <p>{product.description || `Official ${product.title} match kit featuring high-performance breathable fabric, tailored athletic fit, and authentic embroidered club badge.`}</p>
            </div>

            {/* Size Selector */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--ink)]">Select Size:</span>
                <button
                  type="button"
                  onClick={() => setIsSizeChartOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500 hover:text-amber-400 hover:underline transition-colors cursor-pointer"
                >
                  <Ruler size={13} />
                  <span>Size Chart</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                {['S', 'M', 'L', 'XL', '2XL'].map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                      selectedSize === size
                        ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm scale-105'
                        : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-3 pt-2">
              <span className="text-xs font-bold text-[var(--ink)]">Quantity:</span>
              <div className="flex items-center border border-[var(--line)] rounded-xl bg-[var(--bg)] overflow-hidden">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 hover:bg-[var(--card)] transition-colors cursor-pointer"
                >
                  <Minus size={13} />
                </button>
                <span className="px-3.5 text-xs font-bold">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                  disabled={isOutOfStock || quantity >= maxStock}
                  className="p-2 hover:bg-[var(--card)] transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* Action & Trust Badges */}
          <div className="pt-6 space-y-3">
            <button
              onClick={handleAddToCartClick}
              disabled={isOutOfStock}
              className={`w-full py-3.5 px-6 rounded-2xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isAdded
                  ? 'bg-green-600 text-white'
                  : isOutOfStock
                  ? 'bg-[var(--line)] text-[var(--mut)]'
                  : 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-95'
              }`}
            >
              {isAdded ? (
                <>
                  <Check size={18} />
                  <span>Added {quantity} to Cart!</span>
                </>
              ) : isOutOfStock ? (
                <span>Out of Stock</span>
              ) : (
                <>
                  <Plus size={18} />
                  <span>Add to Cart · {formatINR(product.price * quantity)}</span>
                </>
              )}
            </button>

            {/* Amazon-style Trust Assurances */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--line)]/60 text-[10px] text-center text-[var(--mut)]">
              <div className="flex flex-col items-center gap-1">
                <Truck size={15} className="text-[var(--ink)]" />
                <span>Fast 3-Day Delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck size={15} className="text-[var(--ink)]" />
                <span>100% Authentic Match Kit</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RotateCcw size={15} className="text-[var(--ink)]" />
                <span>Cash on Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Size Chart Lightbox Modal */}
      {isSizeChartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn"
          onClick={() => setIsSizeChartOpen(false)}
        >
          <div
            className="relative w-full max-w-xl bg-[var(--card)] border border-[var(--line)] rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-6 overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div>
                <h3 className="font-anton text-xl sm:text-2xl text-[var(--ink)] tracking-wide flex items-center gap-2">
                  <Ruler size={20} className="text-amber-500" />
                  Official Size Chart
                </h3>
                <p className="text-[11px] sm:text-xs text-[var(--mut)] mt-0.5">
                  Measurements in inches (all dimensions standard match kit sizing)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSizeChartOpen(false)}
                className="w-9 h-9 rounded-full bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:bg-[var(--line)] transition-colors cursor-pointer"
                aria-label="Close Size Chart"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tab switchers if customer wants oversized guide vs detailed measurements */}
            <div className="flex items-center gap-2 pt-3 pb-2">
              <button
                type="button"
                onClick={() => setActiveChartTab('oversized')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  activeChartTab === 'oversized'
                    ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                    : 'bg-[var(--bg)] text-[var(--mut)] border-[var(--line)] hover:text-[var(--ink)]'
                }`}
              >
                Standard & Oversized Fit
              </button>
              <button
                type="button"
                onClick={() => setActiveChartTab('regular')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  activeChartTab === 'regular'
                    ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                    : 'bg-[var(--bg)] text-[var(--mut)] border-[var(--line)] hover:text-[var(--ink)]'
                }`}
              >
                Detailed Body Measurements
              </button>
            </div>

            {/* Image viewer */}
            <div className="flex-1 overflow-auto flex items-center justify-center bg-white rounded-xl p-2 sm:p-4 my-2 border border-gray-200">
              <img
                src={activeChartTab === 'oversized' ? '/size-chart-oversized.jpg' : '/size-chart-regular.jpg'}
                alt="Jersey Lelo Size Chart"
                className="max-h-[55vh] w-auto object-contain select-none"
              />
            </div>

            {/* Footer helper note */}
            <div className="pt-2 text-[11px] text-[var(--mut)] flex items-center justify-between">
              <span>💡 For a relaxed oversized look, choose one size up or reference chest width.</span>
              <button
                type="button"
                onClick={() => setIsSizeChartOpen(false)}
                className="font-bold text-[var(--ink)] underline hover:opacity-80 cursor-pointer ml-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
