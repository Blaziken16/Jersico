import React, { useState, useEffect } from 'react';
import { ShoppingBag, Package, Sun, Moon, Search, LogOut, ShieldCheck } from 'lucide-react';

export default function Navbar({
  cartCount,
  onOpenCart,
  onOpenOrders,
  currentView,
  onNavigate,
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  googleUser,
  onGoogleLogout,
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20 || currentView === 'admin');
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView]);

  const isSolid = isScrolled || currentView === 'admin';

  return (
    <nav
      className={`fixed left-0 right-0 top-0 z-50 flex items-center justify-between gap-3 px-4 sm:px-8 transition-all duration-300 ${
        isSolid
          ? 'bg-[var(--bg)] text-[var(--ink)] border-b border-[var(--line)] py-3 shadow-md'
          : 'bg-black/60 backdrop-blur-md text-white border-b border-white/10 py-3.5'
      }`}
    >
      {/* Brand Logo */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          onClick={() => onNavigate('home')}
          className="font-anton uppercase tracking-wider text-xl sm:text-2xl hover:opacity-85 transition-opacity"
        >
          JERSICO
        </button>
      </div>

      {/* Global Top Search Bar */}
      {currentView !== 'admin' && (
        <div className="flex-1 max-w-md mx-2 sm:mx-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit?.();
            }}
            className="relative"
          >
            <Search
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                isSolid ? 'text-[var(--mut)]' : 'text-white/60'
              }`}
              size={15}
            />
            <input
              type="text"
              placeholder="Search jerseys (e.g. Manchester United, Barcelona)..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className={`w-full text-xs rounded-xl pl-9 pr-4 py-2 outline-none transition-all ${
                isSolid
                  ? 'bg-[var(--card)] border border-[var(--line)] text-[var(--ink)] focus:border-[var(--ink)]'
                  : 'bg-white/15 border border-white/25 text-white placeholder-white/70 focus:bg-white/25 focus:border-white/50'
              }`}
            />
          </form>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Dark / Light Mode Toggle Button */}
        <button
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${
            isSolid
              ? 'border-[var(--line)] hover:bg-[var(--card)] text-[var(--ink)]'
              : 'border-white/30 bg-black/30 hover:bg-white/20 text-white'
          }`}
        >
          {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
        </button>

        {/* My Orders */}
        <button
          onClick={onOpenOrders}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider border transition-all ${
            isSolid
              ? 'border-[var(--line)] hover:bg-[var(--card)] text-[var(--ink)]'
              : 'border-white/30 bg-black/30 hover:bg-white/20 text-white'
          }`}
        >
          <Package size={14} />
          <span className="hidden sm:inline">My orders</span>
        </button>

        {/* Cart Button */}
        <button
          onClick={onOpenCart}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all shadow-sm ${
            isSolid
              ? 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-90'
              : 'bg-white text-black hover:bg-white/90'
          }`}
        >
          <ShoppingBag size={14} />
          <span>Cart ({cartCount})</span>
        </button>

        {/* Google User Avatar Profile & Sign-out */}
        {googleUser && (
          <div className="relative">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              title={googleUser.email}
              className="flex items-center gap-2 p-1 rounded-xl border border-white/25 hover:ring-2 hover:ring-white/40 transition-all cursor-pointer"
            >
              <img
                src={googleUser.picture}
                alt={googleUser.name}
                className="w-7 h-7 rounded-lg object-cover bg-neutral-800"
              />
            </button>

            {/* Dropdown menu */}
            {showUserDropdown && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] rounded-2xl p-3 shadow-2xl z-50 animate-fade-in space-y-2">
                <div className="border-b border-[var(--line)] pb-2 px-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-green-600 dark:text-green-400">
                      <ShieldCheck size={13} />
                      <span>Google Verified</span>
                    </div>
                    {googleUser.role === 'admin' && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-500 rounded border border-amber-500/30">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold truncate">{googleUser.name}</p>
                  <p className="text-[11px] text-[var(--mut)] truncate">{googleUser.email}</p>
                </div>
                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onGoogleLogout();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors text-left cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Sign out of Google</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
