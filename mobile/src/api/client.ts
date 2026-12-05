import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as Keychain from 'react-native-keychain';
import { API_URL } from '../config';

/**
 * Token transport for the native app:
 *  - access token  → memory only, sent as Bearer header
 *  - refresh token → Android Keystore via react-native-keychain (no cookie jar in RN)
 * The `X-Medix-Client: mobile` header asks the API to return the refresh token in the body.
 */
const KEYCHAIN_SERVICE = 'medix.refresh';
const CLIENT_HEADERS = { 'X-Medix-Client': 'mobile' };

let accessToken: string | null = null;
let onExpired: () => void = () => {};
export const getAccessToken = () => accessToken;
export const setAccessToken = (t: string | null) => {
  accessToken = t;
};
export const setOnSessionExpired = (fn: () => void) => {
  onExpired = fn;
};

export async function saveRefreshToken(token: string) {
  await Keychain.setGenericPassword('medix', token, { service: KEYCHAIN_SERVICE });
}
export async function loadRefreshToken(): Promise<string | null> {
  const c = await Keychain.getGenericPassword({ service: KEYCHAIN_SERVICE });
  return c ? c.password : null;
}
export async function clearRefreshToken() {
  await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
}

export const api = axios.create({ baseURL: API_URL, timeout: 30000, headers: CLIENT_HEADERS });

api.interceptors.request.use((cfg) => {
  if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
  return cfg;
});

let refreshing: Promise<string> | null = null;
/** Single-flight refresh: concurrent 401s wait for one refresh call. Rotates the stored refresh token. */
export function refreshAccessToken(): Promise<string> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = await loadRefreshToken();
      if (!refreshToken) throw new Error('NO_REFRESH_TOKEN');
      const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken }, { headers: CLIENT_HEADERS, timeout: 30000 });
      setAccessToken(data.accessToken);
      if (data.refreshToken) await saveRefreshToken(data.refreshToken);
      return data.accessToken as string;
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

type Retryable = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as Retryable | undefined;
    const status = error.response?.status;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (original && status === 401 && !original._retry && !isAuthCall && accessToken) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        setAccessToken(null);
        await clearRefreshToken().catch(() => {});
        onExpired();
      }
    }
    return Promise.reject(error);
  },
);

/** Friendly Arabic message for any API error (the backend already returns Arabic messages). */
export function errorMessage(err: unknown): string {
  const e = err as AxiosError<{ message?: string; error?: string; details?: string[] }>;
  if (!e) return 'حدث خطأ غير متوقع، حاول مرة أخرى';
  if (e.code === 'ERR_NETWORK' || e.code === 'ECONNABORTED') return 'تعذّر الاتصال بالخادم، تأكد من الإنترنت وحاول مرة أخرى';
  const data = e.response?.data;
  if (data?.details?.length && data.error === 'VALIDATION_ERROR') return data.details.join('، ');
  return data?.message || 'حدث خطأ غير متوقع، حاول مرة أخرى';
}

export const errorCode = (err: unknown) => (err as AxiosError<{ error?: string }>)?.response?.data?.error;
