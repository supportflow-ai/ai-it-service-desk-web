import { withRefreshLock } from '@/shared/api/apiClient';
import { proofId } from './proof';

/**
 * `signedOut` is true only after an explicit sign-out, here or in another tab, not after an expiry.
 * `expired` is true only after the server rejected the session (and a refresh could not renew it), so
 * the sign-in page can say why the person is back there instead of leaving them to guess.
 */
export interface SessionSnapshot {
  // Wire field names retained for compatibility. Both strings are CSRF proofs, never bearer credentials.
  token: string | null;
  refreshToken: string | null;
  version: number;
  signedOut: boolean;
  expired: boolean;
  storageFailed?: boolean;
  coordinationFailed?: boolean;
}

let snapshot: SessionSnapshot = { token: null, refreshToken: null, version: 0, signedOut: false, expired: false };
let closingId: string | null = null;
let followingOtherTabs = false;
const listeners = new Set<() => void>();

const key = 'sd.session';
const empty = { token: null, refreshToken: null };

function valid(token: unknown, refresh: unknown) {
  const id = proofId(token);
  return id && (refresh === null || proofId(refresh) === id) ? id : null;
}

function read() {
  const raw = localStorage.getItem(key);
  if (!raw) return empty;
  try {
    const record = JSON.parse(raw);
    if (record?.v === 1 && typeof record.id === 'string' && record.id === valid(record.token, record.refreshToken))
      return { token: record.token as string, refreshToken: record.refreshToken as string | null };
  } catch { /* Malformed storage cannot start a session. */ }
  return empty;
}

function persist(token: string | null, refreshToken: string | null) {
  if (!token) return localStorage.removeItem(key);
  const id = valid(token, refreshToken);
  if (!id) throw new Error('Invalid session proofs');
  localStorage.setItem(key, JSON.stringify({ v: 1, id, token, refreshToken }));
}

function publish(token: string | null, refreshToken: string | null, signedOut = false, expired = false, coordinationFailed = false, storageFailed = false) {
  snapshot = { token, refreshToken, version: snapshot.version + 1, signedOut, expired, ...(storageFailed && { storageFailed }), ...(coordinationFailed && { coordinationFailed }) };
  listeners.forEach((listener) => listener());
}

function replace(token: string | null, refreshToken: string | null = null, signedOut = false, expired = false) {
  persist(token, refreshToken);
  publish(token, refreshToken, signedOut, expired);
}

/**
 * Every tab shares the stored token, so a sign-in, account switch or sign-out in another tab
 * is followed here too; otherwise this tab would keep showing the previous account until reload.
 */
function syncFromStorage() {
  if (snapshot.storageFailed || snapshot.coordinationFailed) return;
  const { token, refreshToken } = read();
  if (closingId && proofId(token) === closingId) return;
  if (token !== snapshot.token || refreshToken !== snapshot.refreshToken) {
    const previousSub = proofId(snapshot.token);
    const nextSub = proofId(token);
    if (token !== null && snapshot.token !== null && previousSub !== null && previousSub === nextSub) {
      snapshot = { ...snapshot, token, refreshToken, signedOut: false, expired: false };
      return;
    }
    publish(token, refreshToken, token === null);
  }
}

function followOtherTab(event: StorageEvent) {
  if (event.key !== null && event.key !== key) return;
  syncFromStorage();
}

/** Importing Auth does not access browser storage. */
export const sessionStore = {
  getSnapshot: () => snapshot,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  restore() {
    try {
      localStorage.setItem('sd.storage-check', '1');
      localStorage.removeItem('sd.storage-check');
      // The old client persisted bearer credentials. Require a fresh login on upgrade.
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      const access = localStorage.getItem('sd.accessProof');
      const refresh = localStorage.getItem('sd.refreshProof');
      if (!localStorage.getItem(key) && valid(access, refresh)) persist(access, refresh);
      localStorage.removeItem('sd.accessProof');
      localStorage.removeItem('sd.refreshProof');
      const current = read();
      publish(current.token, current.refreshToken);
    } catch {
      publish(null, null, false, false, false, true);
      return false;
    }
    if (!followingOtherTabs) {
      window.addEventListener('storage', followOtherTab);
      followingOtherTabs = true;
    }
    return true;
  },
  /**
   * Reads the stored tokens now, without waiting for the `storage` event: another tab may have just
   * rotated the refresh token, and sending the old one again would make the backend revoke the session.
   */
  syncFromStorage,
  /** Updates tokens in-place for the current session without bumping `version` or clearing cached queries. */
  rotateTokens(token: string, refreshToken?: string | null) {
    syncFromStorage();
    const nextRefresh = refreshToken ?? snapshot.refreshToken;
    if (!snapshot.token || proofId(token) !== proofId(snapshot.token)) return false;
    persist(token, nextRefresh);
    snapshot = { ...snapshot, token, refreshToken: nextRefresh, signedOut: false, expired: false };
    return true;
  },
  setTokens: (token: string, refreshToken?: string | null) => replace(token, refreshToken ?? null),
  setToken: (token: string) => replace(token),
  clear() {
    try { persist(null, null); }
    catch { publish(null, null, true, false, false, true); return; }
    publish(null, null, true);
  },
  expire(token: string, version: number, coordinationFailed = false) {
    if (snapshot.token !== token || snapshot.version !== version) return;
    if (!coordinationFailed) {
      syncFromStorage();
      if (snapshot.token !== token || snapshot.version !== version) return;
      persist(null, null);
    }
    publish(null, null, false, !coordinationFailed, coordinationFailed);
  },
};

export async function expireCurrent(token: string, version: number, failed = false) {
  if (!failed) {
    try {
      await withRefreshLock(async () => sessionStore.expire(token, version));
      return;
    } catch { /* No shared deletion without coordination. */ }
  }
  sessionStore.expire(token, version, true);
}

export function logoutCurrent() {
  const id = proofId(snapshot.token);
  closingId = id;

  // Clear storage synchronously before the UI transitions to Login.
  // If storage refuses the write, surface the failure and do not pretend the
  // persistent credential was removed.
  try {
    persist(null, null);
    publish(null, null, true);
  } catch {
    publish(null, null, true, false, false, true);
    if (closingId === id) closingId = null;
    return;
  }

  // Drain a refresh that may have started before logout and remove any late
  // write for this same session without touching a newly established session.
  void withRefreshLock(async () => {
    const current = read();
    if (id && proofId(current.token) === id) {
      try {
        sessionStore.clear();
      } catch {
        publish(null, null, true, false, false, true);
        throw new Error('Failed to clear the persisted session after logout');
      }
    } else if (current.token) {
      syncFromStorage();
    }
  }).catch(() => {
    if (snapshot.signedOut) publish(null, null, true, false, true, !!snapshot.storageFailed);
  }).finally(() => {
    if (closingId === id) closingId = null;
  });
}
