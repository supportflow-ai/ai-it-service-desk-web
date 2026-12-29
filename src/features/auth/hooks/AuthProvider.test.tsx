import { proof } from '../../../../tests/proof';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { createTestWrapper } from '../../../../tests/render';
import { sessionStore } from '../lib/sessionStore';
import { useAuth } from './useAuth';

beforeEach(() => server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json(user))));

it('restores user from Query and removes private cache on logout', async () => {
  sessionStore.setToken(proof('C'));
  const { Wrapper, queryClient } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
  expect(auth.result.current.user?.fullName).toBeNull();
  queryClient.setQueryData(['tickets', auth.result.current.sessionVersion, 'private'], 'old-account-data');
  act(() => auth.result.current.logout());
  await waitFor(() => expect(auth.result.current.status).toBe('anonymous'));
  expect(queryClient.getQueryCache().getAll().some((query) => query.queryKey[0] === 'tickets')).toBe(false);
  expect(JSON.parse(localStorage.getItem('sd.session') ?? 'null')?.token ?? null).toBeNull();
});

it.each(['network', 'server'])('keeps token and offers recovery after a %s restore error', async (kind) => {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => kind === 'network' ? HttpResponse.error() : new HttpResponse(null, { status: 500 })));
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await waitFor(() => expect(auth.result.current.status).toBe('unavailable'));
  expect(JSON.parse(localStorage.getItem('sd.session') ?? 'null')?.token ?? null).toBe(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json(user)));
  act(() => auth.result.current.retrySession());
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
});

it.each([401, 404])('ends a session rejected by /me with %i', async (status) => {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => new HttpResponse(null, { status })));
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await waitFor(() => expect(auth.result.current.status).toBe('anonymous'));
  expect(sessionStore.getSnapshot().token).toBeNull();
});

it('ends a session when a later /me check is rejected with 403 despite a cached user', async () => {
  sessionStore.setToken(proof('C'));
  const { Wrapper, queryClient } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
  queryClient.setQueryData(['tickets', auth.result.current.sessionVersion, 'private'], 'old-account-data');
  server.use(http.get('http://localhost/api/auth/me', () => new HttpResponse(null, { status: 403 })));
  act(() => auth.result.current.retrySession());
  await waitFor(() => expect(auth.result.current.status).toBe('anonymous'));
  expect(sessionStore.getSnapshot().token).toBeNull();
  expect(queryClient.getQueryCache().getAll().some((query) => query.queryKey[0] === 'tickets')).toBe(false);
});

it('logs in through a mutation and changes the session cache partition', async () => {
  server.use(http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), user })));
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  const previous = auth.result.current.sessionVersion;
  await act(async () => auth.result.current.login({ email: user.email, password: 'password' }));
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
  expect(auth.result.current.sessionVersion).toBeGreaterThan(previous);
  expect(JSON.parse(localStorage.getItem('sd.session') ?? 'null')?.token ?? null).toBe(proof());
});

it('does not restore or navigate a login result after the session was explicitly ended', async () => {
  let release = () => {};
  let started = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const ready = new Promise<void>((resolve) => { started = resolve; });
  server.use(http.post('http://localhost/api/auth/login', async () => {
    started(); await gate; return HttpResponse.json({ token: proof(), user });
  }));
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  const pending = auth.result.current.login({ email: user.email, password: 'password' }).catch((error: unknown) => error);
  await ready;
  await act(async () => { auth.result.current.logout(); release(); expect(await pending).toMatchObject({ kind: 'canceled' }); });
  expect(auth.result.current.status).toBe('anonymous');
  expect(JSON.parse(localStorage.getItem('sd.session') ?? 'null')?.token ?? null).toBeNull();
});

it('keeps the context identity when the parent renders without a session change', async () => {
  sessionStore.setToken(proof('C'));
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
  const before = auth.result.current;
  auth.rerender();
  expect(auth.result.current).toBe(before);
});

it('clears memory and private cache even when storage refuses removal', async () => {
  sessionStore.setToken(proof());
  const { Wrapper, queryClient } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
  queryClient.setQueryData(['private'], 'sensitive');
  vi.spyOn(localStorage, 'removeItem').mockImplementationOnce(() => { throw new Error('blocked'); });
  act(() => auth.result.current.logout());
  sessionStore.syncFromStorage();
  expect(sessionStore.getSnapshot().token).toBeNull();
  expect(auth.result.current.storageFailed).toBe(true);
  expect(queryClient.getQueryData(['private'])).toBeUndefined();
});

it.each([
  ['requiresMfa', () => HttpResponse.json({ token: null, refreshToken: null, user: null, requiresMfa: true }), 'mfa-required'],
  ['requiresEmailVerification', () => HttpResponse.json({ token: null, refreshToken: null, user: null, requiresEmailVerification: true }), 'email-verification-required'],
  ['403 EmailNotVerified', () => HttpResponse.json({ error: 'EmailNotVerified' }, { status: 403 }), 'email-verification-required'],
])('does not persist a session when login returns %s', async (_label, handler, expectedCode) => {
  server.use(http.post('http://localhost/api/auth/login', handler));
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await act(async () => {
    await expect(auth.result.current.login({ email: user.email, password: 'password' }))
      .rejects.toMatchObject({ code: expectedCode });
  });
  await waitFor(() => expect(auth.result.current.loginError?.code).toBe(expectedCode));
  expect(auth.result.current.status).toBe('anonymous');
  expect(sessionStore.getSnapshot().token).toBeNull();
  expect(localStorage.getItem('sd.session')).toBeNull();
});

it('preserves mustChangePassword and profile flags on the authenticated user', async () => {
  const richUser = { ...user, departmentId: 'dept-1', emailConfirmed: true, mfaEnabled: true, mustChangePassword: true };
  server.use(
    http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), user: richUser })),
    http.get('http://localhost/api/auth/me', () => HttpResponse.json(richUser)),
  );
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await act(async () => auth.result.current.login({ email: user.email, password: 'password' }));
  await waitFor(() => expect(auth.result.current.status).toBe('authenticated'));
  expect(auth.result.current.user).toMatchObject({
    departmentId: 'dept-1',
    emailConfirmed: true,
    mfaEnabled: true,
    mustChangePassword: true,
  });
});

it('exposes loginError when session persistence fails after login API succeeds', async () => {
  server.use(http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), user })));
  const setTokensSpy = vi.spyOn(sessionStore, 'setTokens').mockImplementation(() => {
    throw new Error('blocked');
  });
  const { Wrapper } = createTestWrapper();
  const auth = renderHook(useAuth, { wrapper: Wrapper });
  await act(async () => {
    await auth.result.current.login({ email: user.email, password: 'password' }).catch(() => {});
  });
  await waitFor(() => expect(auth.result.current.loginError).not.toBeNull());
  expect(auth.result.current.loginError?.message).toBe('Có lỗi xảy ra. Vui lòng thử lại.');
  setTokensSpy.mockRestore();
});
