import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

const client = axios.create({
  baseURL: API_BASE,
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

// Helper to resolve full image URLs
export const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

// Currency formatter
export const formatINR = (num) => '₹' + Number(num || 0).toLocaleString('en-IN');

// Products API
export const fetchProducts = async (page = 1, limit = 50, search = '') => {
  const res = await client.get('/products/', { params: { page, limit, search } });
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

// Categories API
export const fetchCategories = async () => {
  const res = await client.get('/categories/', { params: { limit: 100 } });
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

export const fetchMyOrders = async (phone) => {
  const res = await client.get('/orders/my-orders', { params: { phone } });
  return res.data?.data || [];
};

export const fetchOrderById = async (orderId) => {
  const res = await client.get(`/orders/track/${orderId}`);
  return res.data?.data;
};

export const cancelOrder = async (orderId, phone) => {
  const params = phone ? { phone } : {};
  const res = await client.put(`/orders/${orderId}/cancel`, null, { params });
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
