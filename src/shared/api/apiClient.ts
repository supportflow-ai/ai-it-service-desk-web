import { withRefreshLease } from './refreshLease';
import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import { AppError, normalizeError } from './httpError';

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
  onUnauthorized: (token: string, version: number, coordinationFailed?: boolean) => void;
  onTokenRefreshed?: (token: string, refreshToken?: string) => boolean;
  refreshAccessToken?: (refreshToken: string) => Promise<RefreshedTokens | null>;
  /** Reloads the stored tokens, which another tab may have renewed meanwhile. */
  syncSession?: () => void;
}

let configuration: ApiConfiguration | undefined;
const refreshes = new Map<number, Promise<string | null>>();

const REFRESH_LOCK = 'supportflow-session-refresh';

/**
 * The backend rotates refresh tokens and revokes the whole session when a used one comes back, so
 * tabs sharing the stored token must not refresh at the same time. Web Locks queue them across tabs;
 * older browsers use an IndexedDB lease. Non-browser tests only have the per-version promise.
 */
class CoordinationError extends AppError {
  constructor() { super('Không thể đồng bộ phiên giữa các tab. Vui lòng đăng nhập lại.', 'session-lock'); }
}

export async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  let entered = false;
  const run = () => { entered = true; return task(); };
  try {
    if (navigator.locks) return await navigator.locks.request(REFRESH_LOCK, { signal: AbortSignal.timeout(22000) }, run);
    if (typeof indexedDB !== 'undefined') return await withRefreshLease(run);
    throw new CoordinationError();
  } catch (error) {
    if (entered) throw error;
    throw new CoordinationError();
  }
}

/** A token to retry with, or null when the session cannot be renewed. */
function renewSession(rejectedToken: string, version: number): Promise<string | null> {
  if (!configuration?.getRefreshToken?.()) return Promise.resolve(null);
  const pending = refreshes.get(version);
  if (pending) return pending;
  const refreshPromise = withRefreshLock(async () => {
    if (!configuration?.refreshAccessToken || !configuration.getRefreshToken) return null;
    configuration.syncSession?.();
    if (configuration.getSessionVersion() !== version) return null;
    // A session without a refresh token cannot be renewed: the 401 stands (and is ignored if the session moved on).
    const refreshToken = configuration.getRefreshToken();
    if (!refreshToken) return null;
    // Already renewed, by another tab or by a refresh that finished after this request was sent.
    const current = configuration.getAccessToken();
    if (current && current !== rejectedToken) return current;
    const result = await configuration.refreshAccessToken(refreshToken);
    configuration.syncSession?.();
    if (configuration.getSessionVersion() !== version) return null;
    if (configuration.getRefreshToken() !== refreshToken) return configuration.getAccessToken();
    if (!result?.token) return null;
    if (!configuration.onTokenRefreshed?.(result.token, result.refreshToken)) return null;
    return configuration.getAccessToken() === result.token ? result.token : null;
  })
    .finally(() => {
      refreshes.delete(version);
    });
  refreshes.set(version, refreshPromise);
  return refreshPromise;
}

export const apiClient = axios.create({ withCredentials: true, headers: { 'Content-Type': 'application/json' }, timeout: 30_000 });

/** Replace the complete configuration so isolated clients never inherit stale callbacks. */
export function configureApiClient(options: ApiConfiguration) {
  configuration = options;
  apiClient.defaults.baseURL = options.baseURL;
}

apiClient.interceptors.request.use((request) => {
  if (!configuration) throw new Error('HTTP client must be configured before use.');
  if (request._retry && request.requestSession?.version !== configuration.getSessionVersion()) {
    throw new axios.CanceledError('Session changed');
  }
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
          const newToken = await renewSession(session.token, session.version);
          if (configuration.getSessionVersion() !== session.version) return Promise.reject(normalizeError(error));
          if (newToken) {
            config.headers.Authorization = `Bearer ${newToken}`;
            config.requestSession = { token: newToken, version: configuration.getSessionVersion() };
            return apiClient(config);
          }
          await configuration.onUnauthorized(session.token, session.version);
        } catch (refreshError) {
          if (refreshError instanceof CoordinationError) {
            configuration.syncSession?.();
            await configuration.onUnauthorized(session.token, session.version, true);
          }
          return Promise.reject(normalizeError(refreshError));
        }
      } else if (session) {
        await configuration?.onUnauthorized(session.token, session.version);
      }
    }

    return Promise.reject(normalizeError(error));
  },
);
