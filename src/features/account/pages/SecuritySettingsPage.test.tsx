import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { proof } from '../../../../tests/proof';
import { user } from '../../../../tests/fixtures';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import { sessionStore } from '@/features/auth';
import { SecuritySettingsPage } from './SecuritySettingsPage';

function renderSettings(initialEntry = '/settings/security') {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/settings/security" element={<SecuritySettingsPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

beforeEach(() => {
  sessionStore.setToken(proof());
  server.use(
    http.get('http://localhost/api/auth/me', () =>
      HttpResponse.json({ ...user, fullName: 'Nguyễn An', emailConfirmed: true, mfaEnabled: false }),
    ),
  );
});

describe('SecuritySettingsPage', () => {
  it('updates profile info and blocks javascript avatar URL', async () => {
    server.use(
      http.put('http://localhost/api/auth/me', async ({ request }) => {
        const body = (await request.json()) as { fullName?: string; phoneNumber?: string };
        return HttpResponse.json({ ...user, ...body, emailConfirmed: true, mfaEnabled: false });
      }),
    );
    const actor = userEvent.setup();
    renderSettings();
    const nameInput = await screen.findByLabelText('Họ và tên');
    await actor.clear(nameInput);
    await actor.type(nameInput, 'Trần Bình');
    await actor.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Đã cập nhật hồ sơ cá nhân.')).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: /Dùng URL HTTPS/ }));
    await actor.type(screen.getByLabelText('Đường dẫn ảnh (HTTPS)'), 'javascript:alert(1)');
    await actor.click(screen.getByRole('button', { name: 'Lưu URL' }));
    expect(await screen.findByText(/Chỉ chấp nhận địa chỉ ảnh HTTPS an toàn/i)).toBeInTheDocument();
  });

  it('sets up MFA, enables it, and shows recovery codes once without storing them', async () => {
    server.use(
      http.post('http://localhost/api/auth/mfa/setup', () =>
        HttpResponse.json({ secret: 'MOCK-TOTP-0000', otpAuthUri: 'otpauth://totp/SF:an' }),
      ),
      http.post('http://localhost/api/auth/mfa/enable', () =>
        HttpResponse.json({ recoveryCodes: ['REC-1111', 'REC-2222'] }),
      ),
    );
    const actor = userEvent.setup();
    renderSettings('/settings/security?tab=mfa');
    await actor.click(await screen.findByRole('button', { name: 'Thiết lập MFA' }));
    expect(await screen.findByTestId('mfa-secret-value')).toHaveTextContent('MOCK-TOTP-0000');

    await actor.type(screen.getByLabelText('Mã xác thực 6 chữ số từ ứng dụng'), '123456');
    await actor.click(screen.getByRole('button', { name: 'Kích hoạt MFA' }));

    expect(await screen.findByTestId('recovery-codes-panel')).toBeInTheDocument();
    expect(screen.getByText('REC-1111')).toBeInTheDocument();
    expect(screen.getByText(/thiết bị dùng chung/i)).toBeInTheDocument();
    expect(localStorage.getItem('sd.session') ?? '').not.toContain('REC-1111');
    expect(localStorage.getItem('sd.session') ?? '').not.toContain('MOCK-TOTP-0000');

    await actor.click(screen.getByRole('button', { name: 'Tôi đã lưu mã an toàn' }));
    await waitFor(() => expect(screen.queryByTestId('recovery-codes-panel')).not.toBeInTheDocument());
  });

  it('lists active sessions and own security events', async () => {
    server.use(
      http.get('http://localhost/api/auth/sessions', () =>
        HttpResponse.json([
          {
            sessionId: 'sess-current',
            ipAddress: '10.0.0.1',
            deviceInfo: 'Chrome/130.0',
            createdAt: '2026-12-20T08:00:00Z',
            lastUsedAt: '2026-12-20T09:00:00Z',
            expiresAt: '2026-12-27T08:00:00Z',
            isCurrent: true,
          },
          {
            sessionId: 'sess-other',
            ipAddress: '10.0.0.2',
            deviceInfo: 'Firefox/131.0',
            createdAt: '2026-12-19T08:00:00Z',
            lastUsedAt: '2026-12-19T09:00:00Z',
            expiresAt: '2026-12-26T08:00:00Z',
            isCurrent: false,
          },
        ]),
      ),
      http.post('http://localhost/api/auth/sessions/revoke-others', () => HttpResponse.json({ revoked: 1 })),
      http.get('http://localhost/api/auth/me/security-events', () =>
        HttpResponse.json({
          items: [
            {
              id: 'ev-1',
              eventType: 'PasswordChanged',
              actorUserId: user.userId,
              targetUserId: user.userId,
              outcome: 'Success',
              ipAddress: '10.0.0.1',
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
    const actor = userEvent.setup();
    renderSettings('/settings/security?tab=sessions');
    expect(await screen.findByText('Google Chrome')).toBeInTheDocument();
    expect(screen.getByText('Mozilla Firefox')).toBeInTheDocument();
    expect(screen.getByText('Phiên hiện tại')).toBeInTheDocument();

    await actor.click(screen.getByRole('tab', { name: 'Sự kiện bảo mật' }));
    expect(await screen.findByText('Đổi mật khẩu')).toBeInTheDocument();
  });
});
