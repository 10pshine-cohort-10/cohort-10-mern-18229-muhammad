import axios, { AxiosError } from 'axios';

const TOKEN_KEY = 'notes_app_token';

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

/** Fired when the API rejects our token so the app can log the user out. */
export const SESSION_EXPIRED_EVENT = 'notes-app:session-expired';

export const apiClient = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

apiClient.interceptors.request.use((request) => {
  const token = tokenStorage.get();
  if (token) {
    request.headers.Authorization = `Bearer ${token}`;
  }
  return request;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/signup');
    if (error.response?.status === 401 && !isAuthCall && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

interface ApiErrorBody {
  message?: string;
  details?: { field?: string; message: string }[];
}

/** Turns any thrown value into a message that is safe to show the user. */
export const getErrorMessage = (error: unknown, fallback = 'Something went wrong'): string => {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (body?.details && body.details.length > 0) {
      return body.details.map((d) => d.message).join('. ');
    }
    if (body?.message) {
      return body.message;
    }
    if (!error.response) {
      return 'Cannot reach the server. Please check your connection.';
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
};
