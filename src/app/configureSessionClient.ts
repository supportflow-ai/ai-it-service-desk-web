import { expireCurrent, refreshAccessToken, sessionStore } from '@/features/auth';
import { configureApiClient } from '@/shared/api/apiClient';

export function configureSessionClient(baseURL: string) {
  configureApiClient({
    baseURL,
    refreshAccessToken,
    getAccessToken: () => sessionStore.getSnapshot().token,
    getRefreshToken: () => sessionStore.getSnapshot().refreshToken,
    getSessionVersion: () => sessionStore.getSnapshot().version,
    onUnauthorized: expireCurrent,
    onTokenRefreshed: (token, refreshToken) => sessionStore.rotateTokens(token, refreshToken),
    syncSession: sessionStore.syncFromStorage,
  });
}
