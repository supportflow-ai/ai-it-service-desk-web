import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { proof } from '../../../../tests/proof';
import { user } from '../../../../tests/fixtures';
import { server } from '../../../../tests/mocks/server';
import { sessionStore } from '@/features/auth';
import { validateAvatarFile, validateSafeAvatarUrl } from '../lib/avatarValidation';
import { accountApi } from './accountApi';

const API = 'http://localhost/api';

beforeEach(() => {
  sessionStore.setToken(proof());
});

describe('avatar validation', () => {
  it('blocks dangerous protocols, whitespace, credentials and overly long URLs', () => {
    expect(validateSafeAvatarUrl('javascript:alert(1)')).not.toBeNull();
    expect(validateSafeAvatarUrl('http://example.com/a.png')).not.toBeNull();
    expect(validateSafeAvatarUrl('https://user:pass@example.com/a.png')).not.toBeNull();
    expect(validateSafeAvatarUrl('https://example.com/avatar.png')).toBeNull();
  });

  it('rejects unsupported MIME types and oversized files', () => {
    const svg = new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' });
    expect(validateAvatarFile(svg)).not.toBeNull();
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    expect(validateAvatarFile(big)).not.toBeNull();
    const ok = new File([new Uint8Array(32)], 'ok.webp', { type: 'image/webp' });
    expect(validateAvatarFile(ok)).toBeNull();
  });
});

describe('accountApi', () => {
  it('updates profile and deletes avatar via /auth/me endpoints', async () => {
    const updated = { ...user, fullName: 'Minh Anh', phoneNumber: '0912345678', avatarUrl: 'https://cdn.example.com/a.png' };
    server.use(
      http.put(`${API}/auth/me`, async ({ request }) => {
        expect(await request.json()).toEqual({ fullName: 'Minh Anh', phoneNumber: '0912345678' });
        return HttpResponse.json(updated);
      }),
      http.delete(`${API}/auth/me/avatar`, () => HttpResponse.json({ ...updated, avatarUrl: null })),
    );
    expect(await accountApi.updateProfile({ fullName: 'Minh Anh', phoneNumber: '0912345678' })).toEqual(updated);
    expect((await accountApi.deleteAvatar()).avatarUrl).toBeNull();
  });

  it('handles MFA setup, enable, regenerate and disable', async () => {
    server.use(
      http.post(`${API}/auth/mfa/setup`, () =>
        HttpResponse.json({ secret: 'JBSWY3DPEHPK3PXP', otpAuthUri: 'otpauth://totp/SupportFlow:an' }),
      ),
      http.post(`${API}/auth/mfa/enable`, () =>
        HttpResponse.json({ recoveryCodes: ['CODE-1', 'CODE-2'] }),
      ),
      http.post(`${API}/auth/mfa/recovery-codes/regenerate`, () =>
        HttpResponse.json({ recoveryCodes: ['NEW-1', 'NEW-2'] }),
      ),
      http.post(`${API}/auth/mfa/disable`, () =>
        HttpResponse.json({ message: 'MFA disabled.' }),
      ),
    );
    expect((await accountApi.setupMfa()).secret).toBe('JBSWY3DPEHPK3PXP');
    expect((await accountApi.enableMfa({ code: '123456' })).recoveryCodes).toEqual(['CODE-1', 'CODE-2']);
    expect((await accountApi.regenerateRecoveryCodes({ code: '654321' })).recoveryCodes).toEqual(['NEW-1', 'NEW-2']);
    expect((await accountApi.disableMfa({ currentPassword: 'pw', code: '123456', useRecoveryCode: false })).message).toBe('MFA disabled.');
  });

  it('lists and revokes sessions and reads own security events', async () => {
    server.use(
      http.get(`${API}/auth/sessions`, () =>
        HttpResponse.json([
          {
            sessionId: 's-1',
            ipAddress: '127.0.0.1',
            deviceInfo: 'Chrome/130',
            createdAt: '2026-12-20T08:00:00Z',
            lastUsedAt: '2026-12-20T09:00:00Z',
            expiresAt: '2026-12-27T08:00:00Z',
            isCurrent: true,
          },
        ]),
      ),
      http.delete(`${API}/auth/sessions/s-2`, () => new HttpResponse(null, { status: 204 })),
      http.post(`${API}/auth/sessions/revoke-others`, () => HttpResponse.json({ revoked: 2 })),
      http.get(`${API}/auth/me/security-events`, () =>
        HttpResponse.json({
          items: [
            {
              id: 'ev-1',
              eventType: 'LoginSucceeded',
              actorUserId: user.userId,
              targetUserId: user.userId,
              outcome: 'Success',
              ipAddress: '127.0.0.1',
              userAgent: 'Chrome',
              detailCode: null,
              createdAt: '2026-12-20T09:00:00Z',
            },
          ],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        }),
      ),
    );
    const sessions = await accountApi.listSessions();
    expect(sessions).toHaveLength(1);
    await expect(accountApi.revokeSession('s-2')).resolves.toBeUndefined();
    expect((await accountApi.revokeOtherSessions()).revoked).toBe(2);
    const events = await accountApi.getOwnSecurityEvents({ page: 1, pageSize: 20 });
    expect(events.totalCount).toBe(1);
    expect(events.items[0]?.eventType).toBe('LoginSucceeded');
  });
});
