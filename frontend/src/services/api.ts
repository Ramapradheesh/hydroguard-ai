import axios, { AxiosError } from 'axios';

const getBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl) return '/api';
  return envUrl.endsWith('/api') ? envUrl : `${envUrl.replace(/\/$/, '')}/api`;
};

export const api = axios.create({
  baseURL: getBaseUrl(),

  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor to attach JWT Bearer token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hydroguard_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors and 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Array<{ field: string; message: string }> }>) => {
    if (error.response?.status === 401) {
      // If token expired or blacklisted, clear storage
      const token = localStorage.getItem('hydroguard_token');
      if (token) {
        localStorage.removeItem('hydroguard_token');
        localStorage.removeItem('hydroguard_user');
        // Notify application components of session expiration
        window.dispatchEvent(new Event('auth:unauthorized'));
      }
    }

    // Extract user-friendly error message
    let errorMessage = 'An unexpected error occurred. Please try again.';
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message) {
      errorMessage = error.message;
    }

    // Attach human readable message to error for easy consumption
    (error as any).friendlyMessage = errorMessage;

    return Promise.reject(error);
  }
);

export default api;
