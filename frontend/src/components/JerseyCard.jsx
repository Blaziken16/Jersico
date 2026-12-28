import React, { useState } from 'react';
import { formatINR, getImageUrl, DEFAULT_JERSEY_FALLBACK, getProductCategories } from '../api';
import { Plus, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

export default function JerseyCard({ product, onAddToCart, onOpenDetail }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('M');
  const [isAdding, setIsAdding] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);

  const rawImages = (product.images && product.images.length > 0)
    ? product.images
    : (product.thumbnail ? [product.thumbnail] : []);
  const images = rawImages.length > 0 ? rawImages : [DEFAULT_JERSEY_FALLBACK];

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIdx((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIdx((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const handleDotClick = (e, idx) => {
    e.stopPropagation();
    setCurrentIdx(idx);
  };

  const handleTouchStart = (e) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 35) {
      setCurrentIdx((prev) => (prev < images.length - 1 ? prev + 1 : 0));
    } else if (diff < -35) {
      setCurrentIdx((prev) => (prev > 0 ? prev - 1 : images.length - 1));
    }
    setTouchStartX(null);
  };

  const isOutOfStock = (product.stock ?? 50) <= 0;
  const productCategories = getProductCategories(product);

  const handleAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    setIsAdding(true);
    onAddToCart(product, selectedSize);
    setTimeout(() => setIsAdding(false), 300);
  };

  const currentImgUrl = getImageUrl(images[currentIdx]);

  return (
    <div
      onClick={() => onOpenDetail && onOpenDetail(product)}
      className="bg-[var(--card)] rounded-2xl overflow-hidden border border-[var(--line)]/50 transition-all duration-300 hover:shadow-xl flex flex-col justify-between group cursor-pointer relative"
    >
      {/* Product Image Stage with Amazon-style Slide Controls */}
      <div
        className="aspect-[3/4] relative flex items-center justify-center bg-gradient-to-b from-[#f2f2f2] to-[#dedede] dark:from-[#222] dark:to-[#181818] p-4 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Main Card Image */}
        <img
          key={currentIdx}
          src={currentImgUrl}
          alt={`${product.title} - view ${currentIdx + 1}`}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105 select-none"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
          }}
        />

        {/* Amazon-style Slider Arrows (Previous & Next) */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 shadow-md z-10 hover:scale-105 active:scale-95 cursor-pointer"
              title="Previous Photo"
              aria-label="Previous image"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={handleNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 shadow-md z-10 hover:scale-105 active:scale-95 cursor-pointer"
              title="Next Photo"
              aria-label="Next image"
            >
              <ChevronRight size={18} />
            </button>

            {/* Indicator Dots at bottom of card */}
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm z-10">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => handleDotClick(e, i)}
                  className={`transition-all rounded-full cursor-pointer ${
                    i === currentIdx
                      ? 'w-4 h-1.5 bg-amber-400'
                      : 'w-1.5 h-1.5 bg-white/60 hover:bg-white'
                  }`}
                  aria-label={`Slide to image ${i + 1}`}
                />
              ))}
            </div>

            {/* Photo Counter Badge */}
            <span className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded-full z-10 select-none">
              {currentIdx + 1} / {images.length}
            </span>
          </>
        )}

        {/* Discount Badge */}
        {product.discount_percentage > 0 && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm z-10">
            {product.discount_percentage}% OFF
          </span>
        )}

        {/* Hover Quick View Pill */}
        <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-center justify-center">
          <span className="bg-[var(--card)]/90 backdrop-blur-sm text-[var(--ink)] text-[11px] font-bold px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 transform translate-y-3 group-hover:translate-y-0 transition-transform">
            <Eye size={13} />
            <span>Quick View</span>
          </span>
        </div>
      </div>

      {/* Card Details */}
      <div className="p-4 flex flex-col justify-between flex-grow">
        <div>
          <div className="flex flex-wrap gap-1 mb-1">
            {productCategories.length > 0 ? (
              productCategories.map((cat) => (
                <span
                  key={cat.id || cat.name}
                  className="text-[10px] font-semibold text-[var(--mut)] uppercase tracking-wider bg-[var(--bg)] border border-[var(--line)]/70 px-1.5 py-0.5 rounded-md"
                >
                  {cat.name}
                </span>
              ))
            ) : (
              <span className="text-[11px] font-semibold text-[var(--mut)] uppercase tracking-wider">
                Football Kit
              </span>
            )}
          </div>
          <h3 className="font-bold text-sm sm:text-base text-[var(--ink)] line-clamp-1 mt-0.5 mb-1">
            {product.title}
          </h3>
          <p className="font-anton text-lg tracking-tight text-[var(--ink)] mb-3">
            {formatINR(product.price)}
          </p>
        </div>

        {/* Size Selection & Action */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2 pt-2 border-t border-[var(--line)]/60"
        >
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="bg-[var(--bg)] border border-[var(--line)] text-xs font-semibold rounded-xl px-2.5 py-2 text-[var(--ink)] outline-none focus:border-[var(--ink)] cursor-pointer"
          >
            {['S', 'M', 'L', 'XL'].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>

          <button
            onClick={handleAdd}
            disabled={isOutOfStock}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isAdding
                ? 'bg-green-600 text-white'
                : isOutOfStock
                ? 'bg-[var(--line)] text-[var(--mut)]'
                : 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-90'
            }`}
          >
            {isOutOfStock ? (
              <span>Sold out</span>
            ) : (
              <>
                <Plus size={14} />
                <span>Add to cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
