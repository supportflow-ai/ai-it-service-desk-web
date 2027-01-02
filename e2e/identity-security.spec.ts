import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { proof } from '../tests/proof';
import { user } from '../tests/fixtures';

const SHOT_DIR = path.resolve(process.cwd(), 'docs/design/p8/P8A/screenshots');

function ensureShotDir() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.evaluate((mode) => {
    localStorage.setItem('supportflow.theme', mode);
    document.documentElement.dataset.theme = mode;
  }, theme);
}

async function seedAuth(page: Page, overrides: Record<string, unknown>) {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { ...user, ...overrides } }));
  await page.goto('/login');
  await page.evaluate((record) => localStorage.setItem('sd.session', record),
    JSON.stringify({ v: 1, id: 'a'.repeat(32), token: proof(), refreshToken: proof('B') }));
}

test('MFA login supports TOTP, wrong code message, and recovery code', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/login') {
      return route.fulfill({
        json: {
          token: null,
          refreshToken: null,
          user: null,
          requiresEmailVerification: false,
          requiresMfa: true,
          mfaChallengeToken: 'chal-e2e-token',
          mfaChallengeExpiresInSeconds: 300,
        },
      });
    }
    if (pathname === '/api/auth/login/mfa') {
      const body = route.request().postDataJSON() as { code?: string; useRecoveryCode?: boolean };
      if (body.code === '000000') return route.fulfill({ status: 401, json: { error: 'Invalid' } });
      return route.fulfill({
        json: { token: proof(), refreshToken: proof('B'), user: { ...user, roles: ['Requester'], mfaEnabled: true } },
      });
    }
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Requester'], mfaEnabled: true } });
    return route.fulfill({ json: { items: [], page: 1, pageSize: 10, totalCount: 0 } });
  });

  await page.goto('/login');
  await page.getByLabel('Email').fill('an@example.com');
  await page.getByLabel('Mật khẩu').fill('Abcdefg1');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();

  await expect(page.getByTestId('mfa-challenge-step')).toBeVisible();
  await page.getByLabel('Mã xác thực (6 chữ số)').fill('000000');
  await page.getByRole('button', { name: 'Xác nhận đăng nhập' }).click();
  await expect(page.getByText(/Mã xác thực hoặc phiên MFA không hợp lệ/i)).toBeVisible();

  await page.getByRole('button', { name: 'Sử dụng mã khôi phục' }).click();
  await page.getByLabel('Mã khôi phục').fill('RECOV-E2E-1');
  await page.getByRole('button', { name: 'Xác nhận đăng nhập' }).click();
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
});

test('email verification handles 403 resend and verify-email page', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/login') return route.fulfill({ status: 403, json: { error: 'EmailNotVerified' } });
    if (pathname === '/api/auth/resend-verification') return route.fulfill({ status: 202, json: { message: 'Accepted' } });
    if (pathname === '/api/auth/verify-email') return route.fulfill({ json: { message: 'Email verified.' } });
    return route.fulfill({ status: 404 });
  });

  await page.goto('/login');
  await page.getByLabel('Email').fill('new@example.com');
  await page.getByLabel('Mật khẩu').fill('Abcdefg1');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();

  await expect(page.getByText(/chưa xác minh email/i)).toBeVisible();
  await page.getByRole('button', { name: 'Gửi lại mã xác minh' }).click();
  await expect(page.getByText(/mã xác minh mới đã được gửi/i)).toBeVisible();

  await page.goto('/verify-email?email=new%40example.com&code=654321');
  await expect(page).toHaveURL(/\/verify-email$/);
  await page.getByRole('button', { name: 'Xác minh email' }).click();
  await expect(page.getByText('Xác minh email thành công')).toBeVisible();
});

