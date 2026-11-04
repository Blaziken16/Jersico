import React from 'react';
import { X, Sparkles, CheckCircle2, ShieldCheck, Tag, ArrowRight } from 'lucide-react';
import { BUNDLE_TIERS } from '../utils/bundleOffers';
import { formatINR } from '../api';

export default function BundleOffersModal({ isOpen, onClose, onShopNow }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--line)] bg-[var(--card)]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="font-anton text-xl sm:text-2xl uppercase tracking-wider">
                Bundle Offers & Savings
              </h2>
              <p className="text-xs text-[var(--mut)]">
                Buy more match kits together and unlock progressive instant rupee discounts!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-6">
          {/* Tier Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {BUNDLE_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-4 flex flex-col justify-between hover:border-amber-500/50 transition-all shadow-xs relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 bg-amber-500 text-black text-[9px] font-black uppercase px-2 py-0.5 rounded-bl-lg tracking-wider">
                  {tier.badge}
                </div>
                <div className="space-y-2 pt-1">
                  <h3 className="font-bold text-sm text-[var(--ink)]">{tier.title}</h3>
                  <div className="text-xl font-anton text-amber-500">
                    {formatINR(tier.discount)} OFF
                  </div>
                  <p className="text-[11px] text-[var(--mut)] leading-relaxed">
                    {tier.description}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[var(--line)]/60 text-[10px] text-green-500 font-bold flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Auto-applied in cart</span>
                </div>
              </div>
            ))}
          </div>

          {/* The Mathematics Breakdown Table */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
              <Tag size={13} className="text-amber-500" />
              <span>The Maths: How Much Do You Actually Save?</span>
            </h4>

            <div className="border border-[var(--line)] rounded-2xl overflow-hidden bg-[var(--card)]/30 text-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--card)] border-b border-[var(--line)] text-[11px] text-[var(--mut)] uppercase font-semibold">
                      <th className="p-2.5 sm:p-3">Kits In Cart</th>
                      <th className="p-2.5 sm:p-3">Regular Price</th>
                      <th className="p-2.5 sm:p-3">Bundle Discount</th>
                      <th className="p-2.5 sm:p-3 font-bold text-[var(--ink)]">You Pay</th>
                      <th className="p-2.5 sm:p-3 text-right">Effective / Kit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]/50">
                    <tr className="hover:bg-[var(--card)]/40 transition-colors">
                      <td className="p-2.5 sm:p-3 font-medium">1 Jersey</td>
                      <td className="p-2.5 sm:p-3 text-[var(--mut)]">₹459</td>
                      <td className="p-2.5 sm:p-3 text-[var(--mut)]">₹0</td>
                      <td className="p-2.5 sm:p-3 font-bold">₹459</td>
                      <td className="p-2.5 sm:p-3 text-right font-medium">₹459</td>
                    </tr>
                    <tr className="bg-amber-500/5 hover:bg-amber-500/10 transition-colors">
                      <td className="p-2.5 sm:p-3 font-bold text-amber-500">2 Jerseys (Duo)</td>
                      <td className="p-2.5 sm:p-3 text-[var(--mut)] line-through">₹918</td>
                      <td className="p-2.5 sm:p-3 font-bold text-green-500">-₹100</td>
                      <td className="p-2.5 sm:p-3 font-anton text-base text-[var(--ink)]">₹818</td>
                      <td className="p-2.5 sm:p-3 text-right font-bold text-green-500">
                        ₹409 <span className="text-[10px] font-normal">(11% off)</span>
                      </td>
                    </tr>
                    <tr className="bg-amber-500/10 hover:bg-amber-500/15 transition-colors">
                      <td className="p-2.5 sm:p-3 font-bold text-amber-500">3 Jerseys (Trio)</td>
                      <td className="p-2.5 sm:p-3 text-[var(--mut)] line-through">₹1,377</td>
                      <td className="p-2.5 sm:p-3 font-bold text-green-500">-₹200</td>
                      <td className="p-2.5 sm:p-3 font-anton text-base text-[var(--ink)]">₹1,177</td>
                      <td className="p-2.5 sm:p-3 text-right font-bold text-green-500">
                        ₹392 <span className="text-[10px] font-normal">(15% off)</span>
                      </td>
                    </tr>
                    <tr className="bg-amber-500/15 hover:bg-amber-500/20 transition-colors">
                      <td className="p-2.5 sm:p-3 font-bold text-amber-500">4+ Jerseys (Team)</td>
                      <td className="p-2.5 sm:p-3 text-[var(--mut)] line-through">₹1,836</td>
                      <td className="p-2.5 sm:p-3 font-bold text-green-500">-₹300</td>
                      <td className="p-2.5 sm:p-3 font-anton text-base text-[var(--ink)]">₹1,536</td>
                      <td className="p-2.5 sm:p-3 text-right font-bold text-green-500">
                        ₹384 <span className="text-[10px] font-normal">(16% off)</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Guarantees */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[var(--mut)]">
            <div className="flex items-start gap-2 bg-[var(--card)]/50 p-3 rounded-xl border border-[var(--line)]/50">
              <CheckCircle2 size={16} className="text-green-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-[var(--ink)] block">Mix & Match Allowed</strong>
                <span>Combine any teams (Real Madrid, Barca, Arsenal, etc.), sizes (S-XL), or sleeve types.</span>
              </div>
            </div>
            <div className="flex items-start gap-2 bg-[var(--card)]/50 p-3 rounded-xl border border-[var(--line)]/50">
              <ShieldCheck size={16} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-[var(--ink)] block">Coupon Stackable</strong>
                <span>You can still enter and redeem active promo coupon codes on top of bundle savings.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--line)] bg-[var(--card)]/40 flex justify-between items-center gap-3">
          <span className="text-xs text-[var(--mut)]">
            Discounts auto-calculate live in your cart.
          </span>
          <button
            onClick={() => {
              onClose();
              if (onShopNow) onShopNow();
            }}
            className="px-5 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--bg)] font-bold text-xs uppercase tracking-wider hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer shadow"
          >
            <span>Explore Kits</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
