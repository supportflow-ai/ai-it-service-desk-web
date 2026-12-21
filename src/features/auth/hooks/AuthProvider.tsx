import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { authApi } from '../api/authApi';
import { authKeys } from '../api/authQueries';
import { withRefreshLock } from '@/shared/api/apiClient';
import { expireCurrent, logoutCurrent, sessionStore } from '../lib/sessionStore';
import { AuthContext, type AuthContextValue } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot);
  const queryClient = useQueryClient();
  useEffect(() => sessionStore.subscribe(() => {
    void queryClient.cancelQueries();
    queryClient.clear();
  }), [queryClient]);

  const currentUser = useQuery({
    queryKey: authKeys.session(session.version),
    enabled: session.token !== null,
    queryFn: async ({ signal }) => {
      try { return await authApi.getCurrentUser(signal); }
      catch (error) {
        if (normalizeError(error).status === 404 && session.token) await expireCurrent(session.token, session.version);
        throw error;
      }
    },
    retry: false,
  });
  const { mutateAsync, isPending, error: loginError } = useMutation({
    mutationFn: async (credentials: Parameters<typeof authApi.login>[0]) => {
      const version = sessionStore.getSnapshot().version;
      const result = await authApi.login(credentials);
      const accept = async () => {
        sessionStore.syncFromStorage();
        if (sessionStore.getSnapshot().version !== version) throw new AppError('Đã hủy đăng nhập của phiên cũ.', 'canceled');
        sessionStore.setTokens(result.token, result.refreshToken);
        queryClient.setQueryData(authKeys.session(sessionStore.getSnapshot().version), result.user);
      };
      try { await withRefreshLock(accept); }
      catch (error) {
        // A new login writes one complete record. Never fall back for refresh or stale deletion.
        if (!(error instanceof AppError && error.kind === 'session-lock')) throw error;
        await accept();
      }
      return result;
    },
    retry: false,
  });
  const { data, isError, error, refetch } = currentUser;
  const value = useMemo<AuthContextValue>(() => {
    const login = async (credentials: Parameters<typeof authApi.login>[0]) => {
      await mutateAsync(credentials);
    };

    const logout = () => {
      sessionStore.syncFromStorage();
      const refreshToken = sessionStore.getSnapshot().refreshToken;
      if (refreshToken) {
        void authApi.revoke({ refreshToken }).catch(() => {});
      }
      logoutCurrent();
    };

    const status = !session.token ? 'anonymous' : data ? 'authenticated'
      : isError ? 'unavailable' : 'restoring';

    return {
      user: session.token ? data ?? null : null,
      status,
      signedOut: !session.token && session.signedOut,
      storageFailed: session.storageFailed,
      coordinationFailed: session.coordinationFailed,
      sessionExpired: !session.token && session.expired,
      sessionVersion: session.version,
      error: error ? normalizeError(error) : null,
      loginPending: isPending,
      loginError: loginError ? normalizeError(loginError) : null,
      login,
      logout,
      retrySession: () => { void refetch(); },
    };
  }, [session, data, isError, error, refetch, mutateAsync, isPending, loginError]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
