import axios, { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

// API Base Configuration - Use relative URL for proxy support in development
// Production uses the backend URL directly
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '' : 'https://e-commerce.digitalep.net');
const API_TIMEOUT = 10000;

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token store — sessionStorage (oturum) veya localStorage (beni hatırla)
const TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

const sanitizeStoredToken = (value: string | null): string | null => {
  if (!value || value === 'undefined' || value === 'null') return null;
  return value;
};

const readStoredToken = (key: string): string | null =>
  sanitizeStoredToken(sessionStorage.getItem(key)) ??
  sanitizeStoredToken(localStorage.getItem(key)) ??
  null;

let _accessToken: string | null = readStoredToken(TOKEN_KEY);
let _refreshToken: string | null = readStoredToken(REFRESH_TOKEN_KEY);
let _tokenPersistent = localStorage.getItem(TOKEN_KEY) !== null;

// Called exclusively by AuthContext to keep the store in sync with React state
export const setTokens = (
  accessToken: string,
  refreshToken: string,
  persistent = true
): void => {
  _accessToken = accessToken;
  _refreshToken = refreshToken;
  _tokenPersistent = persistent;

  const primary = persistent ? localStorage : sessionStorage;
  const secondary = persistent ? sessionStorage : localStorage;

  primary.setItem(TOKEN_KEY, accessToken);
  primary.setItem(REFRESH_TOKEN_KEY, refreshToken);
  secondary.removeItem(TOKEN_KEY);
  secondary.removeItem(REFRESH_TOKEN_KEY);
};

export const isTokenPersistent = (): boolean => _tokenPersistent;

export const clearTokens = (): void => {
  _accessToken = null;
  _refreshToken = null;
  _tokenPersistent = true;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
};

export const getInitialTokens = (): { accessToken: string | null; refreshToken: string | null } => ({
  accessToken: readStoredToken(TOKEN_KEY),
  refreshToken: readStoredToken(REFRESH_TOKEN_KEY),
});

export const getToken = (): string | null => _accessToken;

export const getRefreshToken = (): string | null => _refreshToken;

// Request Interceptor - Add token to requests
apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor - Handle token refresh
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // If 401 error and not already retrying (skip auth endpoints like /login, /register, /refresh)
    const reqUrl = originalRequest?.url || '';
    const isAuthEndpoint =
      reqUrl.startsWith('/login') ||
      reqUrl.startsWith('/register') ||
      reqUrl.startsWith('/refresh');

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      try {
        const refreshToken = getRefreshToken();
        if (!refreshToken) {
          return Promise.reject(error);
        }

        // Attempt to refresh token
        const response = await axios.post(`${API_BASE_URL}/refresh`, {
          refreshToken,
        });

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;

        // Save new tokens
        setTokens(newAccessToken, newRefreshToken, isTokenPersistent());

        // Retry original request with new token
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        return apiClient(originalRequest);
      } catch (refreshError) {
        // Refresh failed — clear in-memory tokens and redirect to login
        clearTokens();

        // Only redirect if not already on login page
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Helper function to handle API errors
const IDENTITY_ERROR_MAP: Record<string, string> = {
  PasswordTooShort: 'Şifre en az 6 karakter olmalıdır.',
  PasswordRequiresNonAlphanumeric: 'Şifre en az 1 özel karakter (!, @, #, . vb.) içermelidir.',
  PasswordRequiresDigit: 'Şifre en az 1 rakam (0-9) içermelidir.',
  PasswordRequiresLower: 'Şifre en az 1 küçük harf (a-z) içermelidir.',
  PasswordRequiresUpper: 'Şifre en az 1 büyük harf (A-Z) içermelidir.',
  DuplicateUserName: 'Bu e-posta adresi zaten kayıtlı. Giriş yapmayı deneyin.',
  DuplicateEmail: 'Bu e-posta adresi zaten kayıtlı. Giriş yapmayı deneyin.',
  InvalidEmail: 'Geçerli bir e-posta adresi girin.',
};

export const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      // Server responded with error status
      const data = error.response.data as {
        detail?: string;
        title?: string;
        message?: string;
        errors?: Record<string, string[]>;
      };
      console.error('API Error Response:', {
        status: error.response.status,
        data: error.response.data,
        url: error.config?.url
      });

      if (data?.errors && typeof data.errors === 'object') {
        const translated = Object.entries(data.errors)
          .map(([code, msgs]) => IDENTITY_ERROR_MAP[code] || msgs?.[0] || code)
          .filter(Boolean);
        if (translated.length > 0) {
          return translated.join(' ');
        }
      }

      if (error.response.status === 401 && data?.detail === 'Failed') {
        return 'E-posta adresi veya şifre hatalı.';
      }
      if (error.response.status === 401 && data?.detail === 'NotAllowed') {
        return 'Giriş izni yok. E-posta doğrulamanızı kontrol edin.';
      }
      if (error.response.status === 401 && data?.detail === 'LockedOut') {
        return 'Çok fazla hatalı deneme nedeniyle hesabınız geçici olarak kilitlendi.';
      }

      return data.message || data.detail || data.title || `Sunucu hatası: ${error.response.status}`;
    } else if (error.request) {
      // Request made but no response received
      console.error('API Error - No Response:', {
        url: error.config?.url,
        method: error.config?.method,
        baseURL: error.config?.baseURL,
        message: error.message
      });
      return `Sunucuya bağlanılamadı (${error.config?.baseURL}${error.config?.url}). Lütfen sunucunun çalıştığından ve CORS ayarlarının doğru olduğundan emin olun.`;
    } else {
      // Request setup error
      console.error('API Error - Request Setup:', error.message);
      return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Beklenmeyen bir hata oluştu';
};

export default apiClient;