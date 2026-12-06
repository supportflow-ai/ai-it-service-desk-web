import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { normalizeError } from './httpError';

declare module 'axios' {
  interface AxiosRequestConfig {
    authMode?: 'anonymous' | 'session';
    requestSession?: { token: string; version: number };
    _retry?: boolean;
  }
}

interface RefreshedTokens {
  token: string;
  refreshToken?: string;
}

export interface ApiConfiguration {
  baseURL: string;
  getAccessToken: () => string | null;
  getRefreshToken?: () => string | null;
  getSessionVersion: () => number;
  onUnauthorized: (token: string, version: number) => void;
  onTokenRefreshed?: (token: string, refreshToken?: string) => void;
  refreshAccessToken?: (refreshToken: string) => Promise<RefreshedTokens | null>;
  /** Reloads the stored tokens, which another tab may have renewed meanwhile. */
  syncSession?: () => void;
}

let configuration: ApiConfiguration | undefined;
let refreshPromise: Promise<string | null> | null = null;

const REFRESH_LOCK = 'supportflow-session-refresh';

/**
 * The backend rotates refresh tokens and revokes the whole session when a used one comes back, so
 * tabs sharing the stored token must not refresh at the same time. Web Locks queue them across tabs;
 * without that API (old browsers, jsdom) only this tab is serialized, by `refreshPromise`.
 */
function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  return locks ? locks.request(REFRESH_LOCK, task) : task();
}

/** A token to retry with, or null when the session cannot be renewed. */
function renewSession(rejectedToken: string): Promise<string | null> {
  refreshPromise ??= withRefreshLock(async () => {
    if (!configuration?.refreshAccessToken || !configuration.getRefreshToken) return null;
    configuration.syncSession?.();
    // A session without a refresh token cannot be renewed: the 401 stands (and is ignored if the session moved on).
    const refreshToken = configuration.getRefreshToken();
    if (!refreshToken) return null;
    // Already renewed, by another tab or by a refresh that finished after this request was sent.
    const current = configuration.getAccessToken();
    if (current && current !== rejectedToken) return current;
    const result = await configuration.refreshAccessToken(refreshToken);
    if (!result?.token) return null;
    configuration.onTokenRefreshed?.(result.token, result.refreshToken);
    return result.token;
  })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

export const apiClient = axios.create({ headers: { 'Content-Type': 'application/json' }, timeout: 30_000 });

/** Called by App bootstrap, features, or by an isolated test, before requests are made. */
export function configureApiClient(options: Partial<ApiConfiguration>) {
  configuration = {
    baseURL: options.baseURL ?? configuration?.baseURL ?? '',
    getAccessToken: options.getAccessToken ?? configuration?.getAccessToken ?? (() => null),
    getRefreshToken: options.getRefreshToken ?? configuration?.getRefreshToken,
    getSessionVersion: options.getSessionVersion ?? configuration?.getSessionVersion ?? (() => 0),
    onUnauthorized: options.onUnauthorized ?? configuration?.onUnauthorized ?? (() => {}),
    onTokenRefreshed: options.onTokenRefreshed ?? configuration?.onTokenRefreshed,
    refreshAccessToken: options.refreshAccessToken ?? configuration?.refreshAccessToken,
    syncSession: options.syncSession ?? configuration?.syncSession,
  };
  if (options.baseURL) {
    apiClient.defaults.baseURL = options.baseURL;
  }
}

apiClient.interceptors.request.use((request) => {
  if (!configuration) throw new Error('HTTP client must be configured before use.');
  const token = request.authMode === 'anonymous' ? null : configuration.getAccessToken();
  if (token) {
    request.headers.Authorization = `Bearer ${token}`;
    request.requestSession = { token, version: configuration.getSessionVersion() };
  }
  return request;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const config = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

      // 401 on anonymous request (e.g. login credentials incorrect) -> don't try refresh
      if (config?.authMode === 'anonymous') {
        return Promise.reject(normalizeError(error));
      }

      const session = config?.requestSession;
      if (config && session && !config._retry && configuration?.refreshAccessToken && configuration.getRefreshToken) {
        config._retry = true;
        try {
          const newToken = await renewSession(session.token);
          if (newToken) {
            config.headers.Authorization = `Bearer ${newToken}`;
            config.requestSession = { token: newToken, version: configuration.getSessionVersion() };
            return apiClient(config);
          }
          configuration.onUnauthorized(session.token, session.version);
        } catch (refreshError) {
          return Promise.reject(normalizeError(refreshError));
        }
      } else if (session) {
        configuration?.onUnauthorized(session.token, session.version);
      }
    }

    return Promise.reject(normalizeError(error));
  },
);
