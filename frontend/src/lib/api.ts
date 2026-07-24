import axios from 'axios';
import { toast } from 'sonner';

/** Axios instance pre-configured with base URL and JSON content type. */
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  headers: { 'Content-Type': 'application/json' },
});

/** Attach Bearer token from storage to every outgoing request. */
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

/** Handle 401 by clearing token and redirecting; display other errors via toast. */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      window.location.href = '/auth';
    } else {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'An unexpected error occurred';
      if (typeof window !== 'undefined') {
        toast.error(message);
      }
    }
    return Promise.reject(error);
  }
);

/** Persist or remove the auth token in localStorage. */
export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

export default api;
