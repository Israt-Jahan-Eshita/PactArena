import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject JWT Bearer Token if present
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('pactarena_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor to handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && error?.response?.status === 401) {
      const requestUrl = error?.config?.url || '';
      // Avoid redirect loop on login/register/demo-switch endpoints
      if (
        !requestUrl.includes('/api/auth/login') &&
        !requestUrl.includes('/api/auth/register') &&
        !requestUrl.includes('/api/auth/demo-switch')
      ) {
        localStorage.removeItem('pactarena_token');
        window.dispatchEvent(new Event('pactarena:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);
