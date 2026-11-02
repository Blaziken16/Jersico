import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Package,
  Sun,
  Moon,
  Search,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Sparkles,
  Shirt,
  LogIn,
} from 'lucide-react';

const JERSEY_TYPES = [
  { label: 'All Jerseys', value: '' },
  { label: 'Embroidered Kits', value: 'Embroidered' },
  { label: 'Sublimation Kits', value: 'Sublimation' },
  { label: 'Full Sleeve', value: 'Full Sleeve' },
  { label: 'Half Sleeve', value: 'Half Sleeve' },
  { label: 'Club Kits', value: 'Club' },
  { label: 'Country Kits', value: 'Country' },
];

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
  onOpenLogin,
  onSelectJerseyType,
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20 || currentView === 'admin');
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView]);

  const isSolid = isScrolled || currentView === 'admin' || isMobileMenuOpen;

  const handleSelectType = (val) => {
    setIsMobileMenuOpen(false);
    if (onSelectJerseyType) {
      onSelectJerseyType(val);
    } else {
      onSearchChange(val);
      onSearchSubmit?.();
    }
  };

  return (
    <nav
      className={`fixed left-0 right-0 top-0 z-50 flex flex-col transition-all duration-300 ${
        isSolid
          ? 'bg-[var(--bg)] text-[var(--ink)] border-b border-[var(--line)] shadow-md'
          : 'bg-black/70 backdrop-blur-md text-white border-b border-white/10'
      }`}
    >
      {/* Top Navbar Row */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 md:px-8 py-2.5 sm:py-3.5">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              onNavigate('home');
            }}
            className="font-anton uppercase tracking-wider text-xl sm:text-2xl hover:opacity-85 transition-opacity cursor-pointer"
          >
            JERSICO
          </button>
        </div>

        {/* Desktop Global Search Bar (Hidden on Mobile, placed on full width below) */}
        {currentView !== 'admin' && (
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit?.();
              }}
              className="relative w-full"
            >
              <Search
                className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                  isSolid ? 'text-[var(--mut)]' : 'text-white/60'
                }`}
                size={15}
              />
              <input
                type="text"
                placeholder="Search jerseys (e.g. Real Madrid, Barcelona, Argentina)..."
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
          {/* Desktop Only: Theme Toggle */}
          <button
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            className={`hidden md:flex w-9 h-9 rounded-xl border items-center justify-center transition-all cursor-pointer ${
              isSolid
                ? 'border-[var(--line)] hover:bg-[var(--card)] text-[var(--ink)]'
                : 'border-white/30 bg-black/30 hover:bg-white/20 text-white'
            }`}
          >
            {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
          </button>

          {/* Desktop Only: My Orders */}
          <button
            onClick={onOpenOrders}
            className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
              isSolid
                ? 'border-[var(--line)] hover:bg-[var(--card)] text-[var(--ink)]'
                : 'border-white/30 bg-black/30 hover:bg-white/20 text-white'
            }`}
          >
            <Package size={14} />
            <span>My orders</span>
          </button>

          {/* Cart Button (Always visible on mobile & desktop) */}
          <button
            onClick={onOpenCart}
            className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all shadow-sm cursor-pointer ${
              isSolid
                ? 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-90'
                : 'bg-white text-black hover:bg-white/90'
            }`}
          >
            <ShoppingBag size={14} />
            <span className="font-bold">Cart ({cartCount})</span>
          </button>

          {/* Desktop Only: User Profile or Sign-In Button */}
          {googleUser ? (
            <div className="hidden md:block relative">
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
          ) : (
            <button
              onClick={onOpenLogin}
              className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
                isSolid
                  ? 'border-[var(--line)] hover:bg-[var(--card)] text-[var(--ink)]'
                  : 'border-white/30 bg-black/30 hover:bg-white/20 text-white'
              }`}
            >
              <LogIn size={14} />
              <span>Sign In</span>
            </button>
          )}

          {/* Mobile Hamburger Menu Toggle Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`md:hidden w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              isSolid
                ? 'border-[var(--line)] hover:bg-[var(--card)] text-[var(--ink)]'
                : 'border-white/30 bg-black/30 hover:bg-white/20 text-white'
            }`}
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile-Only Extended Full-Width Long Search Bar */}
      {currentView !== 'admin' && (
        <div className="md:hidden px-3 pb-2.5 pt-0.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit?.();
            }}
            className="relative w-full"
          >
            <Search
              className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                isSolid ? 'text-[var(--mut)]' : 'text-white/60'
              }`}
              size={15}
            />
            <input
              type="text"
              placeholder="Search all jerseys, clubs & countries..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className={`w-full text-xs rounded-xl pl-9 pr-14 py-2.5 outline-none transition-all shadow-inner font-medium ${
                isSolid
                  ? 'bg-[var(--card)] border border-[var(--line)] text-[var(--ink)] focus:border-[var(--ink)]'
                  : 'bg-white/20 border border-white/30 text-white placeholder-white/70 focus:bg-white/30'
              }`}
            />
            <button
              type="submit"
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                isSolid ? 'bg-[var(--ink)] text-[var(--bg)]' : 'bg-white text-black'
              }`}
            >
              Go
            </button>
          </form>
        </div>
      )}

      {/* Mobile Dropdown Hamburger Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] px-4 py-4 space-y-4 animate-fade-in shadow-2xl max-h-[80vh] overflow-y-auto">
          {/* Account Section */}
          <div className="p-3.5 rounded-2xl bg-[var(--card)] border border-[var(--line)] space-y-3">
            {googleUser ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 truncate">
                  <img
                    src={googleUser.picture}
                    alt={googleUser.name}
                    className="w-9 h-9 rounded-xl object-cover border border-[var(--line)] shrink-0"
                  />
                  <div className="truncate">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold truncate">{googleUser.name}</p>
                      {googleUser.role === 'admin' && (
                        <span className="px-1.5 py-0.2 text-[9px] font-extrabold uppercase bg-amber-500/20 text-amber-500 rounded">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--mut)] truncate">{googleUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onGoogleLogout();
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">Welcome, Guest!</p>
                  <p className="text-[10px] text-[var(--mut)]">Sign in to track orders & view history</p>
                </div>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenLogin();
                  }}
                  className="px-3 py-1.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}
          </div>

          {/* Theme & Orders Quick Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onToggleTheme}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--line)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--ink)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenOrders();
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--line)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--ink)] transition-colors cursor-pointer"
            >
              <Package size={15} className="text-amber-500" />
              <span>My Orders</span>
            </button>
          </div>

          {/* Types of Jerseys & Craftsmanship Filters */}
          <div className="space-y-2 pt-2 border-t border-[var(--line)]/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
              <Shirt size={13} />
              <span>Jersey Types & Craftsmanship</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {JERSEY_TYPES.map((t) => (
                <button
                  key={t.label}
                  onClick={() => handleSelectType(t.value)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--line)] bg-[var(--card)] hover:border-[var(--ink)] hover:bg-[var(--line)]/30 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles size={11} className="text-amber-500" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
