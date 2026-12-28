import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

// Event listeners to inform UI when Render backend is waking up
let coldStartListeners = [];
export const onColdStartStatus = (callback) => {
  coldStartListeners.push(callback);
  return () => {
    coldStartListeners = coldStartListeners.filter((cb) => cb !== callback);
  };
};

const notifyColdStart = (isColdStarting, message = '') => {
  coldStartListeners.forEach((cb) => cb({ isColdStarting, message }));
};

const client = axios.create({
  baseURL: API_BASE,
  timeout: 65000, // 65 seconds allows Render cold starts (typically 45-55s) to complete
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject JWT token if stored
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('jersico_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor with auto-retry for Render sleep & cold starts (502, 503, 504, timeout)
client.interceptors.response.use(
  (response) => {
    notifyColdStart(false);
    return response;
  },
  async (error) => {
    const config = error.config;
    if (!config || config.__isRetryHandled || (config.__retryCount || 0) >= 3) {
      notifyColdStart(false);
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const isColdStartStatus = status === 502 || status === 503 || status === 504;
    const isNetworkOrTimeout =
      !error.response ||
      error.code === 'ECONNABORTED' ||
      error.message?.includes('timeout') ||
      error.message?.includes('Network Error');

    // Only retry safe GET requests automatically
    const isGet = (config.method || 'get').toLowerCase() === 'get';

    if (isGet && (isColdStartStatus || isNetworkOrTimeout)) {
      config.__retryCount = (config.__retryCount || 0) + 1;
      notifyColdStart(
        true,
        `Waking up free server (attempt ${config.__retryCount}/3)...`
      );

      const delay = config.__retryCount * 2500; // 2.5s, 5s, 7.5s
      console.warn(`[API] Render cold start detected (${status || error.code}). Retrying in ${delay / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return client(config);
    }

    notifyColdStart(false);
    return Promise.reject(error);
  }
);

// Crisp inline SVG fallback for football jersey
export const DEFAULT_JERSEY_FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <defs>
    <linearGradient id="jerseyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="stripeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#ef4444" stop-opacity="0.3"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="#f8fafc"/>
  <!-- Jersey Body -->
  <path d="M 140 80 L 80 120 L 110 170 L 140 150 L 140 320 L 260 320 L 260 150 L 290 170 L 320 120 L 260 80 C 240 110 160 110 140 80 Z" fill="url(#jerseyGrad)" stroke="#334155" stroke-width="4"/>
  <!-- Decorative Stripes -->
  <path d="M 175 110 L 175 320 M 200 110 L 200 320 M 225 110 L 225 320" stroke="url(#stripeGrad)" stroke-width="12" stroke-linecap="round"/>
  <!-- Collar -->
  <path d="M 160 80 C 180 105 220 105 240 80" fill="none" stroke="#e2e8f0" stroke-width="5" stroke-linecap="round"/>
  <!-- Crest Icon -->
  <circle cx="175" cy="150" r="10" fill="#fbbf24"/>
  <!-- Text -->
  <text x="200" y="360" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#64748b" text-anchor="middle" letter-spacing="1.5">JERSICO MATCH KIT</text>
</svg>
`);

// Helper to resolve full image URLs with strict URI scheme validation
export const getImageUrl = (url) => {
  if (!url) return DEFAULT_JERSEY_FALLBACK;
  const clean = String(url).replace(/\\/g, '/').trim();
  if (!clean) return DEFAULT_JERSEY_FALLBACK;

  const lower = clean.toLowerCase();
  // Reject dangerous scripting URI schemes
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/')
  ) {
    return DEFAULT_JERSEY_FALLBACK;
  }

  // Safe data URIs (images only) or absolute HTTP/HTTPS links
  if (
    clean.startsWith('data:image/') ||
    clean.startsWith('http://') ||
    clean.startsWith('https://')
  ) {
    return clean;
  }

  // Relative static asset paths from local backend
  if (clean.startsWith('/') || clean.startsWith('static/')) {
    return `${API_BASE}${clean.startsWith('/') ? '' : '/'}${clean}`;
  }

  return DEFAULT_JERSEY_FALLBACK;
};

// Currency formatter
export const formatINR = (num) => '₹' + Number(num || 0).toLocaleString('en-IN');

// Robust API Error Normalizer: guarantees a clean human-readable string so React never crashes on object/array detail
export const formatErrorMessage = (err, fallback = 'An unexpected error occurred. Please try again.') => {
  if (!err) return fallback;
  if (typeof err === 'string') return err;

  const detail = err.response?.data?.detail;

  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const formatted = detail
      .map((item) => {
        if (!item) return '';
        if (typeof item === 'string') return item;
        if (typeof item === 'object') {
          const loc = Array.isArray(item.loc) ? item.loc.filter((part) => part !== 'body').join(' -> ') : '';
          const msg = item.msg || item.message || JSON.stringify(item);
          return loc ? `${loc}: ${msg}` : msg;
        }
        return String(item);
      })
      .filter(Boolean);

    if (formatted.length > 0) {
      return formatted.join(' · ');
    }
  }

  if (detail && typeof detail === 'object') {
    return detail.msg || detail.message || JSON.stringify(detail);
  }

  if (err.response?.data?.message && typeof err.response.data.message === 'string') {
    return err.response.data.message;
  }

  if (err.message && typeof err.message === 'string') {
    return err.message;
  }

  return fallback;
};

// Helper to normalize one or multiple category tags on a jersey
export const getProductCategories = (product) => {
  if (!product) return [];
  if (Array.isArray(product.categories) && product.categories.length > 0) {
    return product.categories.filter((c) => c && c.name);
  }
  if (product.category && product.category.name) {
    return [product.category];
  }
  return [];
};

// Products API (limit <= 0 or omitted loads the entire catalog without any 100-item cap)
export const fetchProducts = async (page = 1, limit = 0, search = '') => {
  const params = {};
  if (limit && limit > 0) {
    params.page = page;
    params.limit = limit;
  }
  if (search) {
    params.search = search;
  }
  const res = await client.get('/products/', { params });
  return res.data?.data || [];
};

export const fetchProductById = async (id) => {
  const res = await client.get(`/products/${id}`);
  return res.data?.data;
};

export const createProduct = async (productData) => {
  const res = await client.post('/products/', productData);
  return res.data?.data;
};

export const updateProduct = async (id, productData) => {
  const res = await client.put(`/products/${id}`, productData);
  return res.data?.data;
};

export const deleteProduct = async (id) => {
  const res = await client.delete(`/products/${id}`);
  return res.data?.data;
};

export const uploadProductImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await client.post('/products/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.url;
};

export const uploadProductImages = async (files) => {
  if (!files || files.length === 0) return [];
  const formData = new FormData();
  Array.from(files).forEach((f) => {
    formData.append('files', f);
  });
  const res = await client.post('/products/upload-multiple', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.urls || (res.data?.url ? [res.data.url] : []);
};

export const fetchStorageStatus = async () => {
  try {
    const res = await client.get('/products/storage-status');
    return res.data;
  } catch {
    return { provider: 'local_disk', is_persistent: false };
  }
};

// Categories API
export const fetchCategories = async () => {
  const res = await client.get('/categories/');
  return res.data?.data || [];
};

export const createCategory = async (name) => {
  const res = await client.post('/categories/', { name });
  return res.data?.data;
};

export const deleteCategory = async (id) => {
  const res = await client.delete(`/categories/${id}`);
  return res.data?.data;
};

// Orders API
export const placeOrder = async (orderData) => {
  const res = await client.post('/orders/', orderData);
  return res.data?.data;
};

export const fetchMyOrders = async (query = {}) => {
  const params = {};
  if (typeof query === 'string') {
    if (query.includes('@')) {
      params.email = query.trim();
    } else {
      params.order_ids = query.trim();
    }
  } else if (typeof query === 'object' && query !== null) {
    if (query.email) params.email = query.email.trim();
    if (query.orderIds) {
      params.order_ids = Array.isArray(query.orderIds) ? query.orderIds.join(',') : query.orderIds;
    }
    if (query.order_ids) {
      params.order_ids = Array.isArray(query.order_ids) ? query.order_ids.join(',') : query.order_ids;
    }
  }
  const res = await client.get('/orders/my-orders', { params });
  return res.data?.data || [];
};

export const fetchOrderById = async (orderId) => {
  const cleanId = String(orderId || '').trim().toUpperCase();
  const res = await client.get(`/orders/track/${encodeURIComponent(cleanId)}`);
  return res.data?.data;
};

export const cancelOrder = async (orderId, authInfo = {}) => {
  const params = {};
  if (typeof authInfo === 'string') {
    if (authInfo.includes('@')) {
      params.email = authInfo.trim();
    } else {
      params.phone = authInfo.trim();
    }
  } else if (typeof authInfo === 'object' && authInfo !== null) {
    if (authInfo.email) params.email = authInfo.email.trim();
    if (authInfo.phone) params.phone = authInfo.phone.trim();
  }
  const cleanId = String(orderId || '').trim().toUpperCase();
  const res = await client.put(`/orders/${encodeURIComponent(cleanId)}/cancel`, null, { params });
  return res.data?.data;
};

export const fetchAdminOrders = async (status) => {
  const params = status ? { status } : {};
  const res = await client.get('/orders/', { params });
  return res.data?.data || [];
};

export const updateOrderStatus = async (orderId, newStatus) => {
  const res = await client.put(`/orders/${orderId}/status`, { status: newStatus });
  return res.data?.data;
};

export const updateOrderPaymentStatus = async (orderId, paymentStatus) => {
  const res = await client.put(`/orders/${orderId}/payment-status`, { payment_status: paymentStatus });
  return res.data?.data;
};

export const fetchStats = async () => {
  const res = await client.get('/orders/stats');
  return res.data;
};

// Auth API
export const loginAdmin = async (username, password) => {
  const formData = new URLSearchParams();
  formData.append('username', username);
  formData.append('password', password);
  
  const res = await client.post('/auth/login', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  return res.data;
};

export const changeAdminPassword = async (current_password, new_password) => {
  const res = await client.put('/auth/change-password', {
    current_password,
    new_password,
  });
  return res.data;
};

export const deleteOrder = async (orderId) => {
  const res = await client.delete(`/orders/${orderId}`);
  return res.data;
};

// Health ping helper
export const pingBackend = async () => {
  try {
    const res = await client.get('/health', { timeout: 15000 });
    return res.data;
  } catch {
    return null;
  }
};



// Google Auth Sync & Database Role Resolution
export const syncGoogleUser = async ({ idToken, email, name, photoURL }) => {
  const res = await client.post('/auth/google-sync', {
    id_token: idToken || '',
    email: email || '',
    name: name || '',
    photo_url: photoURL || '',
  });
  return res.data;
};

// Coupons API
export const validateCoupon = async ({ code, subtotal, bundle_discount = 0, user_email = '' }) => {
  const res = await client.post('/coupons/validate', {
    code: String(code || '').trim(),
    subtotal: Number(subtotal || 0),
    bundle_discount: Number(bundle_discount || 0),
    user_email: user_email ? String(user_email).trim() : null,
  });
  return res.data;
};

export const fetchAdminCoupons = async () => {
  const res = await client.get('/coupons/');
  return res.data || [];
};

export const createAdminCoupon = async (couponData) => {
  const res = await client.post('/coupons/', couponData);
  return res.data;
};

export const revealAdminCoupon = async (couponId) => {
  const res = await client.post(`/coupons/${couponId}/reveal`);
  return res.data;
};

export const toggleAdminCoupon = async (couponId) => {
  const res = await client.patch(`/coupons/${couponId}/toggle`);
  return res.data;
};

export const deleteAdminCoupon = async (couponId) => {
  const res = await client.delete(`/coupons/${couponId}`);
  return res.data;
};
