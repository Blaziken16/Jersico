import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import HeroCarousel from './components/HeroCarousel';
import ShopSection from './components/ShopSection';
import CartDrawer from './components/CartDrawer';
import OrdersModal from './components/OrdersModal';
import AdminView from './components/AdminView';
import GoogleWelcomeGate from './components/GoogleWelcomeGate';
import ProductModal from './components/ProductModal';
import AnnouncementBanner from './components/AnnouncementBanner';
import BundleOffersModal from './components/BundleOffersModal';
import Toast from './components/Toast';
import { fetchProducts, fetchCategories, placeOrder, onColdStartStatus, formatErrorMessage } from './api';
import { logoutGoogleFirebase } from './firebase';

export default function App() {
  // Google Authentication State with Role Persistence
  const [googleUser, setGoogleUser] = useState(() => {
    try {
      const persistent = localStorage.getItem('jersico_google_user');
      let user = persistent ? JSON.parse(persistent) : null;
      if (!user) {
        const session = sessionStorage.getItem('jersico_google_user');
        user = session ? JSON.parse(session) : null;
      }
      if (user && !user.role) {
        const norm = (user.email || '').toLowerCase().trim();
        user.role =
          norm === 'riashbhupadhyay16123@gmail.com' ||
          norm === 'rishabhupadhyay16123@gmail.com' ||
          norm === 'deeptesh2006@gmail.com' ||
          norm === 'admin@jersico.me'
            ? 'admin'
            : 'user';
      }
      return user;
    } catch {
      return null;
    }
  });

  // Theme State (Dark / Light)
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('jersico_theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('jersico_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleGoogleLogout = async () => {
    try {
      await logoutGoogleFirebase();
    } catch {
      // Ignored
    }
    localStorage.removeItem('jersico_google_user');
    sessionStorage.removeItem('jersico_google_user');
    setGoogleUser(null);
    setCurrentView('home');
    showToast('Signed out of Google account.');
  };

  // Store & View State
  const [currentView, setCurrentView] = useState('home'); // 'home' | 'admin'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [coldStartNotice, setColdStartNotice] = useState('');
  const [hasLoadError, setHasLoadError] = useState(false);

  // Cart State (Persisted in localStorage)
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('jersico_cart_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modal & Drawer State
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isOffersModalOpen, setIsOffersModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalMessage, setLoginModalMessage] = useState('');
  const [selectedProductForModal, setSelectedProductForModal] = useState(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Save Cart on changes
  useEffect(() => {
    localStorage.setItem('jersico_cart_v2', JSON.stringify(cart));
  }, [cart]);

  // Subscribe to Render cold-start status notices
  useEffect(() => {
    const unsubscribe = onColdStartStatus(({ isColdStarting, message }) => {
      setColdStartNotice(isColdStarting ? (message || 'Waking up server...') : '');
    });
    return unsubscribe;
  }, []);

  // Toast Helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 2800);
  };

  // Load Initial Data from Backend
  const loadData = async () => {
    setIsLoading(true);
    setHasLoadError(false);
    try {
      const [prods, cats] = await Promise.all([
        fetchProducts(1, 100),
        fetchCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load store data:', err);
      setHasLoadError(true);
      showToast('Backend connection error. Server may still be spinning up.');
    } finally {
      setIsLoading(false);
      setColdStartNotice('');
    }
  };

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    (async () => {
      try {
        const [prods, cats] = await Promise.all([
          fetchProducts(1, 100),
          fetchCategories(),
        ]);
        if (isMountedRef.current) {
          setProducts(prods);
          setCategories(cats);
        }
      } catch (err) {
        if (isMountedRef.current) {
          console.error('Failed to load store data:', err);
          setHasLoadError(true);
          showToast('Backend connection error. Server may still be spinning up.');
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false);
          setColdStartNotice('');
        }
      }
    })();
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Keyboard Shortcut (Ctrl+Shift+A) for Secure Admin Access - ONLY FOR ADMIN ROLE
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (googleUser?.role === 'admin') {
          setCurrentView((prev) => (prev === 'admin' ? 'home' : 'admin'));
        } else if (!googleUser) {
          setLoginModalMessage('Administrator verification required to enter the admin portal.');
          setIsLoginModalOpen(true);
        } else {
          showToast('Admin portal access is restricted to authorized administrators.');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [googleUser]);

  // Sync hash routing if user enters with #admin (Enforce Role Check)
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#admin') {
        if (googleUser?.role === 'admin') {
          setCurrentView('admin');
        } else {
          setCurrentView('home');
          window.location.hash = '';
          if (!googleUser) {
            setLoginModalMessage('Administrator verification required to enter the admin portal.');
            setIsLoginModalOpen(true);
          } else {
            showToast('Admin portal access is restricted to authorized administrators.');
          }
        }
      } else if (currentView === 'admin' && googleUser?.role !== 'admin') {
        setCurrentView('home');
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [googleUser, currentView]);

  const handleNavigate = (view) => {
    setCurrentView(view);
    window.location.hash = view === 'admin' ? '#admin' : '#';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Search Submit Handler (Scrolls smoothly to Shop section)
  const handleSearchSubmit = () => {
    const el = document.getElementById('shop');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Cart Handlers
  const handleAddToCart = (product, size, qtyToAdd = 1) => {
    const availableStock = typeof product.stock === 'number' ? product.stock : 50;
    if (availableStock <= 0) {
      showToast(`${product.title} is currently out of stock.`);
      return;
    }

    const safeQty = Math.max(1, Number(qtyToAdd) || 1);

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => String(item.product?.id) === String(product.id) && item.size === size
      );

      if (existingIdx > -1) {
        const currentQty = prev[existingIdx].qty;
        if (currentQty >= availableStock) {
          showToast(`Cannot add more. Maximum available stock (${availableStock}) reached.`);
          return prev;
        }
        const next = [...prev];
        const newQty = Math.min(availableStock, currentQty + safeQty);
        next[existingIdx] = { ...next[existingIdx], qty: newQty };
        return next;
      }

      const initialQty = Math.min(availableStock, safeQty);
      return [...prev, { product, size, qty: initialQty }];
    });

    const addLabel = safeQty > 1 ? `Added ${safeQty} × ${product.title} (${size}) to cart` : `Added ${product.title} (${size}) to cart`;
    showToast(addLabel);
    setIsCartOpen(true);
  };

  const handleUpdateQty = (index, delta) => {
    setCart((prev) => {
      const item = prev[index];
      if (!item) return prev;
      const next = [...prev];
      const newQty = item.qty + delta;
      if (newQty <= 0) {
        next.splice(index, 1);
        return next;
      }
      const availableStock = typeof item.product?.stock === 'number' ? item.product.stock : 50;
      if (delta > 0 && item.qty >= availableStock) {
        showToast(`Only ${availableStock} units available in stock for ${item.product.title}.`);
        return prev;
      }
      next[index] = { ...item, qty: Math.min(availableStock, newQty) };
      return next;
    });
  };

  // Checkout Handler
  const handleCheckout = async (orderData) => {
    setIsPlacingOrder(true);
    try {
      const payload = {
        ...orderData,
        user_email: googleUser?.email || '',
      };
      const createdOrder = await placeOrder(payload);
      setCart([]);
      setIsCartOpen(false);

      // Save order ID to user's localized registry for tracking
      if (googleUser?.email) {
        const storageKey = `jersico_orders_${googleUser.email.toLowerCase().trim()}`;
        try {
          const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
          if (!existing.includes(createdOrder.id)) {
            existing.unshift(createdOrder.id);
            localStorage.setItem(storageKey, JSON.stringify(existing));
          }
        } catch {
          localStorage.setItem(storageKey, JSON.stringify([createdOrder.id]));
        }
      } else {
        try {
          const guestKey = 'jersico_guest_orders';
          const existing = JSON.parse(localStorage.getItem(guestKey) || '[]');
          if (!existing.includes(createdOrder.id)) {
            existing.unshift(createdOrder.id);
            localStorage.setItem(guestKey, JSON.stringify(existing));
          }
        } catch {
          localStorage.setItem('jersico_guest_orders', JSON.stringify([createdOrder.id]));
        }
      }

      showToast(`Order ${createdOrder.id} placed successfully!`);
      setIsOrdersOpen(true);
    } catch (err) {
      console.error('Checkout error:', err);
      showToast(formatErrorMessage(err, 'Failed to place order. Try again.'));
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleDiscover = () => {
    const el = document.getElementById('shop');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenOrders = () => {
    if (!googleUser) {
      setLoginModalMessage('Sign in with your Google account to view your order history and real-time live dispatch tracking.');
      setIsLoginModalOpen(true);
      return;
    }
    setIsOrdersOpen(true);
  };

  const cartTotalCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col font-inter">
      {/* Non-annoying Welcome Promo Banner (Dismissible, Session Persisted) */}
      {currentView !== 'admin' && (
        <AnnouncementBanner
          onOpenOffersModal={() => setIsOffersModalOpen(true)}
        />
      )}

      {/* Sticky Navigation with Search & Theme Toggle */}
      <Navbar
        cartCount={cartTotalCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={handleOpenOrders}
        currentView={currentView}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          // If searching on home screen, ensure shop section is in view
          if (val.trim().length > 2) {
            handleSearchSubmit();
          }
        }}
        onSearchSubmit={handleSearchSubmit}
        googleUser={googleUser}
        onGoogleLogout={handleGoogleLogout}
        onOpenLogin={() => {
          setLoginModalMessage('Sign in with your Google account for live tracking, order history, and Cash on Delivery.');
          setIsLoginModalOpen(true);
        }}
        onSelectJerseyType={(val) => {
          setSearchQuery(val);
          handleSearchSubmit();
        }}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'admin' ? (
          <AdminView
            onToast={showToast}
            onExitAdmin={() => handleNavigate('home')}
          />
        ) : (
          <>
            {/* 3D Morphing Hero Carousel (Fixed 4 Jerseys with 2s Auto-Slide & Big Left Arrow) */}
            <HeroCarousel
              onDiscover={handleDiscover}
            />

            {/* Amazon-style Shop Catalog Section with Left Sidebar & Mobile Popup */}
            <ShopSection
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              products={products}
              onAddToCart={handleAddToCart}
              onOpenDetail={(product) => setSelectedProductForModal(product)}
              isLoading={isLoading}
              coldStartNotice={coldStartNotice}
              hasLoadError={hasLoadError}
              onRetry={loadData}
            />
          </>
        )}
      </main>

      {/* Amazon-style Product Detail Modal with Photo Carousel */}
      <ProductModal
        isOpen={Boolean(selectedProductForModal)}
        product={selectedProductForModal}
        onClose={() => setSelectedProductForModal(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Slide-out Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onCheckout={handleCheckout}
        isPlacingOrder={isPlacingOrder}
        googleUser={googleUser}
        onOpenLogin={(customMsg) => {
          setLoginModalMessage(
            typeof customMsg === 'string' && customMsg.trim()
              ? customMsg
              : 'Sign in with Google to complete your order with Cash on Delivery and live tracking.'
          );
          setIsLoginModalOpen(true);
        }}
        onOpenOffersModal={() => setIsOffersModalOpen(true)}
      />

      {/* Matchday Bundle Offers & Savings Mathematics Modal */}
      <BundleOffersModal
        isOpen={isOffersModalOpen}
        onClose={() => setIsOffersModalOpen(false)}
        onShopNow={handleDiscover}
      />

      {/* My Orders & Live Tracking Modal */}
      <OrdersModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        onToast={showToast}
        googleUser={googleUser}
        onOpenLogin={() => {
          setLoginModalMessage('Sign in with your Google account to view your past orders and live tracking.');
          setIsLoginModalOpen(true);
        }}
      />

      {/* On-Demand Non-Blocking Google Auth Modal */}
      <GoogleWelcomeGate
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        titleMessage={loginModalMessage}
        onAuthenticated={(user) => {
          setGoogleUser(user);
          setIsLoginModalOpen(false);
          showToast(`Welcome to JERSICO, ${user.name}!`);
        }}
      />

      {/* Toast Notification */}
      <Toast message={toastMessage} />

      {/* Footer (Clean & Customer Facing) */}
      <footer className="border-t border-[var(--line)] py-10 px-4 text-center text-xs text-[var(--mut)] bg-[var(--bg)] space-y-2">
        <p>© JERSICO · Premium Football Kits · Fast Shipping · Cash on Delivery</p>
        <p className="text-[11px] text-[var(--mut)]/80">
          {googleUser ? (
            <>
              {googleUser.role === 'admin' ? 'Verified Administrator' : 'Verified Google Member'}:{' '}
              <span className="font-semibold text-[var(--ink)]">{googleUser.email}</span>
            </>
          ) : (
            'Official Football Kits · 100% Authentic Matchwear'
          )}
        </p>
      </footer>
    </div>
  );
}
