import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { proof } from '../../../../tests/proof';
import { user } from '../../../../tests/fixtures';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import { sessionStore } from '@/features/auth';
import { SecurityAuditPage } from './SecurityAuditPage';

function renderAuditPage() {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={['/security-audit']}>
      <Routes>
        <Route path="/security-audit" element={<SecurityAuditPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

beforeEach(() => {
  sessionStore.setToken(proof());
});

describe('SecurityAuditPage', () => {
  it('renders security audit logs for Admin', async () => {
    server.use(
      http.get('http://localhost/api/auth/me', () =>
        HttpResponse.json({ ...user, roles: ['Admin'] }),
      ),
      http.get('http://localhost/api/admin/security-audit-logs', () =>
        HttpResponse.json({
          items: [
            {
              id: 'log-1',
              eventType: 'MfaEnabled',
              actorUserId: '11111111-2222-3333-4444-555555555555',
              targetUserId: '11111111-2222-3333-4444-555555555555',
              outcome: 'Success',
              ipAddress: '192.168.1.10',
              userAgent: 'Edge',
              detailCode: 'TOTP',
              createdAt: '2026-12-23T10:00:00Z',
            },
          ],
          page: 1,
          pageSize: 50,
          totalCount: 1,
        }),
      ),
    );
    renderAuditPage();
    expect(await screen.findByText('Nhật ký bảo mật')).toBeInTheDocument();
    expect(await screen.findByText('Đã bật MFA')).toBeInTheDocument();
    expect(screen.getByText('192.168.1.10')).toBeInTheDocument();
  });

  it('blocks non-Admin users and does not call the admin audit endpoint', async () => {
    let called = false;
    server.use(
      http.get('http://localhost/api/auth/me', () =>
        HttpResponse.json({ ...user, roles: ['Agent'] }),
      ),
      http.get('http://localhost/api/admin/security-audit-logs', () => {
        called = true;
        return HttpResponse.json({ items: [], page: 1, pageSize: 50, totalCount: 0 });
      }),
    );
    renderAuditPage();
    expect(await screen.findByText(/không có quyền truy cập nhật ký bảo mật/i)).toBeInTheDocument();
    await waitFor(() => expect(called).toBe(false));
  });
});
