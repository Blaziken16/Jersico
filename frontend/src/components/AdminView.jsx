import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Plus,
  Trash2,
  LogOut,
  RefreshCw,
  KeyRound,
  ArrowLeft,
  Edit,
  Upload,
  X,
  Cloud,
  HardDrive,
  ExternalLink,
  Tag,
  Eye,
  EyeOff,
  Copy,
  ToggleLeft,
  ToggleRight,
  Lock,
  Check,
} from 'lucide-react';
import {
  loginAdmin,
  changeAdminPassword,
  fetchStats,
  fetchAdminOrders,
  updateOrderStatus,
  updateOrderPaymentStatus,
  deleteOrder,
  fetchProducts,
  createProduct,
  deleteProduct,
  updateProduct,
  uploadProductImages,
  fetchStorageStatus,
  fetchCategories,
  createCategory,
  deleteCategory,
  fetchAdminCoupons,
  createAdminCoupon,
  revealAdminCoupon,
  toggleAdminCoupon,
  deleteAdminCoupon,
  formatINR,
  getImageUrl,
  getProductCategories,
  DEFAULT_JERSEY_FALLBACK,
  formatErrorMessage,
} from '../api';

const STATUS_OPTIONS = ['Placed', 'Confirmed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'];

function CategoryTagPicker({ categories, selectedIds, onToggle, label = 'Category Tags *' }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
          {label}
        </label>
        <span className="text-[11px] text-[var(--mut)]">
          {selectedIds.length} tag{selectedIds.length === 1 ? '' : 's'} selected
        </span>
      </div>
      {categories.length > 0 ? (
        <div className="flex flex-wrap gap-2 p-3 rounded-2xl bg-[var(--bg)] border border-[var(--line)]">
          {categories.map((c) => {
            const isSelected = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onToggle(c.id)}
                aria-pressed={isSelected}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer select-none ${
                  isSelected
                    ? 'bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)] shadow-sm'
                    : 'bg-[var(--card)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]/50'
                }`}
              >
                {isSelected && <Check size={12} strokeWidth={3} />}
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-amber-500 p-2 rounded-xl border border-amber-500/30 bg-amber-500/5">
          No categories found. Add at least one in the Categories tab first.
        </p>
      )}
      <p className="text-[10px] text-[var(--mut)] mt-1">
        Select one or multiple tags (e.g. Club + Country + Retro). Jerseys appear under every selected category filter.
      </p>
    </div>
  );
}

export default function AdminView({ onToast, onExitAdmin }) {
  const [token, setToken] = useState(localStorage.getItem('jersico_admin_token'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);

  // Dashboard Data
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'products' | 'categories' | 'security'
  const [stats, setStats] = useState({ total_orders: 0, pending_orders: 0, total_revenue: 0, total_jerseys: 0 });
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Secure Coupon Management State
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newDiscountType, setNewDiscountType] = useState('flat'); // 'flat' | 'percent'
  const [newDiscountValue, setNewDiscountValue] = useState('');
  const [newMinOrder, setNewMinOrder] = useState('0');
  const [newMaxDiscount, setNewMaxDiscount] = useState('');
  const [newMaxUses, setNewMaxUses] = useState('');
  const [newMaxUsesPerUser, setNewMaxUsesPerUser] = useState('1');
  const [newExpiresAt, setNewExpiresAt] = useState('');
  const [isCreatingCoupon, setIsCreatingCoupon] = useState(false);
  const [revealedCodes, setRevealedCodes] = useState({}); // { [couponId]: string }
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('all'); // 'all' | 'prepaid' | 'cod'

  // New Jersey Form State (Supports Multiple Local Images & Multiple Category Tags)
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('50');
  const [newCatIds, setNewCatIds] = useState([]);
  const [newBrand, setNewBrand] = useState('Adidas');
  const [newDescription, setNewDescription] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [isAddingJersey, setIsAddingJersey] = useState(false);

  // Edit Jersey Modal State (Edit Catalog, Manage Photos & Category Tags)
  const [editingProduct, setEditingProduct] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('50');
  const [editBrand, setEditBrand] = useState('Nike');
  const [editCatIds, setEditCatIds] = useState([]);
  const [editDescription, setEditDescription] = useState('');
  const [editExistingImages, setEditExistingImages] = useState([]);
  const [editNewFiles, setEditNewFiles] = useState([]);
  const [editNewPreviews, setEditNewPreviews] = useState([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // New Category Form State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  // Change Password Form State
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [isChangingPw, setIsChangingPw] = useState(false);

  // Cloudinary Storage Status State
  const [storageInfo, setStorageInfo] = useState({ provider: 'local_disk', is_persistent: false });

  // Logout Handler
  const handleLogout = useCallback(() => {
    localStorage.removeItem('jersico_admin_token');
    setToken(null);
    setUsername('');
    setPassword('');
    setOrders([]);
    setStats({ total_orders: 0, pending_orders: 0, total_revenue: 0, total_jerseys: 0 });
  }, []);

  // Load Dashboard Data (Only when valid JWT token is present)
  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setIsLoadingData(true);
    try {
      const [sData, oData, pData, cData, stData, cpData] = await Promise.all([
        fetchStats(),
        fetchAdminOrders(),
        fetchProducts(),
        fetchCategories(),
        fetchStorageStatus(),
        fetchAdminCoupons().catch(() => []),
      ]);
      setStats(sData);
      setOrders(oData);
      setProducts(pData);
      setCategories(cData);
      if (stData) setStorageInfo(stData);
      if (cpData) setCoupons(cpData);
      if (cData.length > 0) {
        setNewCatIds((prev) => (prev.length === 0 ? [cData[0].id] : prev));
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
  }, [token, handleLogout, onToast]);

  useEffect(() => {
    if (token) {
      const timer = setTimeout(() => {
        loadDashboard();
      }, 0);
      return () => clearTimeout(timer);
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
      setUsername('');
      setPassword('');
      onToast('Verified administrator identity. Welcome back.');
    } catch (err) {
      console.error(err);
      setLoginAttempts((prev) => prev + 1);
      onToast(formatErrorMessage(err, 'Invalid username or password.'));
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
      onToast(formatErrorMessage(err, 'Failed to change password. Verify current password.'));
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

  // Payment Status Handler (for Prepaid WhatsApp verification)
  const handlePaymentStatusChange = async (orderId, newPaymentStatus) => {
    try {
      await updateOrderPaymentStatus(orderId, newPaymentStatus);
      onToast(`Payment for Order ${orderId} marked as ${newPaymentStatus}!`);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to update payment status.'));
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
      onToast(formatErrorMessage(err, 'Failed to delete order.'));
    }
  };

  // Handle Multiple Image Selection for New Jersey
  const handleSelectFiles = (files) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter((file) => {
      const ext = file.name.split('.').pop().toLowerCase();
      return ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
    });
    if (valid.length === 0) {
      onToast('Please select valid image files (JPG, PNG, WebP).');
      return;
    }
    setImageFiles((prev) => [...prev, ...valid]);
    const previews = valid.map((f) => URL.createObjectURL(f));
    setImagePreviews((prev) => [...prev, ...previews]);
    onToast(`Added ${valid.length} photo(s) to upload queue.`);
  };

  const handleRemoveFile = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSetPrimary = (index) => {
    if (index === 0) return;
    setImageFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.unshift(item);
      return next;
    });
    setImagePreviews((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.unshift(item);
      return next;
    });
    onToast('Set as primary cover photo.');
  };

  const toggleCategoryId = (setter, catId) => {
    const numericId = parseInt(catId, 10);
    setter((prev) =>
      prev.includes(numericId)
        ? prev.filter((id) => id !== numericId)
        : [...prev, numericId]
    );
  };

  // Product Add Handler (Uploads multiple local photos to backend)
  const handleAddJersey = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPrice || newCatIds.length === 0) {
      onToast('Please provide jersey name, price, and at least one category tag.');
      return;
    }

    setIsAddingJersey(true);
    try {
      let finalImages = ['/static/jerseys/seed1.webp'];

      if (imageFiles.length > 0) {
        // Upload all local files from admin's device to the backend
        finalImages = await uploadProductImages(imageFiles);
      }

      const cleanCatIds = newCatIds.map((id) => parseInt(id, 10));

      await createProduct({
        title: newTitle.trim(),
        description: newDescription.trim() || `Official ${newTitle.trim()} Match Kit with premium breathable fabric.`,
        price: parseInt(newPrice, 10),
        discount_percentage: 0.0,
        rating: 5.0,
        stock: parseInt(newStock, 10) || 50,
        brand: newBrand || 'Nike',
        thumbnail: finalImages[0],
        images: finalImages,
        is_published: true,
        category_id: cleanCatIds[0],
        category_ids: cleanCatIds,
      });

      onToast(`Jersey "${newTitle.trim()}" with ${finalImages.length} photo(s) and ${newStock} stock added successfully!`);
      setNewTitle('');
      setNewPrice('');
      setNewStock('50');
      setNewDescription('');
      setImageFiles([]);
      setImagePreviews([]);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to add jersey.'));
    } finally {
      setIsAddingJersey(false);
    }
  };

  // Edit Jersey Handlers (Manage photos, category tags & info)
  const handleOpenEdit = (p) => {
    setEditingProduct(p);
    setEditTitle(p.title);
    setEditPrice(p.price);
    setEditStock(p.stock ?? 50);
    setEditBrand(p.brand || 'Nike');
    const existingCats = getProductCategories(p).map((c) => c.id);
    setEditCatIds(
      existingCats.length > 0
        ? existingCats
        : p.category_id
        ? [p.category_id]
        : categories[0]?.id
        ? [categories[0].id]
        : []
    );
    setEditDescription(p.description || '');
    const imgs = (p.images && p.images.length > 0) ? [...p.images] : (p.thumbnail ? [p.thumbnail] : []);
    setEditExistingImages(imgs);
    setEditNewFiles([]);
    setEditNewPreviews([]);
  };

  const handleSelectEditFiles = (files) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter((file) => {
      const ext = file.name.split('.').pop().toLowerCase();
      return ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
    });
    setEditNewFiles((prev) => [...prev, ...valid]);
    const previews = valid.map((f) => URL.createObjectURL(f));
    setEditNewPreviews((prev) => [...prev, ...previews]);
    onToast(`Added ${valid.length} new photo(s) to edit queue.`);
  };

  const handleRemoveExistingImage = (idx) => {
    setEditExistingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSetExistingPrimary = (idx) => {
    if (idx === 0) return;
    setEditExistingImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.unshift(item);
      return next;
    });
    onToast('Set as primary cover photo.');
  };

  const handleRemoveEditNewFile = (idx) => {
    setEditNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setEditNewPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (editCatIds.length === 0) {
      onToast('Please select at least one category tag.');
      return;
    }
    setIsSavingEdit(true);
    try {
      let newlyUploadedUrls = [];
      if (editNewFiles.length > 0) {
        newlyUploadedUrls = await uploadProductImages(editNewFiles);
      }
      const allImages = [...editExistingImages, ...newlyUploadedUrls];
      if (allImages.length === 0) {
        allImages.push('/static/jerseys/seed1.webp');
      }

      const parsedStock = parseInt(editStock, 10);
      const cleanCatIds = editCatIds.map((id) => parseInt(id, 10));

      await updateProduct(editingProduct.id, {
        title: editTitle.trim(),
        price: parseInt(editPrice, 10),
        stock: isNaN(parsedStock) ? 50 : parsedStock,
        brand: editBrand,
        category_id: cleanCatIds[0],
        category_ids: cleanCatIds,
        description: editDescription.trim(),
        thumbnail: allImages[0],
        images: allImages,
      });

      onToast(`Updated "${editTitle.trim()}" (Stock: ${parsedStock} units)!`);
      setEditingProduct(null);
      loadDashboard();
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to update jersey.'));
    } finally {
      setIsSavingEdit(false);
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

  const handleStockUpdate = async (product, newStockVal) => {
    const val = parseInt(newStockVal, 10);
    if (isNaN(val) || val < 0 || val === product.stock) return;
    try {
      await updateProduct(product.id, {
        stock: val,
      });
      onToast(`Stock inventory updated for ${product.title} (${val} units remaining)`);
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, stock: val } : item))
      );
    } catch (err) {
      console.error(err);
      onToast('Failed to update stock inventory.');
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
      onToast(formatErrorMessage(err, 'Failed to add category.'));
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (catId, catName) => {
    const hasProducts = products.some(
      (p) => getProductCategories(p).some((c) => c.id === catId) || p.category_id === catId
    );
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

  // Secure Coupon Handlers
  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!newCouponCode.trim()) {
      onToast('Please enter a coupon code.');
      return;
    }
    const val = parseFloat(newDiscountValue);
    if (isNaN(val) || val <= 0) {
      onToast('Please enter a valid discount value greater than 0.');
      return;
    }
    if (newDiscountType === 'percent' && val > 100) {
      onToast('Percentage discount cannot exceed 100%.');
      return;
    }

    setIsCreatingCoupon(true);
    try {
      const payload = {
        code: newCouponCode.trim().toUpperCase(),
        description: newCouponDesc.trim(),
        discount_type: newDiscountType,
        discount_value: val,
        min_order_amount: parseFloat(newMinOrder) || 0,
        max_discount_amount: newMaxDiscount ? parseFloat(newMaxDiscount) : null,
        max_uses: newMaxUses ? parseInt(newMaxUses, 10) : null,
        max_uses_per_user: parseInt(newMaxUsesPerUser, 10) || 1,
        expires_at: newExpiresAt ? new Date(newExpiresAt).toISOString() : null,
      };

      const created = await createAdminCoupon(payload);
      setCoupons((prev) => [created, ...prev]);
      onToast(`Coupon "${created.code_masked}" created! Code is securely masked.`);
      setNewCouponCode('');
      setNewCouponDesc('');
      setNewDiscountValue('');
      setNewMinOrder('0');
      setNewMaxDiscount('');
      setNewMaxUses('');
      setNewExpiresAt('');
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to create coupon.'));
    } finally {
      setIsCreatingCoupon(false);
    }
  };

  const handleRevealCoupon = async (couponId) => {
    if (revealedCodes[couponId]) {
      setRevealedCodes((prev) => {
        const next = { ...prev };
        delete next[couponId];
        return next;
      });
      return;
    }

    try {
      const res = await revealAdminCoupon(couponId);
      setRevealedCodes((prev) => ({ ...prev, [couponId]: res.code }));
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(res.code);
        onToast(`Decrypted code "${res.code}" copied to clipboard!`);
      } else {
        onToast(`Decrypted code: ${res.code}`);
      }
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to reveal coupon code.'));
    }
  };

  const handleToggleCoupon = async (couponId) => {
    try {
      const updated = await toggleAdminCoupon(couponId);
      setCoupons((prev) => prev.map((c) => (c.id === couponId ? updated : c)));
      onToast(`Coupon ${updated.code_masked} is now ${updated.is_active ? 'Active' : 'Disabled'}.`);
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to toggle coupon status.'));
    }
  };

  const handleDeleteCoupon = async (couponId, codeMasked) => {
    if (!window.confirm(`Permanently delete coupon "${codeMasked}"? This action cannot be undone.`)) return;
    try {
      await deleteAdminCoupon(couponId);
      setCoupons((prev) => prev.filter((c) => c.id !== couponId));
      onToast(`Coupon ${codeMasked} deleted.`);
    } catch (err) {
      console.error(err);
      onToast(formatErrorMessage(err, 'Failed to delete coupon.'));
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
                placeholder="Enter username"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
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
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="font-anton text-3xl sm:text-4xl uppercase tracking-tight">
              Admin Dashboard
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-green-500/10 text-green-600 border border-green-500/20">
              Verified Session
            </span>
            {storageInfo?.is_persistent ? (
              <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-500 border border-sky-500/30 flex items-center gap-1.5" title="Cloudinary CDN connected: jersey photos are permanently preserved across deploys">
                <Cloud size={12} className="text-sky-500" />
                <span>Cloudinary Active</span>
              </span>
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/30 flex items-center gap-1.5" title="Local disk storage: add CLOUDINARY_URL in Render to enable permanent CDN uploads">
                <HardDrive size={12} className="text-amber-500" />
                <span>Local Storage</span>
              </span>
            )}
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
          { key: 'coupons', label: `Coupons & Promos (${coupons.length})` },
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
          {/* Payment Method Filter Pills */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex rounded-xl bg-[var(--card)] p-1 border border-[var(--line)] gap-1 text-xs">
              <button
                onClick={() => setOrderPaymentFilter('all')}
                className={`py-1.5 px-3 rounded-lg font-bold transition-all ${
                  orderPaymentFilter === 'all'
                    ? 'bg-[var(--ink)] text-[var(--bg)]'
                    : 'text-[var(--mut)] hover:text-[var(--ink)]'
                }`}
              >
                All Orders ({orders.length})
              </button>
              <button
                onClick={() => setOrderPaymentFilter('prepaid')}
                className={`py-1.5 px-3 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  orderPaymentFilter === 'prepaid'
                    ? 'bg-emerald-500 text-black font-extrabold'
                    : 'text-[var(--mut)] hover:text-emerald-500'
                }`}
              >
                <span>Prepaid WhatsApp</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20">
                  {orders.filter((o) => o.payment_method === 'prepaid').length}
                </span>
              </button>
              <button
                onClick={() => setOrderPaymentFilter('cod')}
                className={`py-1.5 px-3 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  orderPaymentFilter === 'cod'
                    ? 'bg-amber-500 text-black font-extrabold'
                    : 'text-[var(--mut)] hover:text-amber-500'
                }`}
              >
                <span>COD (+₹60)</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20">
                  {orders.filter((o) => o.payment_method === 'cod').length}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[var(--line)] rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--card)] border-b border-[var(--line)] font-bold text-[var(--mut)]">
                  <th className="p-3.5">Order ID</th>
                  <th className="p-3.5">Customer & Phone</th>
                  <th className="p-3.5">Items</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {orders.filter((o) => {
                  if (orderPaymentFilter === 'prepaid') return o.payment_method === 'prepaid';
                  if (orderPaymentFilter === 'cod') return o.payment_method === 'cod';
                  return true;
                }).length > 0 ? (
                  orders
                    .filter((o) => {
                      if (orderPaymentFilter === 'prepaid') return o.payment_method === 'prepaid';
                      if (orderPaymentFilter === 'cod') return o.payment_method === 'cod';
                      return true;
                    })
                    .map((o) => (
                    <tr key={o.id} className="hover:bg-[var(--card)]/40 transition-colors">
                      <td className="p-3.5 font-anton text-sm">{o.id}</td>
                      <td className="p-3.5">
                        <p className="font-bold text-[var(--ink)]">{o.customer_name}</p>
                        <p className="text-[var(--mut)]">{o.phone}</p>
                        <p className="text-[11px] text-[var(--mut)] line-clamp-1">{o.address}</p>
                      </td>
                      <td className="p-3.5">
                        <div className="space-y-2">
                          {o.items?.map((item, idx) => {
                            const imgUrl = getImageUrl(item.image_url);
                            return (
                              <div key={idx} className="flex items-center gap-2.5">
                                <img
                                  src={imgUrl}
                                  alt={item.product_title}
                                  className="w-10 h-11 object-contain rounded-lg border border-[var(--line)] bg-[var(--card)] p-0.5 shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
                                  }}
                                />
                                <div className="leading-tight">
                                  <p className="font-semibold text-[var(--ink)] whitespace-nowrap">
                                    {item.product_title}
                                  </p>
                                  <p className="text-[11px] text-[var(--mut)]">
                                    Size <span className="font-bold text-amber-500">{item.size}</span> · Qty {item.quantity} · {formatINR(item.subtotal)}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <span
                            className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                              o.payment_method === 'prepaid'
                                ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                                : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                            }`}
                          >
                            {o.payment_method === 'prepaid' ? 'Prepaid (₹0 Del)' : 'COD (+₹60)'}
                          </span>

                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[10px] font-bold ${
                                o.payment_status === 'paid'
                                  ? 'text-emerald-500'
                                  : o.payment_status === 'pending_call'
                                  ? 'text-amber-500'
                                  : 'text-[var(--mut)]'
                              }`}
                            >
                              {o.payment_status === 'paid'
                                ? '● Paid'
                                : o.payment_status === 'pending_call'
                                ? '● Awaiting Call'
                                : '● COD Due'}
                            </span>
                          </div>

                          {o.payment_method === 'prepaid' && o.payment_status !== 'paid' && (
                            <button
                              onClick={() => handlePaymentStatusChange(o.id, 'paid')}
                              className="mt-1 px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-black text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                        </div>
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
          {/* Cloudinary Storage Integration Status Card */}
          <div className={`p-4 sm:p-5 rounded-2xl border ${
            storageInfo?.is_persistent
              ? 'bg-sky-500/5 border-sky-500/25 text-[var(--ink)]'
              : 'bg-amber-500/5 border-amber-500/25 text-[var(--ink)]'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  storageInfo?.is_persistent ? 'bg-sky-500/15 text-sky-500' : 'bg-amber-500/15 text-amber-500'
                }`}>
                  <Cloud size={18} />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      {storageInfo?.is_persistent ? 'Cloudinary CDN Storage Active' : 'Cloudinary Permanent Storage Config'}
                    </h4>
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                      storageInfo?.is_persistent ? 'bg-sky-500/20 text-sky-600 dark:text-sky-400' : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                    }`}>
                      {storageInfo?.is_persistent ? 'Permanent CDN' : 'Action Required'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--mut)] leading-relaxed">
                    {storageInfo?.is_persistent
                      ? 'All new jersey photos upload directly to Cloudinary global CDN and will permanently survive all Render container restarts and redeployments.'
                      : 'Render free tier erases local disk on every redeploy. Add your Cloudinary keys in Render Dashboard to activate permanent cloud photo storage.'}
                  </p>
                </div>
              </div>

              {!storageInfo?.is_persistent && (
                <a
                  href="https://cloudinary.com/users/register_free"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ink)] text-[var(--bg)] text-[11px] font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <span>Free Cloudinary</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>

            {!storageInfo?.is_persistent && (
              <div className="mt-3.5 pt-3 border-t border-amber-500/20 text-[11px] font-mono text-[var(--mut)] flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-sans font-semibold text-[var(--ink)] text-[10px] uppercase">Render Env Vars:</span>
                <span>CLOUDINARY_CLOUD_NAME</span>
                <span>CLOUDINARY_API_KEY</span>
                <span>CLOUDINARY_API_SECRET</span>
                <span className="text-amber-600 dark:text-amber-400">(or CLOUDINARY_URL)</span>
              </div>
            )}
          </div>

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
                    Stock Units *
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="50"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    required
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                  />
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

              <CategoryTagPicker
                categories={categories}
                selectedIds={newCatIds}
                onToggle={(catId) => toggleCategoryId(setNewCatIds, catId)}
              />

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                      Upload Jersey Photos (Select Multiple from Device) *
                    </label>
                    <span className="text-[11px] text-[var(--mut)]">
                      {imageFiles.length} photo{imageFiles.length === 1 ? '' : 's'} selected
                    </span>
                  </div>

                  {/* Multi-file Input Area */}
                  <div className="border border-dashed border-[var(--line)] hover:border-[var(--ink)]/60 rounded-2xl p-4 bg-[var(--bg)]/50 transition-colors">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[var(--card)] border border-[var(--line)] flex items-center justify-center text-[var(--ink)]">
                          <Upload size={18} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[var(--ink)]">
                            Select local photos from your device (PNG, WebP, JPG)
                          </p>
                          <p className="text-[11px] text-[var(--mut)]">
                            {storageInfo?.is_persistent
                              ? 'Uploaded directly to permanent Cloudinary CDN storage'
                              : 'Images are saved on backend storage'}
                          </p>
                        </div>
                      </div>

                      <label className="px-4 py-2 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all cursor-pointer shadow-sm">
                        <span>Browse Files</span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleSelectFiles(e.target.files)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Previews Strip */}
                    {imagePreviews.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[var(--line)]/60">
                        <p className="text-[11px] font-semibold text-[var(--mut)] mb-2">
                          Selected Photos (First image is Cover / Primary thumbnail):
                        </p>
                        <div className="flex flex-wrap gap-3">
                          {imagePreviews.map((previewUrl, idx) => (
                            <div
                              key={idx}
                              className="relative w-20 h-24 rounded-xl border border-[var(--line)] overflow-hidden bg-[var(--card)] group p-1 shadow-sm"
                            >
                              <img
                                src={previewUrl}
                                alt={`Preview ${idx + 1}`}
                                className="w-full h-full object-contain select-none"
                              />
                              {idx === 0 ? (
                                <span className="absolute top-1 left-1 bg-amber-500 text-black text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow">
                                  COVER
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimary(idx)}
                                  className="absolute inset-x-1 bottom-1 bg-black/75 hover:bg-black text-white text-[9px] font-semibold py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity text-center cursor-pointer"
                                >
                                  Set Cover
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveFile(idx)}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 cursor-pointer shadow"
                                title="Remove photo"
                              >
                                <X size={11} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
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
                  className="px-6 py-2.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Plus size={16} />
                  <span>{isAddingJersey ? 'Uploading & Adding...' : 'Add Jersey'}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="overflow-x-auto border border-[var(--line)] rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--card)] border-b border-[var(--line)] font-bold text-[var(--mut)]">
                  <th className="p-3.5">Images</th>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Price (₹)</th>
                  <th className="p-3.5">Stock Left</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {products.map((p) => {
                  const imgUrl = getImageUrl(p.thumbnail || p.images?.[0]);
                  const count = p.images?.length || 1;
                  return (
                    <tr key={p.id} className="hover:bg-[var(--card)]/40 transition-colors">
                      <td className="p-3.5">
                        <div className="relative inline-block">
                          <img
                            src={imgUrl}
                            alt={p.title}
                            className="w-12 h-14 object-contain bg-[#eee] dark:bg-[#222] rounded-lg p-0.5"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
                            }}
                          />
                          {count > 1 && (
                            <span className="absolute -top-1 -right-1 bg-amber-500 text-black text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow">
                              {count}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 font-bold text-[var(--ink)]">
                        {p.title}
                        <span className="block text-[10px] text-[var(--mut)] font-normal">
                          {p.brand} {count > 1 && `· ${count} photos`}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1">
                          {getProductCategories(p).map((cat) => (
                            <span
                              key={cat.id || cat.name}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--card)] border border-[var(--line)] text-[var(--ink)]"
                            >
                              {cat.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <input
                          type="number"
                          defaultValue={p.price}
                          onBlur={(e) => handlePriceUpdate(p, e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handlePriceUpdate(p, e.target.value)}
                          className="w-24 bg-[var(--bg)] border border-[var(--line)] rounded-lg px-2 py-1 text-xs font-bold"
                        />
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            defaultValue={p.stock ?? 50}
                            onBlur={(e) => handleStockUpdate(p, e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleStockUpdate(p, e.target.value)}
                            className="w-20 bg-[var(--bg)] border border-[var(--line)] rounded-lg px-2 py-1 text-xs font-bold text-center"
                            title="Edit stock and click away or press Enter"
                          />
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              (p.stock ?? 50) > 10
                                ? 'bg-green-500/10 text-green-500'
                                : (p.stock ?? 50) > 0
                                ? 'bg-amber-500/10 text-amber-500'
                                : 'bg-red-500/10 text-red-500'
                            }`}
                          >
                            {(p.stock ?? 50) > 0 ? `${p.stock ?? 50} left` : 'Out of Stock'}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            title="Edit Jersey & Photos"
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--ink)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Edit size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteJersey(p.id, p.title)}
                            className="px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Edit Jersey Modal (Manage photos, title, price, etc.) */}
          {editingProduct && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
              <div className="absolute inset-0" onClick={() => !isSavingEdit && setEditingProduct(null)} />
              <div className="relative bg-[var(--card)] text-[var(--ink)] w-full max-w-2xl rounded-3xl border border-[var(--line)] shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto z-10 space-y-6">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
                  <div className="flex items-center gap-2">
                    <Edit size={18} />
                    <h3 className="font-anton text-xl uppercase tracking-wider">
                      Edit Jersey: {editingProduct.title}
                    </h3>
                  </div>
                  <button
                    onClick={() => setEditingProduct(null)}
                    disabled={isSavingEdit}
                    className="p-1.5 rounded-full hover:bg-[var(--bg)] transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleSaveEdit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                        Jersey Title *
                      </label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        required
                        className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                        Price (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        required
                        className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                        Stock Units Left *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editStock}
                        onChange={(e) => setEditStock(e.target.value)}
                        required
                        className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                        Brand
                      </label>
                      <input
                        type="text"
                        value={editBrand}
                        onChange={(e) => setEditBrand(e.target.value)}
                        className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <CategoryTagPicker
                    categories={categories}
                    selectedIds={editCatIds}
                    onToggle={(catId) => toggleCategoryId(setEditCatIds, catId)}
                  />

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                    />
                  </div>

                  {/* Photo Management Section */}
                  <div className="space-y-3 pt-2 border-t border-[var(--line)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)]">
                        Manage Photos ({editExistingImages.length + editNewFiles.length} Total)
                      </span>
                      <label className="text-xs font-bold text-amber-500 hover:text-amber-400 cursor-pointer flex items-center gap-1">
                        <Upload size={13} />
                        <span>Add Local Photos</span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleSelectEditFiles(e.target.files)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Existing Photos */}
                    <div className="flex flex-wrap gap-3 p-3 rounded-2xl bg-[var(--bg)] border border-[var(--line)] min-h-[100px]">
                      {editExistingImages.map((img, idx) => {
                        const imgUrl = getImageUrl(img);
                        return (
                          <div
                            key={`exist-${idx}`}
                            className="relative w-20 h-24 rounded-xl border border-[var(--line)] overflow-hidden bg-[var(--card)] group p-1 shadow-sm"
                          >
                            <img
                              src={imgUrl}
                              alt={`Photo ${idx + 1}`}
                              className="w-full h-full object-contain select-none"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = DEFAULT_JERSEY_FALLBACK;
                              }}
                            />
                            {idx === 0 ? (
                              <span className="absolute top-1 left-1 bg-amber-500 text-black text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow">
                                COVER
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetExistingPrimary(idx)}
                                className="absolute inset-x-1 bottom-1 bg-black/75 hover:bg-black text-white text-[9px] font-semibold py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity text-center cursor-pointer"
                              >
                                Set Cover
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveExistingImage(idx)}
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 cursor-pointer shadow"
                              title="Delete photo"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        );
                      })}

                      {/* Newly selected files queued for upload */}
                      {editNewPreviews.map((previewUrl, idx) => (
                        <div
                          key={`new-${idx}`}
                          className="relative w-20 h-24 rounded-xl border-2 border-dashed border-amber-500 overflow-hidden bg-[var(--card)] group p-1 shadow-sm"
                        >
                          <img
                            src={previewUrl}
                            alt={`New ${idx + 1}`}
                            className="w-full h-full object-contain select-none"
                          />
                          <span className="absolute top-1 left-1 bg-blue-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow">
                            NEW
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEditNewFile(idx)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 cursor-pointer shadow"
                            title="Remove photo"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}

                      {editExistingImages.length === 0 && editNewPreviews.length === 0 && (
                        <div className="w-full text-center py-6 text-xs text-[var(--mut)]">
                          No photos remaining. Please select at least one photo.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-[var(--line)]">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      disabled={isSavingEdit}
                      className="px-5 py-2.5 rounded-xl text-xs font-semibold border border-[var(--line)] hover:bg-[var(--bg)] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingEdit}
                      className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer shadow-sm"
                    >
                      {isSavingEdit ? 'Saving Changes...' : 'Save Jersey'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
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

      {/* TAB 4: COUPONS & PROMOS (HIGH-SECURITY MASKED VAULT) */}
      {activeTab === 'coupons' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Security Architecture Notice */}
          <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-yellow-500/10 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0 mt-0.5">
              <Lock size={18} />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                <span>Cryptographic Coupon Protection Active</span>
              </h4>
              <p className="text-xs text-[var(--mut)] leading-relaxed">
                Coupon codes are strictly verified on the server side using salted SHA-256 hashes and AES-authenticated encryption.
                In this dashboard, codes are <strong>masked by default (e.g. GO**00)</strong> to prevent unauthorized exposure or shoulder-surfing.
                Click <strong>Reveal / Copy</strong> to decrypt and copy any specific code to your clipboard.
              </p>
            </div>
          </div>

          {/* Create New Coupon Form */}
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--line)]/60 pb-4">
              <Tag size={18} className="text-amber-500" />
              <h3 className="font-anton text-xl uppercase tracking-wider">
                Create New Secure Coupon
              </h3>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CHAMPION100"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    required
                    maxLength={30}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-mono uppercase tracking-wider outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Discount Type *
                  </label>
                  <select
                    value={newDiscountType}
                    onChange={(e) => setNewDiscountType(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)] cursor-pointer"
                  >
                    <option value="flat">Flat Rupee Amount (₹)</option>
                    <option value="percent">Percentage (%)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    {newDiscountType === 'flat' ? 'Discount Amount (₹) *' : 'Percentage (1-100%) *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={newDiscountType === 'percent' ? '100' : '99999'}
                    step="any"
                    placeholder={newDiscountType === 'flat' ? '100' : '15'}
                    value={newDiscountValue}
                    onChange={(e) => setNewDiscountValue(e.target.value)}
                    required
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Min Subtotal Required (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={newMinOrder}
                    onChange={(e) => setNewMinOrder(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)]"
                  />
                </div>

                {newDiscountType === 'percent' && (
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                      Max Discount Cap (₹)
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder="e.g. 250"
                      value={newMaxDiscount}
                      onChange={(e) => setNewMaxDiscount(e.target.value)}
                      className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)]"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Max Total Uses (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited if empty"
                    value={newMaxUses}
                    onChange={(e) => setNewMaxUses(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Max Uses Per Customer
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="1"
                    value={newMaxUsesPerUser}
                    onChange={(e) => setNewMaxUsesPerUser(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={newExpiresAt}
                    onChange={(e) => setNewExpiresAt(e.target.value)}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-[var(--ink)] cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] block mb-1.5">
                    Description / Note
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Match Day Special, Diwali Promotion"
                    value={newCouponDesc}
                    onChange={(e) => setNewCouponDesc(e.target.value)}
                    maxLength={100}
                    className="w-full bg-[var(--bg)] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isCreatingCoupon}
                  className="px-6 py-2.5 bg-[var(--ink)] text-[var(--bg)] rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <Plus size={15} />
                  <span>{isCreatingCoupon ? 'Creating...' : 'Create Secure Coupon'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Active Coupons List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-anton text-xl uppercase tracking-wider flex items-center gap-2">
                <span>Configured Coupons ({coupons.length})</span>
              </h3>
              <button
                onClick={loadDashboard}
                disabled={isLoadingData}
                className="px-3 py-1.5 border border-[var(--line)] rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-[var(--card)] transition-colors cursor-pointer"
              >
                <RefreshCw size={13} className={isLoadingData ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            {coupons.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {coupons.map((c) => {
                  const isRevealed = Boolean(revealedCodes[c.id]);
                  const displayCode = isRevealed ? revealedCodes[c.id] : c.code_masked;

                  return (
                    <div
                      key={c.id}
                      className={`border rounded-2xl p-4 sm:p-5 bg-[var(--card)]/40 transition-all shadow-xs space-y-3.5 ${
                        c.is_active ? 'border-[var(--line)]' : 'border-red-500/30 opacity-75'
                      }`}
                    >
                      {/* Top Row: Code Badge, Status Pill, Actions */}
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 rounded-xl text-xs font-mono font-bold tracking-wider uppercase border ${
                            isRevealed
                              ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-xs'
                              : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
                          }`}>
                            {displayCode}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRevealCoupon(c.id)}
                            title={isRevealed ? 'Hide code' : 'Decrypt & copy plaintext code'}
                            className="p-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--card)] text-[var(--mut)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                          >
                            {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>

                          {isRevealed && (
                            <button
                              type="button"
                              onClick={() => {
                                if (navigator.clipboard) {
                                  navigator.clipboard.writeText(revealedCodes[c.id]);
                                  onToast(`Copied "${revealedCodes[c.id]}" to clipboard!`);
                                }
                              }}
                              title="Copy code"
                              className="p-1.5 rounded-lg border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
                            >
                              <Copy size={14} />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            c.is_active
                              ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                              : 'bg-red-500/10 text-red-500 border border-red-500/20'
                          }`}>
                            {c.is_active ? 'Active' : 'Disabled'}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleToggleCoupon(c.id)}
                            title={c.is_active ? 'Disable coupon' : 'Activate coupon'}
                            className="p-1 text-[var(--mut)] hover:text-[var(--ink)] cursor-pointer"
                          >
                            {c.is_active ? (
                              <ToggleRight size={22} className="text-green-500" />
                            ) : (
                              <ToggleLeft size={22} className="text-red-400" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(c.id, c.code_masked)}
                            title="Delete coupon"
                            className="p-1.5 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer ml-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Description & Value */}
                      <div>
                        <div className="text-sm font-bold text-[var(--ink)]">
                          {c.discount_type === 'flat'
                            ? `Flat ${formatINR(c.discount_value)} OFF`
                            : `${c.discount_value}% OFF ${c.max_discount_amount ? `(Capped at ${formatINR(c.max_discount_amount)})` : ''}`}
                        </div>
                        {c.description && (
                          <p className="text-xs text-[var(--mut)] mt-0.5">{c.description}</p>
                        )}
                      </div>

                      {/* Usage & Requirements Info */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--line)]/50 text-[11px] text-[var(--mut)]">
                        <div>
                          <span>Min Subtotal: </span>
                          <strong className="text-[var(--ink)]">{formatINR(c.min_order_amount)}</strong>
                        </div>
                        <div>
                          <span>Uses: </span>
                          <strong className="text-[var(--ink)]">
                            {c.times_used} / {c.max_uses ? c.max_uses : '∞'}
                          </strong>
                        </div>
                        <div>
                          <span>Per User Limit: </span>
                          <strong className="text-[var(--ink)]">{c.max_uses_per_user} order(s)</strong>
                        </div>
                        <div>
                          <span>Expiry: </span>
                          <strong className="text-[var(--ink)]">
                            {c.expires_at ? new Date(c.expires_at).toLocaleDateString('en-IN') : 'No Expiry'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-[var(--line)] rounded-2xl p-8 text-center text-xs text-[var(--mut)] bg-[var(--card)]/20 space-y-2">
                <Tag size={28} className="mx-auto text-[var(--mut)] opacity-40" />
                <p className="font-semibold">No coupons configured yet.</p>
                <p>Use the form above to generate your first secure promo code.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CHANGE PASSWORD */}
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
