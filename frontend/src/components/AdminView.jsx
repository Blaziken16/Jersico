import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Plus,
  Trash2,
  LogOut,
  RefreshCw,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import {
  loginAdmin,
  changeAdminPassword,
  fetchStats,
  fetchAdminOrders,
  updateOrderStatus,
  deleteOrder,
  fetchProducts,
  createProduct,
  deleteProduct,
  updateProduct,
  uploadProductImage,
  fetchCategories,
  createCategory,
  deleteCategory,
  formatINR,
  getImageUrl,
} from '../api';

const STATUS_OPTIONS = ['Placed', 'Confirmed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'];

export default function AdminView({ onToast, onExitAdmin }) {
  const [token, setToken] = useState(localStorage.getItem('jersico_admin_token'));
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);

  // Dashboard Data
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'products' | 'categories' | 'security'
  const [stats, setStats] = useState({ total_orders: 0, pending_orders: 0, total_revenue: 0, total_jerseys: 0 });
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // New Jersey Form State
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCatId, setNewCatId] = useState('');
  const [newBrand, setNewBrand] = useState('Adidas');
  const [newDescription, setNewDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [isAddingJersey, setIsAddingJersey] = useState(false);

  // New Category Form State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  // Change Password Form State
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [isChangingPw, setIsChangingPw] = useState(false);

  // Logout Handler
  const handleLogout = useCallback(() => {
    localStorage.removeItem('jersico_admin_token');
    setToken(null);
    setOrders([]);
    setStats({ total_orders: 0, pending_orders: 0, total_revenue: 0, total_jerseys: 0 });
  }, []);

  // Load Dashboard Data (Only when valid JWT token is present)
  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setIsLoadingData(true);
    try {
      const [sData, oData, pData, cData] = await Promise.all([
        fetchStats(),
        fetchAdminOrders(),
        fetchProducts(1, 100),
        fetchCategories(),
      ]);
      setStats(sData);
      setOrders(oData);
      setProducts(pData);
      setCategories(cData);
      if (cData.length > 0 && !newCatId) {
        setNewCatId(cData[0].id);
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
        onToast('Session expired or unauthorized. Please log in.');
      } else {
        onToast('Failed to load secure admin data.');
      }
    } finally {
      setIsLoadingData(false);
    }
  }, [token, newCatId, handleLogout, onToast]);

  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [token, loadDashboard]);

  // Auth Handlers with brute force protection
  const handleLogin = async (e) => {
    e.preventDefault();
    if (loginAttempts >= 5) {
      onToast('Too many failed attempts. Access temporarily restricted.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await loginAdmin(username, password);
      localStorage.setItem('jersico_admin_token', res.access_token);
      setToken(res.access_token);
      setLoginAttempts(0);
      setPassword('');
      onToast('Verified administrator identity. Welcome back.');
    } catch (err) {
      console.error(err);
      setLoginAttempts((prev) => prev + 1);
      onToast(err.response?.data?.detail || 'Invalid username or password.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPw.length < 6) {
      onToast('Security policy: New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      onToast('New passwords do not match.');
      return;
    }

    setIsChangingPw(true);
    try {
      await changeAdminPassword(currentPw, newPw);
      onToast('Admin password changed successfully! Please log in with your new password.');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      handleLogout();
    } catch (err) {
      console.error(err);
      onToast(err.response?.data?.detail || 'Failed to change password. Verify current password.');
    } finally {
      setIsChangingPw(false);
    }
  };

  // Order Status Handler
  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      onToast(`Order ${orderId} marked as ${newStatus}`);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast('Failed to update status.');
    }
  };

  // Delete Order Handler (Garbage Icon Action)
  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`Permanently delete Order ${orderId}? This removes all customer and items records from the database.`)) {
      return;
    }

    try {
      await deleteOrder(orderId);
      onToast(`Order ${orderId} deleted successfully.`);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast(err.response?.data?.detail || 'Failed to delete order.');
    }
  };

  // Product Add Handler
  const handleAddJersey = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPrice || !newCatId) {
      onToast('Please provide jersey name, price, and category.');
      return;
    }

    setIsAddingJersey(true);
    try {
      let finalImgUrl = '/static/jerseys/seed1.webp';

      if (imageFile) {
        finalImgUrl = await uploadProductImage(imageFile);
      }

      await createProduct({
        title: newTitle.trim(),
        description: newDescription.trim() || `Official ${newTitle.trim()} Match Kit with premium breathable fabric.`,
        price: parseInt(newPrice, 10),
        discount_percentage: 0.0,
        rating: 5.0,
        stock: 50,
        brand: newBrand || 'Nike',
        thumbnail: finalImgUrl,
        images: [finalImgUrl],
        is_published: true,
        category_id: parseInt(newCatId, 10),
      });

      onToast(`Jersey "${newTitle.trim()}" added to catalog successfully!`);
      setNewTitle('');
      setNewPrice('');
      setNewDescription('');
      setImageFile(null);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast(err.response?.data?.detail || 'Failed to add jersey.');
    } finally {
      setIsAddingJersey(false);
    }
  };

  const handleDeleteJersey = async (productId, title) => {
    if (!window.confirm(`Are you sure you want to delete ${title}?`)) return;
    try {
      await deleteProduct(productId);
      onToast(`${title} deleted.`);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast('Failed to delete jersey.');
    }
  };

  const handlePriceUpdate = async (product, newPriceVal) => {
    const val = parseInt(newPriceVal, 10);
    if (!val || val <= 0 || val === product.price) return;
    try {
      await updateProduct(product.id, {
        price: val,
      });
      onToast(`Price updated for ${product.title}`);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast('Failed to update price.');
    }
  };

  // Category Handlers
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setIsAddingCategory(true);
    try {
      await createCategory(newCategoryName.trim());
      onToast(`Category "${newCategoryName}" added.`);
      setNewCategoryName('');
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast(err.response?.data?.detail || 'Failed to add category.');
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (catId, catName) => {
    const hasProducts = products.some((p) => p.category_id === catId);
    if (hasProducts) {
      onToast(`Cannot delete category "${catName}" because jerseys are assigned to it.`);
      return;
    }
    if (!window.confirm(`Delete category "${catName}"?`)) return;

    try {
      await deleteCategory(catId);
      onToast(`Category "${catName}" deleted.`);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast('Failed to delete category.');
    }
  };

  // Login View (Secure Gate)
  if (!token) {
    return (
      <div className="min-h-screen pt-28 pb-16 px-4 flex items-center justify-center bg-[var(--bg)] text-[var(--ink)]">
        <div className="w-full max-w-sm bg-[var(--card)] border border-[var(--line)] rounded-3xl p-7 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <button
              onClick={onExitAdmin}
              className="text-xs text-[var(--mut)] hover:text-[var(--ink)] flex items-center gap-1 font-semibold"
            >
              <ArrowLeft size={14} />
              <span>Back to Store</span>
            </button>
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
              <Shield size={11} />
              <span>Restricted</span>
            </div>
          </div>

          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-[var(--ink)] text-[var(--bg)] mx-auto flex items-center justify-center mb-3">
              <Shield size={24} />
            </div>
            <h2 className="font-anton text-2xl uppercase tracking-wider">Admin Portal</h2>
            <p className="text-xs text-[var(--mut)]">
              Authorized administrator personnel only. All access attempts are verified.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                Admin Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[var(--ink)]"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[var(--ink)]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {isLoggingIn ? 'Authenticating...' : 'Secure Administrator Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard View
  return (
    <div className="min-h-screen pt-28 pb-16 px-4 sm:px-8 max-w-7xl mx-auto bg-[var(--bg)] text-[var(--ink)]">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
        <div>
          <button
            onClick={onExitAdmin}
            className="text-xs text-[var(--mut)] hover:text-[var(--ink)] flex items-center gap-1 font-semibold mb-2"
          >
            <ArrowLeft size={14} />
            <span>Return to Store</span>
          </button>
          <div className="flex items-center gap-3">
            <h1 className="font-anton text-3xl sm:text-4xl uppercase tracking-tight">
              Admin Dashboard
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-green-500/10 text-green-600 border border-green-500/20">
              Verified Session
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            disabled={isLoadingData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--line)] hover:bg-[var(--card)]"
          >
            <RefreshCw size={14} className={isLoadingData ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-red-500/30 text-red-500 hover:bg-red-500/10"
          >
            <LogOut size={14} />
            <span>Secure Logout</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-8">
        <div className="bg-[var(--card)] border border-[var(--line)]/50 rounded-2xl p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
            Total Orders
          </span>
          <p className="font-anton text-3xl mt-1">{stats.total_orders}</p>
        </div>

        <div className="bg-[var(--card)] border border-[var(--line)]/50 rounded-2xl p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
            Pending Orders
          </span>
          <p className="font-anton text-3xl mt-1 text-orange-500">{stats.pending_orders}</p>
        </div>

        <div className="bg-[var(--card)] border border-[var(--line)]/50 rounded-2xl p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
            Total Revenue
          </span>
          <p className="font-anton text-3xl mt-1 text-green-600">
            {formatINR(stats.total_revenue)}
          </p>
        </div>

        <div className="bg-[var(--card)] border border-[var(--line)]/50 rounded-2xl p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
            Live Kits
          </span>
          <p className="font-anton text-3xl mt-1">{stats.total_jerseys}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--line)] pb-4 mb-6">
        {[
          { key: 'orders', label: `Orders (${orders.length})` },
          { key: 'products', label: `Jerseys (${products.length})` },
          { key: 'categories', label: `Categories (${categories.length})` },
          { key: 'security', label: `Change Password` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
              activeTab === tab.key
                ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:bg-[var(--card)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ORDERS (WITH GARBAGE ICON DELETE BUTTON) */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="overflow-x-auto border border-[var(--line)] rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--card)] border-b border-[var(--line)] font-bold text-[var(--mut)]">
                  <th className="p-3.5">Order ID</th>
                  <th className="p-3.5">Customer & Phone</th>
                  <th className="p-3.5">Items</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {orders.length > 0 ? (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[var(--card)]/40 transition-colors">
                      <td className="p-3.5 font-anton text-sm">{o.id}</td>
                      <td className="p-3.5">
                        <p className="font-bold text-[var(--ink)]">{o.customer_name}</p>
                        <p className="text-[var(--mut)]">{o.phone}</p>
                        <p className="text-[11px] text-[var(--mut)] line-clamp-1">{o.address}</p>
                      </td>
                      <td className="p-3.5">
                        {o.items?.map((item, idx) => (
                          <div key={idx} className="whitespace-nowrap">
                            {item.product_title} ({item.size}) ×{item.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="p-3.5 font-bold">{formatINR(o.total_amount)}</td>
                      <td className="p-3.5">
                        <select
                          value={o.status}
                          onChange={(e) => handleStatusChange(o.id, e.target.value)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold outline-none cursor-pointer ${
                            o.status === 'Cancelled'
                              ? 'bg-red-500/10 text-red-500 border-red-500/30'
                              : o.status === 'Delivered'
                              ? 'bg-green-500/10 text-green-600 border-green-500/30'
                              : 'bg-blue-500/10 text-blue-600 border-blue-500/30'
                          }`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          {o.status !== 'Cancelled' && (
                            <button
                              onClick={() => handleStatusChange(o.id, 'Cancelled')}
                              className="px-2.5 py-1 rounded-lg border border-orange-500/30 text-orange-500 hover:bg-orange-500/10 text-[11px] font-semibold"
                            >
                              Cancel
                            </button>
                          )}

                          {/* Garbage Iconed Delete Button */}
                          <button
                            onClick={() => handleDeleteOrder(o.id)}
                            title="Permanently Delete Order"
                            className="p-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 hover:border-red-500 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-[var(--mut)]">
                      No orders placed yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: JERSEYS */}
      {activeTab === 'products' && (
        <div className="space-y-8">
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Plus size={18} />
              <h3 className="font-anton text-xl uppercase tracking-wider">
                Add New Jersey to Catalog
              </h3>
            </div>

            <form onSubmit={handleAddJersey} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                    Jersey Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Manchester United Home"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                    Price in ₹ *
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="3499"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    required
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                    Category *
                  </label>
                  <select
                    value={newCatId}
                    onChange={(e) => setNewCatId(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)] cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                    Brand (Nike, Adidas, etc.)
                  </label>
                  <input
                    type="text"
                    placeholder="Adidas"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                    Jersey Image (PNG or WebP)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files[0])}
                    className="w-full text-xs text-[var(--mut)] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[var(--ink)] file:text-[var(--bg)] cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                    Description / Tags
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Official Manchester United 24/25 Red Devils Home Kit AEROREADY"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isAddingJersey}
                  className="px-6 py-2.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  <Plus size={16} />
                  <span>{isAddingJersey ? 'Adding to Store...' : 'Add Jersey'}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="overflow-x-auto border border-[var(--line)] rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--card)] border-b border-[var(--line)] font-bold text-[var(--mut)]">
                  <th className="p-3.5">Image</th>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Price (₹)</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {products.map((p) => {
                  const imgUrl = getImageUrl(p.thumbnail || p.images?.[0]);
                  return (
                    <tr key={p.id} className="hover:bg-[var(--card)]/40 transition-colors">
                      <td className="p-3.5">
                        <img
                          src={imgUrl}
                          alt={p.title}
                          className="w-12 h-14 object-contain bg-[#eee] dark:bg-[#222] rounded-lg p-0.5"
                        />
                      </td>
                      <td className="p-3.5 font-bold text-[var(--ink)]">
                        {p.title}
                        <span className="block text-[10px] text-[var(--mut)] font-normal">{p.brand}</span>
                      </td>
                      <td className="p-3.5">{p.category?.name}</td>
                      <td className="p-3.5">
                        <input
                          type="number"
                          defaultValue={p.price}
                          onBlur={(e) => handlePriceUpdate(p, e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handlePriceUpdate(p, e.target.value)}
                          className="w-24 bg-[var(--bg)] border border-[var(--line)] rounded-lg px-2 py-1 text-xs font-bold"
                        />
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleDeleteJersey(p.id, p.title)}
                          className="px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-6 max-w-xl">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. Retro, Training, Goalkeeper"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              required
              className="flex-1 bg-[var(--bg)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-xs outline-none focus:border-[var(--ink)]"
            />
            <button
              type="submit"
              disabled={isAddingCategory}
              className="px-5 py-2.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>Add</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-2.5 pt-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--card)] text-xs font-semibold"
              >
                <span>{c.name}</span>
                <button
                  onClick={() => handleDeleteCategory(c.id, c.name)}
                  className="text-red-500 hover:text-red-700 ml-1"
                  title="Delete category"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CHANGE PASSWORD */}
      {activeTab === 'security' && (
        <div className="max-w-md bg-[var(--card)] border border-[var(--line)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2">
            <KeyRound size={20} />
            <h3 className="font-anton text-xl uppercase tracking-wider">
              Change Administrator Password
            </h3>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[var(--ink)]"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                New Password (min 6 characters)
              </label>
              <input
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[var(--ink)]"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                required
                className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[var(--ink)]"
              />
            </div>

            <button
              type="submit"
              disabled={isChangingPw}
              className="w-full py-3 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {isChangingPw ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
