import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { authApi } from '../api/authApi';
import { authKeys } from '../api/authQueries';
import { withRefreshLock } from '@/shared/api/apiClient';
import { expireCurrent, logoutCurrent, sessionStore } from '../lib/sessionStore';
import type { AuthResponse, MfaChallenge, MfaLoginPayload, User } from '../model/auth.types';
import { AuthContext, type AuthContextValue } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot);
  const queryClient = useQueryClient();
  // MFA challenge token stays strictly in React memory — never in storage, URL, or logs.
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallenge | null>(null);
  // Fixed UTC deadline so a long-open tab cannot submit an expired challenge.
  const [mfaDeadline, setMfaDeadline] = useState<number | null>(null);
  const beginMfaChallenge = (challenge: MfaChallenge) => {
    setMfaChallenge(challenge);
    setMfaDeadline(typeof challenge.expiresInSeconds === 'number' && challenge.expiresInSeconds > 0
      ? Date.now() + challenge.expiresInSeconds * 1000
      : null);
  };
  const endMfaChallenge = () => {
    setMfaChallenge(null);
    setMfaDeadline(null);
  };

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
        // 401/403/404: the server no longer accepts this session, so a cached user must not keep it alive.
        const rejected = normalizeError(error).status;
        if ((rejected === 401 || rejected === 403 || rejected === 404) && session.token) {
          await expireCurrent(session.token, session.version);
        }
        throw error;
      }
    },
    retry: false,
  });
  const commitSession = async (result: AuthResponse, version: number) => {
    const accept = async () => {
      sessionStore.syncFromStorage();
      if (sessionStore.getSnapshot().version !== version) throw new AppError('Đã hủy đăng nhập của phiên cũ.', 'canceled');
      sessionStore.setTokens(result.token, result.refreshToken);
      queryClient.setQueryData(authKeys.session(sessionStore.getSnapshot().version), result.user);
    };
    try { await withRefreshLock(accept); }
    catch (err) {
      // A new login writes one complete record. Never fall back for refresh or stale deletion.
      if (!(err instanceof AppError && err.kind === 'session-lock')) throw err;
      await accept();
    }
  };

  const loginMutation = useMutation({
    mutationFn: async (credentials: Parameters<typeof authApi.login>[0]) => {
      const version = sessionStore.getSnapshot().version;
      const result = await authApi.login(credentials);
      await commitSession(result, version);
      return result;
    },
    retry: false,
  });
  const startLoginMutation = useMutation({
    mutationFn: async (credentials: Parameters<typeof authApi.startLogin>[0]) => {
      const version = sessionStore.getSnapshot().version;
      const result = await authApi.startLogin(credentials);
      if (result.status === 'authenticated') {
        await commitSession(result.session, version);
      } else if (result.status === 'mfa-required') {
        if (sessionStore.getSnapshot().version !== version) throw new AppError('Đã hủy đăng nhập của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
  });
  const mfaMutation = useMutation({
    mutationFn: async (payload: MfaLoginPayload) => {
      const version = sessionStore.getSnapshot().version;
      const result = await authApi.loginMfa(payload);
      await commitSession(result, version);
      return result;
    },
    retry: false,
  });
  const { mutateAsync: mutateLogin, isPending: loginIsPending, error: loginErr } = loginMutation;
  const { mutateAsync: mutateStartLogin, isPending: startPending, error: startErr, reset: resetStart } = startLoginMutation;
  const { mutateAsync: mutateMfa, isPending: mfaIsPending, error: mfaErr, reset: resetMfa } = mfaMutation;
  const { data, isError, error, refetch } = currentUser;

  const value = useMemo<AuthContextValue>(() => {
    const login = async (credentials: Parameters<typeof authApi.login>[0]) => {
      await mutateLogin(credentials);
      endMfaChallenge();
      resetMfa();
    };

    const startLogin = async (credentials: Parameters<typeof authApi.startLogin>[0]) => {
      resetMfa();
      endMfaChallenge();
      const result = await mutateStartLogin(credentials);
      if (result.status === 'authenticated') {
        endMfaChallenge();
        resetMfa();
      } else if (result.status === 'mfa-required') {
        beginMfaChallenge(result.challenge);
      }
      return result;
    };

    const loginWithMfa = async (payload: Omit<MfaLoginPayload, 'mfaChallengeToken'>) => {
      if (!mfaChallenge) throw new AppError('Phiên xác thực MFA không còn hiệu lực. Vui lòng đăng nhập lại.', 'http', 401);
      if (mfaDeadline !== null && Date.now() >= mfaDeadline) {
        endMfaChallenge();
        resetMfa();
        throw new AppError('Phiên xác thực MFA đã hết hạn. Vui lòng đăng nhập lại.', 'http', 401);
      }
      await mutateMfa({ ...payload, mfaChallengeToken: mfaChallenge.mfaChallengeToken });
      endMfaChallenge();
      resetMfa();
    };

    const clearMfaChallenge = () => {
      endMfaChallenge();
      resetMfa();
      resetStart();
    };

    const updateUser = (nextUser: User) => {
      if (!session.token) return;
      queryClient.setQueryData(authKeys.session(session.version), nextUser);
    };

    const logout = () => {
      endMfaChallenge();
      resetMfa();
      resetStart();
      sessionStore.syncFromStorage();
      const refreshToken = sessionStore.getSnapshot().refreshToken;
      if (refreshToken) {
        void authApi.revoke({ refreshToken }).catch(() => {});
      }
      logoutCurrent();
    };

    // A rejected session check wins over a cached user: never render protected pages on stale data.
    const rejected = error ? normalizeError(error).status : undefined;
    const sessionRejected = rejected === 401 || rejected === 403 || rejected === 404;
    const status = !session.token ? 'anonymous'
      : sessionRejected ? 'unavailable'
      : data ? 'authenticated'
      : isError ? 'unavailable' : 'restoring';
    const activeLoginError = loginErr ?? startErr;

    return {
      user: session.token ? data ?? null : null,
      status,
      signedOut: !session.token && session.signedOut,
      storageFailed: session.storageFailed,
      coordinationFailed: session.coordinationFailed,
      sessionExpired: !session.token && session.expired,
      sessionVersion: session.version,
      error: error ? normalizeError(error) : null,
      loginPending: loginIsPending || startPending,
      loginError: activeLoginError ? normalizeError(activeLoginError) : null,
      mfaChallenge,
      mfaDeadline,
      mfaPending: mfaIsPending,
      mfaError: mfaErr ? normalizeError(mfaErr) : null,
      login,
      startLogin,
      loginWithMfa,
      clearMfaChallenge,
      updateUser,
      logout,
      retrySession: () => { void refetch(); },
    };
  }, [
    session,
    data,
    isError,
    error,
    refetch,
    mutateLogin,
    mutateStartLogin,
    mutateMfa,
    loginIsPending,
    startPending,
    mfaIsPending,
    loginErr,
    startErr,
    mfaErr,
    mfaChallenge,
    mfaDeadline,
    resetMfa,
    resetStart,
    queryClient,
  ]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
