import { proof } from '../../../../tests/proof';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { authApi } from './authApi';
import { sessionStore } from '../lib/sessionStore';
import { apiClient } from '@/shared/api/apiClient';

it('sends anonymous email/password login and accepts nullable fullName and optional refreshToken', async () => {
  sessionStore.setToken(proof('C'));
  server.use(http.post('http://localhost/api/auth/login', async ({ request }) => {
    expect(request.headers.get('x-web-session')).toBe('1');
    expect(request.headers.get('authorization')).toBeNull();
    expect(await request.json()).toEqual({ email: user.email, password: 'password' });
    return HttpResponse.json({ token: proof(), refreshToken: proof('B'), user });
  }));
  expect(await authApi.login({ email: user.email, password: 'password' })).toEqual({
    token: proof(),
    refreshToken: proof('B'),
    user,
  });
});

it('sends X-Web-Session: 1 on MFA login verification', async () => {
  sessionStore.setToken(proof('C'));
  server.use(http.post('http://localhost/api/auth/login/mfa', async ({ request }) => {
    expect(request.headers.get('x-web-session')).toBe('1');
    expect(request.headers.get('authorization')).toBeNull();
    expect(await request.json()).toEqual({ mfaChallengeToken: 'challenge-token', code: '123456', useRecoveryCode: false });
    return HttpResponse.json({ token: proof(), refreshToken: proof('B'), user });
  }));
  expect(await authApi.loginMfa({ mfaChallengeToken: 'challenge-token', code: '123456', useRecoveryCode: false })).toEqual({
    token: proof(),
    refreshToken: proof('B'),
    user,
  });
});

it('keeps an existing session on a failed anonymous login', async () => {
  sessionStore.setToken(proof('C'));
  server.use(http.post('http://localhost/api/auth/login', () => new HttpResponse(null, { status: 401 })));
  await expect(authApi.login({ email: user.email, password: 'wrong' })).rejects.toMatchObject({ status: 401 });
  expect(sessionStore.getSnapshot().token).toBe(proof('C'));
});

it('register sends the pinned payload and accepts refreshToken', async () => {
  const payload = { email: user.email, password: 'password', fullName: 'Synthetic' };
  server.use(http.post('http://localhost/api/auth/register', async ({ request }) => {
    expect(await request.json()).toEqual(payload);
    expect(request.headers.get('authorization')).toBeNull();
    return HttpResponse.json(
      { token: proof(), refreshToken: proof('B'), user: { ...user, fullName: payload.fullName } },
      { status: 201 },
    );
  }));
  const res = await authApi.register(payload);
  expect(res.token).toBe(proof());
  expect(res.refreshToken).toBe(proof('B'));
});

it('rejects malformed successful auth responses instead of persisting undefined', async () => {
  server.use(http.post('http://localhost/api/auth/login', () => HttpResponse.json({ accessToken: 'wrong-contract' })));
  await expect(authApi.login({ email: user.email, password: 'password' })).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('does not expire a newer session when an old request returns 401', async () => {
  let release = () => {};
  let started = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const ready = new Promise<void>((resolve) => { started = resolve; });
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/private', async () => {
    started(); await gate; return new HttpResponse(null, { status: 401 });
  }));
  const pending = apiClient.get('/private').catch((error: unknown) => error);
  await ready;
  sessionStore.setToken(proof('C', 'b'));
  release();
  expect(await pending).toMatchObject({ status: 401 });
  expect(sessionStore.getSnapshot().token).toBe(proof('C', 'b'));
});

it('403 preserves the current session while current-session 401 without refresh expires it', async () => {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/private', () => new HttpResponse(null, { status: 403 })));
  await expect(apiClient.get('/private')).rejects.toMatchObject({ status: 403 });
  expect(sessionStore.getSnapshot().token).toBe(proof('C'));
  server.use(http.get('http://localhost/api/private', () => new HttpResponse(null, { status: 401 })));
  await expect(apiClient.get('/private')).rejects.toMatchObject({ status: 401 });
  expect(sessionStore.getSnapshot().token).toBeNull();
});

