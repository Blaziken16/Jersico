import React, { useState } from 'react';
import { X, Plus, Minus, ShoppingBag, ShieldCheck } from 'lucide-react';
import { formatINR, getImageUrl, DEFAULT_JERSEY_FALLBACK } from '../api';

export default function CartDrawer({
  isOpen,
  onClose,
  cart = [],
  onUpdateQty,
  onCheckout,
  isPlacingOrder,
  googleUser,
  onOpenLogin,
}) {
  const [customerName, setCustomerName] = useState(() => googleUser?.name || '');
  const [prevGoogleName, setPrevGoogleName] = useState(googleUser?.name);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [formError, setFormError] = useState('');

  if (googleUser?.name !== prevGoogleName) {
    setPrevGoogleName(googleUser?.name);
    if (!customerName && googleUser?.name) {
      setCustomerName(googleUser.name);
    }
  }

  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);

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
        <div className="flex items-center justify-between p-5 border-b border-[var(--line)]">
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} />
            <h2 className="font-anton text-2xl uppercase tracking-wider">Cart</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length > 0 ? (
            cart.map((item, idx) => {
              const imgUrl = getImageUrl(item.product.thumbnail || item.product.images?.[0]);
              return (
                <div
                  key={`${item.product.id}-${item.size}-${idx}`}
                  className="flex gap-3.5 pb-4 border-b border-[var(--line)]/60 items-center"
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
                        className="w-6 h-6 rounded-lg border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] text-xs font-bold"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-bold w-6 text-center">{item.qty}</span>
                      <button
                        onClick={() => onUpdateQty(idx, 1)}
                        className="w-6 h-6 rounded-lg border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] text-xs font-bold"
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
          <div className="p-5 border-t border-[var(--line)] bg-[var(--card)]/40 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs uppercase font-bold tracking-wider text-[var(--mut)]">
                Order Total
              </span>
              <span className="font-anton text-2xl tracking-tight text-[var(--ink)]">
                {formatINR(totalAmount)}
              </span>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                <div className="flex items-center gap-1">
                  <ShieldCheck size={13} className="text-green-500" />
                  <span>Cash on Delivery</span>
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

              {!googleUser && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-500 flex items-center justify-between">
                  <span>Sign in to link orders to your account</span>
                  {onOpenLogin && (
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="font-bold underline hover:opacity-80 cursor-pointer"
                    >
                      Sign In
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isPlacingOrder}
                className="w-full py-3 bg-[var(--ink)] text-[var(--bg)] rounded-xl font-bold text-xs uppercase tracking-wider hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {isPlacingOrder ? 'Placing Order...' : 'Place Order (Cash on delivery)'}
              </button>
            </form>
          </div>
        )}
      </aside>
    </>
  );
}
