import axios from 'axios';

let inMemoryToken = '';

export function setAuthToken(token) {
  inMemoryToken = token || '';
}

export function getAuthToken() {
  return inMemoryToken;
}

const rawApiUrl = typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
  ? String(import.meta.env.VITE_API_URL).trim().replace(/\/+$/, '')
  : '';

const baseURL = rawApiUrl ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`) : '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const contentType = String(response.headers?.['content-type'] || '');
    if (contentType.includes('text/html')) {
      return Promise.reject(
        new Error(
          'Backend API unreachable (received HTML instead of JSON). Ensure the Node server is running or VITE_API_URL is set.'
        )
      );
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}