it('silent-refreshes token on 401 when refreshToken is present, and retries request', async () => {
  sessionStore.setTokens(proof('C'), proof('D'));
  const version = sessionStore.getSnapshot().version;
  let attempts = 0;
  server.use(
    http.get('http://localhost/api/private-data', ({ request }) => {
      attempts++;
      if (request.headers.get('authorization') === 'Bearer ' + proof()) {
        return HttpResponse.json({ ok: true, data: 'retried-success' });
      }
      return new HttpResponse(null, { status: 401 });
    }),
    http.post('http://localhost/api/auth/refresh', async ({ request }) => {
      const body = await request.json() as { refreshToken: string };
      expect(body.refreshToken).toBe(proof('D'));
      return HttpResponse.json({
        token: proof(),
        refreshToken: proof('B'),
        user,
      });
    }),
  );

  const response = await apiClient.get<{ ok: boolean; data: string }>('/private-data');
  expect(response.data).toEqual({ ok: true, data: 'retried-success' });
  expect(attempts).toBe(2);
  expect(sessionStore.getSnapshot().version).toBe(version);
  expect(sessionStore.getSnapshot().token).toBe(proof());
  expect(sessionStore.getSnapshot().refreshToken).toBe(proof('B'));
});

it('reuses tokens another tab already renewed instead of sending the rotated refresh token again', async () => {
  const subject = 'a'.repeat(32);
  const rotated = proof();
  sessionStore.setTokens('web-' + subject + '.' + 'C'.repeat(64), proof('D'));
  let refreshes = 0;
  server.use(
    http.get('http://localhost/api/private-data', ({ request }) => (
      request.headers.get('authorization') === 'Bearer ' + rotated
        ? HttpResponse.json({ ok: true })
        : new HttpResponse(null, { status: 401 })
    )),
    http.post('http://localhost/api/auth/refresh', () => {
      refreshes++;
      return new HttpResponse(null, { status: 401 });
    }),
  );
  // Another tab rotated the tokens; its storage event has not reached this tab yet.
  localStorage.setItem('sd.session', JSON.stringify({ v: 1, id: subject, token: rotated, refreshToken: proof('B') }));

  const response = await apiClient.get<{ ok: boolean }>('/private-data');
  expect(response.data).toEqual({ ok: true });
  expect(refreshes).toBe(0);
  expect(sessionStore.getSnapshot()).toMatchObject({ token: rotated, refreshToken: proof('B', 'a') });
});

it('refreshes once for requests rejected together, and not again for one that was sent with the old token', async () => {
  sessionStore.setTokens(proof('C'), proof('D'));
  let refreshes = 0;
  server.use(
    http.get('http://localhost/api/private-data', ({ request }) => (
      request.headers.get('authorization') === 'Bearer ' + proof()
        ? HttpResponse.json({ ok: true })
        : new HttpResponse(null, { status: 401 })
    )),
    http.post('http://localhost/api/auth/refresh', () => {
      refreshes++;
      return HttpResponse.json({ token: proof(), refreshToken: proof('B'), user });
    }),
  );

  await Promise.all([apiClient.get('/private-data'), apiClient.get('/private-data'), apiClient.get('/private-data')]);
  expect(refreshes).toBe(1);

  // A request that left with the old token and comes back 401 after the refresh only needs a retry.
  const late = await apiClient.get<{ ok: boolean }>('/private-data', { headers: { Authorization: 'Bearer ' + proof('C') } });
  expect(late.data).toEqual({ ok: true });
  expect(refreshes).toBe(1);
});

it('expires session when silent refresh fails', async () => {
  sessionStore.setTokens(proof('C'), proof('D'));
  server.use(
    http.get('http://localhost/api/private-data', () => new HttpResponse(null, { status: 401 })),
    http.post('http://localhost/api/auth/refresh', () => new HttpResponse(null, { status: 401 })),
  );

  await expect(apiClient.get('/private-data')).rejects.toMatchObject({ status: 401 });
  expect(sessionStore.getSnapshot().token).toBeNull();
});

