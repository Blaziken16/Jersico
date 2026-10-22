import React, { useState } from 'react';
import { formatINR, getImageUrl } from '../api';
import { Plus } from 'lucide-react';

export default function JerseyCard({ product, onAddToCart }) {
  const [selectedSize, setSelectedSize] = useState('M');
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = () => {
    setIsAdding(true);
    onAddToCart(product, selectedSize);
    setTimeout(() => setIsAdding(false), 300);
  };

  const imgUrl = getImageUrl(product.thumbnail || product.images?.[0]);

  return (
    <div className="bg-[var(--card)] rounded-2xl overflow-hidden border border-[var(--line)]/50 transition-all duration-300 hover:shadow-lg flex flex-col justify-between group">
      {/* Product Image Stage */}
      <div className="aspect-[3/4] relative flex items-end justify-center bg-gradient-to-b from-[#f2f2f2] to-[#dedede] dark:from-[#222] dark:to-[#181818] p-4 overflow-hidden">
        <img
          src={imgUrl}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105 select-none"
        />
        {product.discount_percentage > 0 && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm">
            {product.discount_percentage}% OFF
          </span>
        )}
      </div>

      {/* Card Details */}
      <div className="p-4 flex flex-col justify-between flex-grow">
        <div>
          <span className="text-[11px] font-semibold text-[var(--mut)] uppercase tracking-wider">
            {product.category?.name || 'Football Kit'}
          </span>
          <h3 className="font-bold text-sm sm:text-base text-[var(--ink)] line-clamp-1 mt-0.5 mb-1">
            {product.title}
          </h3>
          <p className="font-anton text-lg tracking-tight text-[var(--ink)] mb-3">
            {formatINR(product.price)}
          </p>
        </div>

        {/* Size Selection & Action */}
        <div className="flex items-center gap-2 pt-2 border-t border-[var(--line)]/60">
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="bg-[var(--bg)] border border-[var(--line)] text-xs font-semibold rounded-xl px-2.5 py-2 text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          >
            {['S', 'M', 'L', 'XL'].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>

          <button
            onClick={handleAdd}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
              isAdding
                ? 'bg-green-600 text-white'
                : 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-90'
            }`}
          >
            <Plus size={14} />
            <span>Add to cart</span>
          </button>
        </div>
      </div>
    </div>
  );
}
