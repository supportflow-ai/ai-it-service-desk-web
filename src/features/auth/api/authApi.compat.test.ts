import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { proof } from '../../../../tests/proof';
import { user } from '../../../../tests/fixtures';
import { server } from '../../../../tests/mocks/server';
import {
  EMAIL_NOT_VERIFIED_MESSAGE,
  LOGIN_EMAIL_VERIFICATION_CODE,
  LOGIN_MFA_REQUIRED_CODE,
  MFA_REQUIRED_MESSAGE,
} from '../lib/loginErrorMessage';
import { sessionStore } from '../lib/sessionStore';
import { authApi } from './authApi';

const LOGIN_URL = 'http://localhost/api/auth/login';
const ME_URL = 'http://localhost/api/auth/me';
const REFRESH_URL = 'http://localhost/api/auth/refresh';

const extendedUserFields = {
  phoneNumber: '0901234567',
  departmentId: '00000000-0000-0000-0000-000000000010',
  departmentName: 'CNTT',
  avatarUrl: 'https://cdn.example.invalid/avatar.png',
  emailConfirmed: true,
  mfaEnabled: false,
  mustChangePassword: true,
};

describe('authApi backend 28a4e4b compatibility', () => {
  it('maps 403 email-not-verified login error cleanly without leaking raw provider text', async () => {
    sessionStore.setToken(proof('C'));
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({ error: 'EmailNotVerified', detail: 'smtp-secret-detail' }, { status: 403 }),
      ),
    );

    await expect(authApi.login({ email: user.email, password: 'password' })).rejects.toSatisfy((error: unknown) => {
      const err = error as { kind?: string; status?: number; code?: string; message?: string };
      return err.kind === 'http'
        && err.status === 403
        && err.code === LOGIN_EMAIL_VERIFICATION_CODE
        && err.message === EMAIL_NOT_VERIFIED_MESSAGE
        && !err.message?.includes('smtp-secret-detail');
    });
    expect(sessionStore.getSnapshot().token).toBe(proof('C'));
  });

  it('handles 200 requiresMfa challenge with null token/user as a typed error, not invalid-response', async () => {
    sessionStore.clear();
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({
          token: null,
          refreshToken: null,
          user: null,
          requiresEmailVerification: false,
          requiresMfa: true,
          mfaChallengeToken: 'secret-challenge-token',
          mfaChallengeExpiresInSeconds: 300,
        }),
      ),
    );

    await expect(authApi.login({ email: user.email, password: 'password' })).rejects.toSatisfy((error: unknown) => {
      const err = error as { kind?: string; code?: string; message?: string };
      return err.kind === 'http'
        && err.code === LOGIN_MFA_REQUIRED_CODE
        && err.message === MFA_REQUIRED_MESSAGE
        && !err.message?.includes('secret-challenge-token');
    });
    expect(sessionStore.getSnapshot().token).toBeNull();
  });

  it('handles 200 requiresEmailVerification with null token/user as a typed error, not invalid-response', async () => {
    sessionStore.clear();
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({
          token: null,
          refreshToken: null,
          user: null,
          requiresEmailVerification: true,
          requiresMfa: false,
        }),
      ),
    );

    await expect(authApi.login({ email: user.email, password: 'password' })).rejects.toMatchObject({
      kind: 'http',
      code: LOGIN_EMAIL_VERIFICATION_CODE,
      message: EMAIL_NOT_VERIFIED_MESSAGE,
    });
    expect(sessionStore.getSnapshot().token).toBeNull();
  });

  it('still rejects requiresMfa challenge returned by refresh as invalid-response', async () => {
    server.use(
      http.post(REFRESH_URL, () =>
        HttpResponse.json({ token: null, refreshToken: null, user: null, requiresMfa: true }),
      ),
    );

    await expect(authApi.refresh({ refreshToken: proof('D') })).rejects.toMatchObject({
      kind: 'invalid-response',
    });
  });

  it('accepts and preserves new optional UserInfo fields on login and /auth/me', async () => {
    const richUser = { ...user, ...extendedUserFields };
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({
          token: proof(),
          refreshToken: proof('B'),
          user: richUser,
          requiresEmailVerification: false,
          requiresMfa: false,
        }),
      ),
      http.get(ME_URL, () => HttpResponse.json(richUser)),
    );

    const loginResult = await authApi.login({ email: user.email, password: 'password' });
    expect(loginResult).toEqual({ token: proof(), refreshToken: proof('B'), user: richUser });
    expect(loginResult.user.mustChangePassword).toBe(true);

    const meResult = await authApi.getCurrentUser();
    expect(meResult).toEqual(richUser);
  });

  it('rejects malformed optional UserInfo field types from /auth/me', async () => {
    server.use(http.get(ME_URL, () => HttpResponse.json({ ...user, mfaEnabled: 'yes' })));
    await expect(authApi.getCurrentUser()).rejects.toMatchObject({ kind: 'invalid-response' });

    server.use(http.get(ME_URL, () => HttpResponse.json({ ...user, departmentId: 123 })));
    await expect(authApi.getCurrentUser()).rejects.toMatchObject({ kind: 'invalid-response' });
  });
});