test('mustChangePassword blocks dashboard until logout or password change', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Admin'], mustChangePassword: true } });
    if (pathname === '/api/auth/change-password') return route.fulfill({ json: { message: 'OK' } });
    if (pathname === '/api/auth/revoke') return route.fulfill({ status: 204 });
    return route.fulfill({ status: 200, json: { items: [], page: 1, pageSize: 20, totalCount: 0 } });
  });

  await page.goto('/login');
  await page.evaluate((record) => localStorage.setItem('sd.session', record),
    JSON.stringify({ v: 1, id: 'a'.repeat(32), token: proof(), refreshToken: proof('B') }));
  await page.goto('/agent-workspace');
  await expect(page.getByTestId('must-change-password-gate')).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('security settings page renders cleanly at 1366 and 390 in light and dark themes', async ({ page }) => {
  ensureShotDir();
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/me') {
      return route.fulfill({ json: { ...user, fullName: 'Nguyễn Minh An', roles: ['Requester'], emailConfirmed: true, mfaEnabled: false } });
    }
    if (pathname === '/api/auth/sessions') {
      return route.fulfill({
        json: [
          {
            sessionId: 's-1',
            ipAddress: '10.0.0.10',
            deviceInfo: 'Chrome/130.0',
            createdAt: '2026-12-20T08:00:00Z',
            lastUsedAt: '2026-12-23T08:00:00Z',
            expiresAt: '2026-12-27T08:00:00Z',
            isCurrent: true,
          },
        ],
      });
    }
    if (pathname === '/api/auth/me/security-events') {
      return route.fulfill({
        json: {
          items: [
            {
              id: 'ev-1',
              eventType: 'LoginSucceeded',
              actorUserId: user.userId,
              targetUserId: user.userId,
              outcome: 'Success',
              ipAddress: '10.0.0.10',
              userAgent: 'Chrome',
              detailCode: null,
              createdAt: '2026-12-23T08:00:00Z',
            },
          ],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        },
      });
    }
    return route.fulfill({ json: { items: [], page: 1, pageSize: 20, totalCount: 0 } });
  });

  await seedAuth(page, { fullName: 'Nguyễn Minh An', roles: ['Requester'], emailConfirmed: true, mfaEnabled: false });

  for (const [width, height] of [[1366, 900], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    for (const theme of ['light', 'dark'] as const) {
      await setTheme(page, theme);
      await page.goto('/settings/security');
      await expect(page.getByRole('heading', { name: 'Hồ sơ & Bảo mật' })).toBeVisible();
      await noHorizontalOverflow(page);
      await page.screenshot({ path: path.join(SHOT_DIR, `security-settings-${width}-${theme}.png`), fullPage: true });
    }
  }
});

test('admin security audit log allows Admin and blocks non-Admin without calling API', async ({ page }) => {
  ensureShotDir();
  let auditCalls = 0;
  await page.route('**/api/admin/security-audit-logs**', (route) => {
    auditCalls += 1;
    return route.fulfill({
      json: {
        items: [
          {
            id: 'log-1',
            eventType: 'MfaEnabled',
            actorUserId: '11111111-2222-3333-4444-555555555555',
            targetUserId: '11111111-2222-3333-4444-555555555555',
            outcome: 'Success',
            ipAddress: '192.168.1.5',
            userAgent: 'Edge',
            detailCode: null,
            createdAt: '2026-12-23T09:00:00Z',
          },
        ],
        page: 1,
        pageSize: 50,
        totalCount: 1,
      },
    });
  });

  // Non-Admin blocked before calling admin API
  await seedAuth(page, { roles: ['Agent'] });
  await page.goto('/security-audit');
  await expect(page).toHaveURL(/\/403$/);
  expect(auditCalls).toBe(0);

  // Admin can view logs
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { ...user, roles: ['Admin'] } }));
  await page.setViewportSize({ width: 1366, height: 900 });
  await setTheme(page, 'light');
  await page.goto('/security-audit');
  await expect(page.getByRole('heading', { name: 'Nhật ký bảo mật' })).toBeVisible();
  await expect(page.getByText('Đã bật MFA')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'security-audit-1366-light.png'), fullPage: true });
});
