import axios, { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

// Extend Axios request config for custom flags
interface CustomAxiosConfig extends InternalAxiosRequestConfig {
  _isSilent?: boolean;
  _skipErrorLog?: boolean;
  _skipErrorToast?: boolean;
}

const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 20000,
  withCredentials: true,
  validateStatus: (status) => status >= 200 && status < 300 || status === 401
});

// Interceptor for attaching Authorization token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor for handling global errors and token expiration
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Treat 401 on /auth/me as a silent failure (user not logged in)
    if (response.config.url?.includes('/auth/me') && response.status === 401) {
      return Promise.reject({ ...response, _isSilent: true });
    }
    return response;
  },
  (error) => {
    const config = error.config as CustomAxiosConfig;

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login' && !config?._isSilent) {
        window.location.href = '/login';
      }
    }

    // Network errors
    if (!error.response && !config?._skipErrorToast) {
      console.error('❌ Network Error: Cannot connect to backend server');
    }

    return Promise.reject(error);
  }
);

export default api;
