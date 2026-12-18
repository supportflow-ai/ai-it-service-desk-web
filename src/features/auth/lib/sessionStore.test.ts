import { proof } from '../../../../tests/proof';
import { expect, it, vi } from 'vitest';
import { sessionStore } from './sessionStore';

function changeInOtherTab(token: string | null, refreshToken: string | null = null) {
  if (token) localStorage.setItem('sd.session', JSON.stringify({ v: 1, id: token.slice(4, 36), token, refreshToken }));
  else localStorage.removeItem('sd.session');
  window.dispatchEvent(new StorageEvent('storage', { key: 'sd.session' }));
}

it('follows a sign-in, account switch and sign-out made in another tab', () => {
  localStorage.setItem('sd.accessProof', proof('C'));
  localStorage.setItem('sd.refreshProof', proof('D'));
  sessionStore.restore();
  const restored = sessionStore.getSnapshot();
  expect(restored.token).toBe(proof('C'));
  expect(restored.refreshToken).toBe(proof('D'));

  changeInOtherTab(proof('A', 'b'), proof('B', 'b'));
  expect(sessionStore.getSnapshot()).toEqual({
    token: proof('A', 'b'),
    refreshToken: proof('B', 'b'),
    version: restored.version + 1,
    signedOut: false,
    expired: false,
  });

  changeInOtherTab(null, null);
  expect(sessionStore.getSnapshot()).toEqual({
    token: null,
    refreshToken: null,
    version: restored.version + 2,
    signedOut: true,
    expired: false,
  });
});

it('tells an explicit sign-out apart from an expired session', () => {
  sessionStore.setTokens(proof('C'), proof('D'));
  sessionStore.clear();
  expect(sessionStore.getSnapshot().signedOut).toBe(true);
  expect(sessionStore.getSnapshot().refreshToken).toBeNull();

  sessionStore.setTokens(proof('C'), proof('D'));
  const { token, version } = sessionStore.getSnapshot();
  if (!token) throw new Error('token missing');
  sessionStore.expire(token, version);
  expect(sessionStore.getSnapshot()).toMatchObject({ token: null, refreshToken: null, signedOut: false, expired: true });

  // Signing in again clears the notice, so it never outlives the expiry it describes.
  sessionStore.setTokens(proof('C'), proof('D'));
  expect(sessionStore.getSnapshot().expired).toBe(false);
});

it('ignores storage changes that do not touch the session token', () => {
  sessionStore.restore();
  const before = sessionStore.getSnapshot();
  localStorage.setItem('theme', 'dark');
  window.dispatchEvent(new StorageEvent('storage', { key: 'theme', newValue: 'dark' }));
  expect(sessionStore.getSnapshot()).toBe(before);
});

it('rotates tokens in-place without bumping version or notifying cache-clearing listeners', () => {
  sessionStore.setTokens(proof('C'), proof('D'));
  const before = sessionStore.getSnapshot();
  let notified = 0;
  const unsubscribe = sessionStore.subscribe(() => {
    notified += 1;
  });

  try {
    sessionStore.rotateTokens(proof('A', 'a'), proof('B', 'a'));
    expect(sessionStore.getSnapshot()).toEqual({
      token: proof('A', 'a'),
      refreshToken: proof('B', 'a'),
      version: before.version,
      signedOut: false,
      expired: false,
    });
    expect(JSON.parse(localStorage.getItem('sd.session') ?? 'null')?.token ?? null).toBe(proof('A', 'a'));
    expect(JSON.parse(localStorage.getItem('sd.session') ?? 'null')?.refreshToken ?? null).toBe(proof('B', 'a'));
    expect(notified).toBe(0);
  } finally {
    unsubscribe();
  }
});

it('removes legacy credentials on upgrade without restoring them', () => {
  sessionStore.clear();
  localStorage.setItem('token', 'old.jwt.credential');
  localStorage.setItem('refreshToken', 'old-secret');
  sessionStore.restore();
  expect(sessionStore.getSnapshot().token).toBeNull();
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('refreshToken')).toBeNull();
});

it('rejects mixed legacy sessions and removes both keys', () => {
  sessionStore.clear();
  localStorage.setItem('sd.accessProof', proof());
  localStorage.setItem('sd.refreshProof', proof('B', 'b'));
  sessionStore.restore();
  expect(sessionStore.getSnapshot().token).toBeNull();
  expect(localStorage.getItem('sd.refreshProof')).toBeNull();
  expect(localStorage.getItem('sd.accessProof')).toBeNull();
});

it('publishes neither half when storage fails', () => {
  sessionStore.setTokens(proof(), proof('B'));
  const before = sessionStore.getSnapshot();
  const write = vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => { throw new Error('quota'); });
  try {
    expect(() => sessionStore.rotateTokens(proof('C'), proof('D'))).toThrow('quota');
    expect(write).toHaveBeenCalledTimes(1);
    expect(sessionStore.getSnapshot()).toBe(before);
    expect(JSON.parse(localStorage.getItem('sd.session')!)).toMatchObject({ token: proof(), refreshToken: proof('B') });
  } finally { write.mockRestore(); }
});

it('keeps a different account that signed in during rotation', () => {
  sessionStore.setTokens(proof(), proof('B'));
  localStorage.setItem('sd.session', JSON.stringify({ v: 1, id: 'b'.repeat(32), token: proof('A', 'b'), refreshToken: null }));
  sessionStore.rotateTokens(proof('C'), proof('D'));
  expect(sessionStore.getSnapshot()).toMatchObject({ token: proof('A', 'b'), refreshToken: null });
});

it('preserves the newer account before its storage event arrives', () => {
  sessionStore.setToken(proof());
  const { version } = sessionStore.getSnapshot();
  const record = JSON.stringify({ v: 1, id: 'b'.repeat(32), token: proof('A', 'b'), refreshToken: null });
  localStorage.setItem('sd.session', record);
  sessionStore.expire(proof(), version);
  expect(localStorage.getItem('sd.session')).toBe(record);
  expect(sessionStore.getSnapshot().token).toBe(proof('A', 'b'));
});

it('falls back to a safe screen when storage is unavailable', () => {
  vi.spyOn(localStorage, 'removeItem').mockImplementationOnce(() => { throw new Error('blocked'); });
  expect(sessionStore.restore()).toBe(false);
  expect(sessionStore.getSnapshot().token).toBeNull();
});
