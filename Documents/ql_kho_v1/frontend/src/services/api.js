import axios from 'axios';

const hostname = window.location.hostname;
const apiPort = import.meta.env.VITE_API_PORT || '3001';
const API_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api/v1' : `${window.location.protocol}//${hostname}:${apiPort}/api/v1`);

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