it('calls revoke endpoint on logout', async () => {
  let revokedKey: string | null = null;
  server.use(
    http.post('http://localhost/api/auth/revoke', async ({ request }) => {
      const body = await request.json() as { refreshToken: string };
      revokedKey = body.refreshToken;
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await authApi.revoke({ refreshToken: 'active-refresh' });
  expect(revokedKey).toBe('active-refresh');
});

it('performs password reset operations', async () => {
  server.use(
    http.post('http://localhost/api/auth/change-password', () => HttpResponse.json({ message: 'Đổi mật khẩu thành công.' })),
    http.post('http://localhost/api/auth/forgot-password', () => HttpResponse.json({ message: 'Đã gửi OTP.' })),
    http.post('http://localhost/api/auth/reset-password', () => HttpResponse.json({ message: 'Đặt lại thành công.' })),
  );

  expect(await authApi.changePassword({ currentPassword: 'old', newPassword: 'new' })).toEqual({ message: 'Đổi mật khẩu thành công.' });
  expect(await authApi.forgotPassword({ email: 'test@example.com' })).toEqual({ message: 'Đã gửi OTP.' });
  expect(await authApi.resetPassword({ email: 'test@example.com', otpCode: '123456', newPassword: 'new' })).toEqual({ message: 'Đặt lại thành công.' });
});

it('does not report OTP delivery when the reset queue returns 503', async () => {
  let attempts = 0;
  server.use(http.post('http://localhost/api/auth/forgot-password', () => {
    attempts += 1;
    return HttpResponse.json({ error: 'Queue temporarily unavailable.' }, { status: 503 });
  }));
  await expect(authApi.forgotPassword({ email: 'test@example.com' })).rejects.toMatchObject({
    status: 503,
    message: 'Máy chủ chưa thể xử lý yêu cầu. Vui lòng thử lại.',
  });
  expect(attempts).toBe(1);
});

it.each(['logout', 'switch'])('discards a refresh arriving after %s', async (action) => {
  sessionStore.setTokens(proof('C'), proof('D'));
  let attempts = 0;
  server.use(
    http.get('http://localhost/api/private-data', () => {
      attempts++;
      return new HttpResponse(null, { status: 401 });
    }),
    http.post('http://localhost/api/auth/refresh', () => {
      if (action === 'logout') sessionStore.clear();
      else sessionStore.setTokens(proof('A', 'b'), proof('B', 'b'));
      return HttpResponse.json({ token: proof(), refreshToken: proof('B'), user });
    }),
  );
  await expect(apiClient.get('/private-data')).rejects.toMatchObject({ status: 401 });
  expect(attempts).toBe(1);
  expect(sessionStore.getSnapshot().token).toBe(action === 'logout' ? null : proof('A', 'b'));
});

it('rejects bearer credentials returned by an older server', async () => {
  server.use(http.post('http://localhost/api/auth/login', () =>
    HttpResponse.json({ token: 'header.payload.signature', refreshToken: 'secret', user })));
  await expect(authApi.login({ email: user.email, password: 'password' })).rejects.toMatchObject({ kind: 'invalid-response' });
});

it.each(['web-', 'web-short', proof('B', 'b'), proof('Z')])('rejects invalid or mismatched refresh proof %s', async refreshToken => {
  server.use(http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), refreshToken, user })));
  await expect(authApi.login({ email: user.email, password: 'wrong' })).rejects.toThrow('Phản hồi xác thực');
});

it.each([
  { token: proof('A', 'b'), refreshToken: proof('B', 'b') },
  { token: proof() },
])('never retries after refresh returns a mismatched or incomplete pair', async pair => {
  sessionStore.setTokens(proof('C'), proof('D'));
  let attempts = 0;
  server.use(
    http.get('http://localhost/api/private', () => {
      attempts++;
      return new HttpResponse(null, { status: 401 });
    }),
    http.post('http://localhost/api/auth/refresh', () => HttpResponse.json({ ...pair, user })),
  );
  await expect(apiClient.get('/private')).rejects.toMatchObject({ kind: 'invalid-response' });
  expect(attempts).toBe(1);
  expect(sessionStore.getSnapshot().token).toBe(proof('C'));
});
