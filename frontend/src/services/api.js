import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? 'http://localhost:5000/api' : '');
if (!apiBaseUrl) {
  throw new Error('VITE_API_URL must be configured for production builds.');
}

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fixo-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('fixo-token')) {
      localStorage.removeItem('fixo-token');
      window.dispatchEvent(new Event('fixo:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export default api;
