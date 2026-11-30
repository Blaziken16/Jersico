import React, { useState } from 'react';
import { X, Plus, Minus, ShoppingBag, ShieldCheck, Tag, Sparkles, Check, CheckCircle2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { formatINR, getImageUrl, DEFAULT_JERSEY_FALLBACK, validateCoupon, formatErrorMessage } from '../api';
import { calculateBundleDiscount } from '../utils/bundleOffers';

export default function CartDrawer({
  isOpen,
  onClose,
  cart = [],
  onUpdateQty,
  onCheckout,
  isPlacingOrder,
  googleUser,
  onOpenLogin,
  onOpenOffersModal,
}) {
  const [customerName, setCustomerName] = useState(() => googleUser?.name || '');
  const [prevGoogleName, setPrevGoogleName] = useState(googleUser?.name);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [formError, setFormError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('prepaid'); // 'prepaid' | 'cod'
  const [showPrepaidRoadmap, setShowPrepaidRoadmap] = useState(false);

  // Coupon State
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponFeedback, setCouponFeedback] = useState(null); // { type: 'success' | 'error', message: string }
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  if (googleUser?.name !== prevGoogleName) {
    setPrevGoogleName(googleUser?.name);
    if (!customerName && googleUser?.name) {
      setCustomerName(googleUser.name);
    }
  }

  // Calculations
  const grossSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const totalJerseyCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const bundleInfo = calculateBundleDiscount(totalJerseyCount);
  const bundleDiscount = bundleInfo.discount;

  // Live authoritative derivation of coupon discount
  const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

  let couponDiscount = 0;
  if (appliedCoupon && grossSubtotal > 0) {
    const netAmount = Math.max(0, grossSubtotal - bundleDiscount);
    if (appliedCoupon.discount_type === 'flat') {
      couponDiscount = Math.min(appliedCoupon.discount_value, netAmount);
    } else if (appliedCoupon.discount_type === 'percent') {
      couponDiscount = Math.min(grossSubtotal * (appliedCoupon.discount_value / 100), netAmount);
    }
    couponDiscount = round2(couponDiscount);
  }

  const deliveryFee = paymentMethod === 'cod' ? 60 : 0;
  const finalTotalAmount = Math.max(0, round2(grossSubtotal - bundleDiscount - couponDiscount + deliveryFee));

  // Handle Apply Coupon
  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const cleanCode = couponCodeInput.trim().toUpperCase();
    if (!cleanCode) return;

    setIsValidatingCoupon(true);
    setCouponFeedback(null);

    try {
      const res = await validateCoupon({
        code: cleanCode,
        subtotal: grossSubtotal,
        bundle_discount: bundleDiscount,
        user_email: googleUser?.email || '',
      });

      if (res.valid) {
        setAppliedCoupon({
          code: res.code,
          discount_type: res.discount_type,
          discount_value: res.discount_value,
          discount_amount: res.discount_amount,
          description: res.description,
        });
        setCouponFeedback({ type: 'success', message: res.message });
        setCouponCodeInput('');
      } else {
        setCouponFeedback({ type: 'error', message: res.message });
      }
    } catch (err) {
      setCouponFeedback({
        type: 'error',
        message: formatErrorMessage(err, 'Failed to validate coupon. Try again.'),
      });
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponFeedback(null);
    setCouponCodeInput('');
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanPincode = pincode.replace(/\D/g, '');

    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter your delivery street address / house details (at least 5 characters).');
      return;
    }
    // Indian Postal PIN Code validation: exactly 6 digits, does not start with 0
    if (!/^[1-9][0-9]{5}$/.test(cleanPincode)) {
      setFormError('Please enter a valid 6-digit Indian PIN code (e.g. 110001, 560001).');
      return;
    }

    if (!googleUser?.email) {
      setFormError('Google sign-in is required to place an order. Please sign in with your Google account below.');
      if (onOpenLogin) {
        onOpenLogin('Please sign in with your Google account to confirm your delivery address and complete checkout.');
      }
      return;
    }

    if (!cart || cart.length === 0) {
      setFormError('Your cart is empty.');
      return;
    }

    // Validate stock per individual item and aggregated total across multiple size variants of same product
    const productAggregates = {};
    for (const item of cart) {
      const pid = item.product?.id;
      const title = item.product?.title || 'Jersey';
      const available = typeof item.product?.stock === 'number' ? item.product.stock : 50;
      productAggregates[pid] = (productAggregates[pid] || 0) + item.qty;

      if (available <= 0) {
        setFormError(`"${title}" is out of stock. Please remove it from your cart.`);
        return;
      }
      if (item.qty > available) {
        setFormError(`Only ${available} unit(s) available for "${title}". Please reduce your item quantity.`);
        return;
      }
    }

    for (const item of cart) {
      const pid = item.product?.id;
      const title = item.product?.title || 'Jersey';
      const available = typeof item.product?.stock === 'number' ? item.product.stock : 50;
      if (productAggregates[pid] > available) {
        setFormError(`Total requested for "${title}" across sizes (${productAggregates[pid]}) exceeds available stock (${available}). Please adjust quantities.`);
        return;
      }
    }

    setFormError('');
    onCheckout({
      customer_name: customerName.trim(),
      phone: cleanPhone,
      address: `${address.trim()} · PIN: ${cleanPincode}`,
      user_email: googleUser?.email || '',
      coupon_code: appliedCoupon?.code || null,
      payment_method: paymentMethod,
      items: cart.map((i) => ({
        product_id: Number(i.product.id),
        size: String(i.size).trim(),
        quantity: Math.max(1, parseInt(i.qty, 10) || 1),
      })),
    });
  };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Slide-out Drawer */}
      <aside
        className={`fixed top-0 right-0 bottom-0 w-full max-w-md bg-[var(--bg)] text-[var(--ink)] z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--line)]">
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} />
            <h2 className="font-anton text-2xl uppercase tracking-wider">Cart</h2>
            <span className="text-xs bg-[var(--card)] border border-[var(--line)] px-2 py-0.5 rounded-full font-bold">
              {totalJerseyCount} {totalJerseyCount === 1 ? 'kit' : 'kits'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X size={16} />
          </button>
        </div>

        {/* Dynamic Bundle Offer Banner during Checkout */}
        {cart.length > 0 && (
          <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-yellow-500/15 border-b border-amber-500/30 p-3 sm:p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-500">
                <Sparkles size={14} className="shrink-0" />
                <span>
                  {bundleDiscount > 0
                    ? `🎉 ${bundleInfo.tierName} Applied!`
                    : 'Matchday Bundle Offer Active'}
                </span>
              </div>
              {onOpenOffersModal && (
                <button
                  type="button"
                  onClick={onOpenOffersModal}
                  className="text-[10px] uppercase font-extrabold text-[var(--mut)] hover:text-[var(--ink)] underline cursor-pointer"
                >
                  View Tiers
                </button>
              )}
            </div>

            <p className="text-[11px] text-[var(--mut)] leading-tight">
              {bundleInfo.neededForNext > 0 ? (
                <>
                  Add <strong className="text-[var(--ink)]">{bundleInfo.neededForNext} more jersey</strong> to unlock{' '}
                  <strong className="text-green-500 font-bold">{formatINR(bundleInfo.nextTier.discount)} OFF</strong>!
                </>
              ) : (
                <span className="text-green-500 font-semibold">
                  Maximum bundle savings unlocked! You saved {formatINR(bundleDiscount)} on this order.
                </span>
              )}
            </p>

            {/* Micro Tier Progress Bar */}
            <div className="w-full bg-[var(--line)]/50 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-amber-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${bundleInfo.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {cart.length > 0 ? (
            cart.map((item, idx) => {
              const imgUrl = getImageUrl(item.product.thumbnail || item.product.images?.[0]);
              return (
                <div
                  key={`${item.product.id}-${item.size}-${idx}`}
                  className="flex gap-3.5 pb-3.5 border-b border-[var(--line)]/60 items-center"
                >
                  <img
                    src={imgUrl}
                    alt={item.product.title}
                    className="w-16 h-20 object-contain bg-[#eee] dark:bg-[#222] rounded-xl p-1"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
                    }}
                  />
                  <div className="flex-1">
                    <h4 className="font-bold text-sm text-[var(--ink)] line-clamp-1">
                      {item.product.title}
                    </h4>
                    <p className="text-xs text-[var(--mut)] mb-2">
                      Size: <span className="font-bold text-[var(--ink)]">{item.size}</span> · {formatINR(item.product.price)}
                    </p>

                    {/* Quantity controls */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onUpdateQty(idx, -1)}
                        className="w-6 h-6 rounded-lg border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] text-xs font-bold cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-bold w-6 text-center">{item.qty}</span>
                      <button
                        onClick={() => onUpdateQty(idx, 1)}
                        className="w-6 h-6 rounded-lg border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] text-xs font-bold cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-anton text-sm tracking-tight">
                      {formatINR(item.product.price * item.qty)}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[var(--mut)]">
              <ShoppingBag size={40} className="mb-2 opacity-30" />
              <p className="font-semibold text-sm">Your cart is empty.</p>
              <p className="text-xs mt-1">Add items from the store to see them here.</p>
            </div>
          )}
        </div>

        {/* Drawer Footer & Checkout Form */}
        {cart.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-[var(--line)] bg-[var(--card)]/40 space-y-4 max-h-[58vh] overflow-y-auto">
            {/* Promo Coupon Code Section */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1">
                <Tag size={12} className="text-amber-500" />
                <span>Apply Promo Coupon</span>
              </label>

              {appliedCoupon ? (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-green-500/10 border border-green-500/30 text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-green-500 shrink-0" />
                    <div>
                      <span className="font-bold text-green-500 tracking-wider">
                        {appliedCoupon.code}
                      </span>
                      <span className="text-[11px] text-[var(--mut)] ml-2">
                        (-{formatINR(appliedCoupon.discount_amount)})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-xs font-bold text-red-500 hover:text-red-400 cursor-pointer px-2 py-0.5 rounded hover:bg-red-500/10 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter coupon code (e.g. GOAT50)"
                    value={couponCodeInput}
                    onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                    className="flex-1 bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3 py-1.5 text-xs uppercase placeholder:normal-case font-mono outline-none focus:border-[var(--ink)]"
                  />
                  <button
                    type="submit"
                    disabled={isValidatingCoupon || !couponCodeInput.trim()}
                    className="px-4 py-1.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
                  >
                    {isValidatingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </form>
              )}

              {couponFeedback && (
                <p
                  className={`text-[11px] font-medium flex items-center gap-1 ${
                    couponFeedback.type === 'success' ? 'text-green-500' : 'text-red-500'
                  }`}
                >
                  {couponFeedback.type === 'success' ? (
                    <Check size={12} />
                  ) : (
                    <AlertCircle size={12} />
                  )}
                  <span>{couponFeedback.message}</span>
                </p>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--line)]/60 text-xs">
              <div className="flex justify-between items-center text-[var(--mut)]">
                <span>Items Subtotal</span>
                <span>{formatINR(grossSubtotal)}</span>
              </div>

              {bundleDiscount > 0 && (
                <div className="flex justify-between items-center text-green-500 font-semibold">
                  <span className="flex items-center gap-1">
                    <Sparkles size={12} />
                    <span>Bundle Discount ({bundleInfo.tierName})</span>
                  </span>
                  <span>-{formatINR(bundleDiscount)}</span>
                </div>
              )}

              {couponDiscount > 0 && (
                <div className="flex justify-between items-center text-green-500 font-semibold">
                  <span className="flex items-center gap-1">
                    <Tag size={12} />
                    <span>Coupon ({appliedCoupon.code})</span>
                  </span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-[var(--mut)]">
                <span>Delivery & Handling</span>
                {paymentMethod === 'prepaid' ? (
                  <span className="text-emerald-500 font-bold flex items-center gap-1">
                    <Check size={12} />
                    <span>FREE Delivery (Save ₹60)</span>
                  </span>
                ) : (
                  <span className="text-amber-500 font-semibold">+₹60 (COD Fee)</span>
                )}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-[var(--line)] text-sm font-bold">
                <span className="uppercase text-xs tracking-wider text-[var(--mut)]">Total Payable</span>
                <span className="font-anton text-2xl tracking-tight text-[var(--ink)]">
                  {formatINR(finalTotalAmount)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2 pt-2 border-t border-[var(--line)]/60">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                <span>Select Payment Method</span>
                <span className="text-emerald-500 font-semibold text-[10px]">
                  {paymentMethod === 'prepaid' ? 'Save ₹60 with Prepaid' : '₹60 COD handling fee'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {/* Method 1: Prepaid Concierge */}
                <div
                  onClick={() => setPaymentMethod('prepaid')}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    paymentMethod === 'prepaid'
                      ? 'border-emerald-500 bg-emerald-500/10 shadow-sm'
                      : 'border-[var(--line)] hover:border-[var(--ink)]/40 bg-[var(--bg)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 border-emerald-500">
                        {paymentMethod === 'prepaid' && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-[var(--ink)]">Prepaid (WhatsApp Concierge)</span>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-500 font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                            FREE Delivery (Save ₹60)
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--mut)] mt-0.5 leading-snug">
                          Verified agent call within 24h · Pay via secure QR on WhatsApp before dispatch.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Trust Callout */}
                  <div className="mt-2.5 pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[11px]">
                    <span className="text-emerald-500 font-semibold flex items-center gap-1">
                      <ShieldCheck size={13} />
                      <span>₹0 charged online today</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowPrepaidRoadmap(!showPrepaidRoadmap);
                      }}
                      className="text-[10px] uppercase font-bold text-[var(--mut)] hover:text-[var(--ink)] underline cursor-pointer flex items-center gap-0.5"
                    >
                      <span>{showPrepaidRoadmap ? 'Hide Process' : 'How It Works'}</span>
                      {showPrepaidRoadmap ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                    </button>
                  </div>

                  {/* 4-Step Verification Roadmap Accordion */}
                  {showPrepaidRoadmap && (
                    <div className="mt-2.5 p-2.5 rounded-lg bg-[var(--card)] border border-emerald-500/20 space-y-2 text-[11px]">
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-black font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                        <div>
                          <strong className="text-[var(--ink)]">Reserve Your Kit (₹0 Now):</strong>
                          <span className="text-[var(--mut)] block">Your order is placed without taking any money online. Stock is locked for you.</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-black font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                        <div>
                          <strong className="text-[var(--ink)]">Executive Call (within 24h):</strong>
                          <span className="text-[var(--mut)] block">A senior representative calls your phone to verify jersey size, badges, and address.</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-black font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                        <div>
                          <strong className="text-[var(--ink)]">Official WhatsApp Invoice & QR:</strong>
                          <span className="text-[var(--mut)] block">Receive an official branded tax invoice and secure UPI QR code on WhatsApp.</span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-black font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">4</span>
                        <div>
                          <strong className="text-[var(--ink)]">Priority Express Dispatch:</strong>
                          <span className="text-[var(--mut)] block">Kit dispatched with express courier. You enjoy 100% FREE delivery (saved ₹60).</span>
                        </div>
                      </div>
                      <div className="pt-1.5 border-t border-[var(--line)]/60 text-[10px] text-[var(--mut)] flex items-center gap-1.5 font-medium">
                        <ShieldCheck size={12} className="text-emerald-500 shrink-0" />
                        <span>Voice-First Guarantee: Never pay any QR without speaking to our verified agent first.</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Method 2: Cash on Delivery */}
                <div
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-amber-500 bg-amber-500/10 shadow-sm'
                      : 'border-[var(--line)] hover:border-[var(--ink)]/40 bg-[var(--bg)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 border-amber-500">
                        {paymentMethod === 'cod' && <div className="w-2 h-2 rounded-full bg-amber-500" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-[var(--ink)]">Cash on Delivery (COD)</span>
                          <span className="text-[10px] bg-amber-500/20 text-amber-500 font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                            +₹60 Handling Fee
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--mut)] mt-0.5 leading-snug">
                          Pay in cash to the delivery courier agent at your doorstep upon parcel arrival.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Details Form */}
            <form onSubmit={handlePlaceOrder} className="space-y-2.5 pt-2 border-t border-[var(--line)]/60">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                <div className="flex items-center gap-1">
                  <ShieldCheck size={13} className="text-green-500" />
                  <span>{paymentMethod === 'prepaid' ? 'Delivery & Contact Details' : 'Cash on Delivery Details'}</span>
                </div>
                {googleUser?.email && (
                  <span className="text-[10px] lowercase text-[var(--mut)] truncate max-w-[180px]">
                    {googleUser.email}
                  </span>
                )}
              </div>

              <input
                type="text"
                placeholder="Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                maxLength={80}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
              />

              <input
                type="tel"
                placeholder="10-digit Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={15}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
              />

              <textarea
                placeholder="Delivery Address (House no, Street, Area, City)"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={250}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)] resize-none"
              />

              <input
                type="text"
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                placeholder="6-digit Indian PIN Code (e.g. 560001)"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)] font-mono"
              />

              {formError && (
                <p className="text-xs text-red-500 font-semibold">{formError}</p>
              )}

              {!googleUser ? (
                <div className="space-y-2 pt-1">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 flex items-start gap-2.5">
                    <ShieldCheck size={16} className="shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Google Verification Required</span>
                      <span className="text-[var(--mut)] text-[11px] leading-tight block mt-0.5">
                        Sign in with Google is mandatory to verify delivery address and confirm your kit reservation.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenLogin) {
                        onOpenLogin('Please sign in with your Google account to confirm your delivery address and complete checkout.');
                      }
                    }}
                    className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Sign in with Google to Checkout</span>
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isPlacingOrder}
                  className="w-full py-3 bg-[var(--ink)] text-[var(--bg)] rounded-xl font-bold text-xs uppercase tracking-wider hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isPlacingOrder ? (
                    'Placing Order...'
                  ) : paymentMethod === 'prepaid' ? (
                    `Reserve Order · Pay after Call (${formatINR(finalTotalAmount)})`
                  ) : (
                    `Place COD Order (${formatINR(finalTotalAmount)})`
                  )}
                </button>
              )}
            </form>
          </div>
        )}
      </aside>
    </>
  );
}
