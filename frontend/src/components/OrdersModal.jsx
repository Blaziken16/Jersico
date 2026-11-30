import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Package,
  Ban,
  Search,
  RefreshCw,
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle2,
  Box,
  MapPin,
} from 'lucide-react';
import { formatINR, fetchMyOrders, fetchOrderById, cancelOrder, formatErrorMessage } from '../api';

const ORDER_STAGES = [
  { name: 'Placed', label: 'Order Placed', icon: Box },
  { name: 'Confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { name: 'Shipped', label: 'Shipped', icon: Truck },
  { name: 'Out for delivery', label: 'Out for Delivery', icon: MapPin },
  { name: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
];

export default function OrdersModal({
  isOpen,
  onClose,
  onToast,
  googleUser,
  onOpenLogin,
}) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [searchOrderId, setSearchOrderId] = useState('');
  const [isSearchingId, setIsSearchingId] = useState(false);
  const [searchFeedback, setSearchFeedback] = useState(null);

  // Load orders for the current authenticated Google user
  const loadUserOrders = useCallback(async () => {
    setIsLoading(true);
    setSearchFeedback(null);
    try {
      const email = googleUser?.email || '';
      let savedOrderIds = [];
      if (email) {
        const storageKey = `jersico_orders_${email.toLowerCase().trim()}`;
        try {
          savedOrderIds = JSON.parse(localStorage.getItem(storageKey) || '[]');
        } catch {
          savedOrderIds = [];
        }
      }
      try {
        const guestIds = JSON.parse(localStorage.getItem('jersico_guest_orders') || '[]');
        if (Array.isArray(guestIds)) {
          savedOrderIds = [...new Set([...savedOrderIds, ...guestIds])];
        }
      } catch {
        // Ignored
      }

      const data = await fetchMyOrders({
        email: email,
        orderIds: savedOrderIds,
      });
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('[Orders] Failed to load user orders:', err);
      onToast('Could not fetch orders. Please check your network.');
    } finally {
      setIsLoading(false);
    }
  }, [googleUser, onToast]);

  // Trigger auto-fetch whenever the modal opens or the user changes
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      loadUserOrders();
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, loadUserOrders]);

  // Track specific order by ID (e.g. JC1001)
  const handleTrackById = async (e) => {
    if (e) e.preventDefault();
    const cleanId = searchOrderId.trim().toUpperCase();
    if (!cleanId) return;

    setIsSearchingId(true);
    setSearchFeedback(null);
    try {
      const order = await fetchOrderById(cleanId);
      if (order && order.id) {
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === order.id);
          if (exists) {
            return prev.map((o) => (o.id === order.id ? order : o));
          }
          return [order, ...prev];
        });
        setSearchFeedback({
          type: 'success',
          message: `Found Order ${order.id} (${order.status})`,
        });
        setSearchOrderId('');
      } else {
        setSearchFeedback({
          type: 'error',
          message: `Order ${cleanId} was not found. Please verify the ID.`,
        });
      }
    } catch (err) {
      console.error('[Track Order Error]', err);
      setSearchFeedback({
        type: 'error',
        message: formatErrorMessage(err, `Order ${cleanId} not found.`),
      });
    } finally {
      setIsSearchingId(false);
    }
  };

  // Securely cancel order (verified against current authenticated user)
  const handleCancelOrder = async (orderId) => {
    if (!window.confirm(`Are you sure you want to cancel order ${orderId}?`)) return;

    setCancellingId(orderId);
    try {
      await cancelOrder(orderId, {
        email: googleUser?.email,
      });
      onToast(`Order ${orderId} has been cancelled successfully.`);
      await loadUserOrders();
    } catch (err) {
      console.error('[Cancel Order Error]', err);
      onToast(formatErrorMessage(err, 'Could not cancel order.'));
    } finally {
      setCancellingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-2xl sm:rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--line)] bg-[var(--card)]/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
              <Package size={22} />
            </div>
            <div>
              <h2 className="font-anton text-xl sm:text-2xl tracking-wide uppercase">
                My Orders & Live Tracking
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--mut)] flex items-center gap-1.5 mt-0.5">
                <span>Account:</span>
                <span className="font-semibold text-[var(--ink)]">
                  {googleUser?.email || 'Signed-in User'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadUserOrders}
              disabled={isLoading}
              title="Refresh order statuses"
              className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] text-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Refresh orders"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin text-amber-500' : ''} />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] text-[var(--ink)] transition-colors cursor-pointer"
              aria-label="Close orders modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-5">
          {/* Track by Order ID Search Bar */}
          <form onSubmit={handleTrackById} className="space-y-1.5">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mut)]"
                />
                <input
                  type="text"
                  placeholder="Track specific Order ID (e.g. JC1101)..."
                  value={searchOrderId}
                  onChange={(e) => setSearchOrderId(e.target.value)}
                  className="w-full bg-[var(--card)] border border-[var(--line)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)] transition-colors uppercase placeholder:normal-case font-medium"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingId || !searchOrderId.trim()}
                className="px-4 py-2 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-all disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
              >
                {isSearchingId ? (
                  <RefreshCw size={13} className="animate-spin" />
                ) : (
                  <span>Track</span>
                )}
              </button>
            </div>

            {searchFeedback && (
              <p
                className={`text-[11px] font-medium px-2 ${
                  searchFeedback.type === 'success' ? 'text-green-500' : 'text-red-500'
                }`}
              >
                {searchFeedback.message}
              </p>
            )}
          </form>

          {/* Loading Skeleton */}
          {isLoading && orders.length === 0 ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="border border-[var(--line)]/60 rounded-2xl p-4 bg-[var(--card)]/20 animate-pulse space-y-3"
                >
                  <div className="h-5 bg-[var(--line)]/40 rounded w-1/3" />
                  <div className="h-12 bg-[var(--line)]/20 rounded-xl" />
                  <div className="h-4 bg-[var(--line)]/30 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : orders.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--mut)]">
                <span className="font-semibold">
                  {orders.length} Order{orders.length > 1 ? 's' : ''} in your history
                </span>
                <span className="text-[11px]">Real-time live dispatch tracking</span>
              </div>

              {orders.map((o) => {
                const stageNames = ORDER_STAGES.map((s) => s.name);
                const currentStageIdx = stageNames.indexOf(o.status);
                const isCancelled = o.status === 'Cancelled';
                const canCancel = ['Placed', 'Confirmed'].includes(o.status);

                return (
                  <div
                    key={o.id}
                    className="border border-[var(--line)] rounded-2xl p-4 sm:p-5 bg-[var(--card)]/40 hover:border-[var(--line)]/90 transition-all shadow-sm space-y-4"
                  >
                    {/* Top Row: Order ID, Total & Status Badge */}
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-anton text-lg tracking-tight text-[var(--ink)]">
                            {o.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                              isCancelled
                                ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                                : o.status === 'Delivered'
                                ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                : o.status === 'Out for delivery'
                                ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20'
                                : o.status === 'Shipped'
                                ? 'bg-purple-500/10 text-purple-500 border border-purple-500/20'
                                : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                            }`}
                          >
                            {o.status}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--mut)] flex items-center gap-1.5 mt-1">
                          <Clock size={12} />
                          <span>
                            {new Date(o.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="font-anton text-xl tracking-tight text-[var(--ink)]">
                          {formatINR(o.total_amount)}
                        </span>
                        <p className="text-[10px] uppercase font-bold tracking-wider">
                          {o.payment_method === 'prepaid' ? (
                            <span className="text-emerald-500 font-extrabold">Prepaid · FREE Delivery</span>
                          ) : (
                            <span className="text-[var(--mut)]">Cash on Delivery (+₹60)</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Prepaid Verification Notice */}
                    {o.payment_method === 'prepaid' && o.payment_status !== 'paid' && !isCancelled && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-500 flex items-start gap-2.5">
                        <Clock size={16} className="shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block">Awaiting Executive Verification Call</span>
                          <span className="text-[11px] text-[var(--mut)] block mt-0.5 leading-snug">
                            Our executive will call your phone within 24 hours to confirm your jersey sizes, customization, and delivery address before sending the official WhatsApp invoice & QR code.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Interactive Live Tracking Stepper */}
                    {!isCancelled ? (
                      <div className="py-2 px-1">
                        <div className="relative">
                          {/* Connecting Bar */}
                          <div className="absolute top-4 left-4 right-4 h-1 bg-[var(--line)] -translate-y-1/2 z-0 rounded-full" />
                          <div
                            className="absolute top-4 left-4 h-1 bg-green-600 -translate-y-1/2 z-0 rounded-full transition-all duration-500"
                            style={{
                              width:
                                currentStageIdx <= 0
                                  ? '0%'
                                  : `${(currentStageIdx / (ORDER_STAGES.length - 1)) * 100}%`,
                            }}
                          />

                          {/* Stage Nodes */}
                          <div className="relative z-10 flex items-center justify-between">
                            {ORDER_STAGES.map((stage, idx) => {
                              const isCompleted = idx < currentStageIdx;
                              const isCurrent = idx === currentStageIdx;
                              const IconComponent = stage.icon;

                              return (
                                <div
                                  key={stage.name}
                                  className="flex flex-col items-center group"
                                >
                                  <div
                                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                                      isCompleted
                                        ? 'bg-green-600 border-green-600 text-white shadow-sm'
                                        : isCurrent
                                        ? 'bg-[var(--ink)] border-[var(--ink)] text-[var(--bg)] ring-4 ring-[var(--ink)]/20 animate-pulse'
                                        : 'bg-[var(--card)] border-[var(--line)] text-[var(--mut)]'
                                    }`}
                                  >
                                    <IconComponent size={13} />
                                  </div>
                                  <span
                                    className={`text-[9px] sm:text-[10px] mt-1.5 text-center leading-tight max-w-[64px] ${
                                      isCurrent
                                        ? 'text-[var(--ink)] font-bold'
                                        : isCompleted
                                        ? 'text-green-600 font-semibold'
                                        : 'text-[var(--mut)]'
                                    }`}
                                  >
                                    {stage.name}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold">
                        <Ban size={15} />
                        <span>Order was cancelled. Items were returned to inventory.</span>
                      </div>
                    )}

                    {/* Items Summary */}
                    <div className="text-xs text-[var(--ink)] border-t border-b border-[var(--line)]/60 py-2.5 space-y-1.5">
                      {o.items?.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center">
                          <span className="font-medium">
                            {item.product_title} ·{' '}
                            <span className="font-bold text-amber-500">Size {item.size}</span> ×{' '}
                            {item.quantity}
                          </span>
                          <span className="font-semibold text-[var(--mut)]">
                            {formatINR(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Delivery Destination */}
                    <div className="text-xs text-[var(--mut)] flex items-start gap-1.5">
                      <MapPin size={13} className="text-[var(--ink)] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-[var(--ink)]">Deliver to: </span>
                        <span>
                          {o.customer_name} · {o.address}
                        </span>
                      </div>
                    </div>

                    {/* Cancel Order Action */}
                    {canCancel && (
                      <div className="pt-1 flex justify-end">
                        <button
                          onClick={() => handleCancelOrder(o.id)}
                          disabled={cancellingId === o.id}
                          className="px-3.5 py-1.5 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {cancellingId === o.id ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 px-4 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[var(--card)] border border-[var(--line)] flex items-center justify-center mx-auto text-[var(--mut)] opacity-60">
                <ShoppingBag size={28} />
              </div>
              <div>
                <h3 className="font-anton text-lg uppercase text-[var(--ink)]">
                  {googleUser ? 'No Orders Found' : 'Sign In to View Orders'}
                </h3>
                <p className="text-xs text-[var(--mut)] max-w-sm mx-auto mt-1">
                  {googleUser ? (
                    <>
                      You haven't placed any match kit orders yet under{' '}
                      <span className="font-semibold text-[var(--ink)]">
                        {googleUser.email}
                      </span>
                      .
                    </>
                  ) : (
                    'Connect your Google account to view past kit purchases and real-time live dispatch tracking.'
                  )}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {!googleUser && onOpenLogin && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenLogin();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--bg)] text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-all cursor-pointer shadow-sm"
                  >
                    Sign In with Google
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--card)] text-xs font-bold uppercase tracking-wider hover:border-[var(--ink)] transition-all cursor-pointer"
                >
                  Browse Match Kits
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
