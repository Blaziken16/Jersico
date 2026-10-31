import React, { useState, useEffect, useCallback } from 'react';
import { X, Package, Ban } from 'lucide-react';
import { formatINR, fetchMyOrders, cancelOrder } from '../api';

const ORDER_STAGES = ['Placed', 'Confirmed', 'Shipped', 'Out for delivery', 'Delivered'];

export default function OrdersModal({
  isOpen,
  onClose,
  initialPhone = '',
  onToast,
}) {
  const [phone, setPhone] = useState(() => localStorage.getItem('jersico_customer_phone') || initialPhone);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const handleSearch = useCallback(async (phoneToSearch) => {
    const target = phoneToSearch || phone;
    const cleanPhone = (target || '').replace(/\D/g, '');
    if (cleanPhone.length < 10) return;

    setIsLoading(true);
    try {
      const data = await fetchMyOrders(cleanPhone);
      setOrders(data);
      localStorage.setItem('jersico_customer_phone', cleanPhone);
    } catch (err) {
      console.error(err);
      onToast('Failed to fetch orders. Please check connection.');
    } finally {
      setIsLoading(false);
    }
  }, [phone, onToast]);

  useEffect(() => {
    if (!isOpen) return;
    const savedPhone = localStorage.getItem('jersico_customer_phone') || initialPhone;
    if (savedPhone) {
      const timer = setTimeout(() => {
        handleSearch(savedPhone);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialPhone, handleSearch]);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancellingId(orderId);
    try {
      await cancelOrder(orderId, phone);
      onToast('Order cancelled successfully.');
      // Refresh orders
      handleSearch(phone);
    } catch (err) {
      console.error(err);
      onToast(err.response?.data?.detail || 'Could not cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--line)]">
          <div className="flex items-center gap-2">
            <Package size={20} />
            <h2 className="font-anton text-2xl uppercase tracking-wider">My Orders & Tracking</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:bg-[var(--card)] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 flex-1 overflow-y-auto space-y-6">
          {/* Phone Lookup Input */}
          <div className="flex gap-2">
            <input
              type="tel"
              placeholder="Enter 10-digit phone used at checkout"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1 bg-[var(--card)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            />
            <button
              onClick={() => handleSearch()}
              disabled={isLoading}
              className="px-5 py-2.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Searching...' : 'View Orders'}
            </button>
          </div>

          {/* Orders List */}
          {orders.length > 0 ? (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[var(--mut)]">
                {orders.length} order{orders.length > 1 ? 's' : ''} found (newest first)
              </p>

              {orders.map((o) => {
                const currentStageIdx = ORDER_STAGES.indexOf(o.status);
                const isCancelled = o.status === 'Cancelled';
                const canCancel = ['Placed', 'Confirmed'].includes(o.status);

                return (
                  <div
                    key={o.id}
                    className="border border-[var(--line)] rounded-xl p-4 bg-[var(--card)]/30 space-y-3"
                  >
                    {/* Top Row: Order ID, Total & Status */}
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-anton text-lg tracking-tight text-[var(--ink)]">
                            {o.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                              isCancelled
                                ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                                : o.status === 'Delivered'
                                ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                            }`}
                          >
                            {o.status}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--mut)] mt-0.5">
                          {new Date(o.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>

                      <span className="font-anton text-lg tracking-tight">
                        {formatINR(o.total_amount)}
                      </span>
                    </div>

                    {/* Items Summary */}
                    <div className="text-xs text-[var(--ink)] border-t border-b border-[var(--line)]/60 py-2.5 space-y-1">
                      {o.items?.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {item.product_title} (Size <span className="font-bold">{item.size}</span>) × {item.quantity}
                          </span>
                          <span className="font-semibold text-[var(--mut)]">
                            {formatINR(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Delivery Address */}
                    <div className="text-xs text-[var(--mut)]">
                      <span className="font-semibold text-[var(--ink)]">Deliver to: </span>
                      {o.customer_name} · {o.address} (Ph: {o.phone})
                    </div>

                    {/* Interactive Order Status Timeline */}
                    {!isCancelled ? (
                      <div className="pt-2">
                        <div className="flex items-center justify-between relative">
                          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[var(--line)] -translate-y-1/2 z-0" />
                          {ORDER_STAGES.map((stage, idx) => {
                            const isDone = idx <= currentStageIdx;
                            return (
                              <div
                                key={stage}
                                className="relative z-10 flex flex-col items-center"
                              >
                                <div
                                  className={`w-4 h-4 rounded-full border-2 transition-colors ${
                                    isDone
                                      ? 'bg-green-600 border-green-600'
                                      : 'bg-[var(--bg)] border-[var(--line)]'
                                  }`}
                                />
                                <span
                                  className={`text-[9px] mt-1 text-center font-medium max-w-[60px] leading-tight ${
                                    isDone ? 'text-[var(--ink)] font-bold' : 'text-[var(--mut)]'
                                  }`}
                                >
                                  {stage}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-red-500 font-semibold pt-1">
                        <Ban size={14} />
                        <span>This order was cancelled.</span>
                      </div>
                    )}

                    {/* Cancel Order Action */}
                    {canCancel && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => handleCancelOrder(o.id)}
                          disabled={cancellingId === o.id}
                          className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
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
            <div className="text-center py-12 text-[var(--mut)]">
              <Package size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-xs font-medium">Enter your 10-digit mobile number above to view all past orders and live tracking.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
