/**
 * authService.js
 * ───────────────
 * PERUBAHAN UTAMA: token sekarang disimpan di DUA tempat:
 *   1. localStorage  → dipakai axios interceptor (client-side request)
 *   2. cookie        → dipakai middleware.js (server-side check)
 *
 * Tanpa cookie, middleware tidak akan pernah tahu user sudah login,
 * karena middleware berjalan di server dan tidak punya akses ke localStorage.
 */
import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else {
    config.headers['Content-Type'] = 'application/json';
  }
  return config;
});

function setCookie(name, value, days = 1) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax${secure}`;
}

function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

function persistSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  setCookie('token', token, 1); 
}

export const login = async (email, password) => {
  try {
    const response = await api.post('/users/login', { email, password });
    const { token, user } = response.data;

    if (token && user) {
      persistSession(token, user);
    }

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || 'Terjadi kesalahan saat login'
    );
  }
};

export const register = async (userData) => {
  try {
    const response = await api.post('/users/register', userData);
    const { token, user } = response.data;

    if (token && user) {
      persistSession(token, user);
    }

    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || 'Terjadi kesalahan saat mendaftar'
    );
  }
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  deleteCookie('token'); 
};

export const getCurrentUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

export const isAuthenticated = () => {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem('token'));
};

export default api;
