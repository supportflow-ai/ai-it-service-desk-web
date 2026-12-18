import { expect, test } from '@playwright/test';
import { user } from '../tests/fixtures';

for (const webLocks of [true, false]) {
  test('two tabs rotate once and logout reaches both, Web Locks ' + webLocks, async ({ context, page }) => {
    if (!webLocks) {
      await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    }
    const subject = Buffer.from(JSON.stringify({ sub: user.userId })).toString('base64url');
    const fresh = 'web-' + subject + '.fresh';
    let rotations = 0;
    let rejected = 0;
    let release!: () => void;
    const bothRejected = new Promise<void>(resolve => { release = resolve; });
    await context.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me')) {
        if (route.request().headers().authorization === 'Bearer ' + fresh) return route.fulfill({ json: user });
        if (++rejected === 2) release();
        await bothRejected;
        return route.fulfill({ status: 401 });
      }
      if (path.endsWith('/auth/refresh')) {
        rotations++;
        await new Promise(resolve => setTimeout(resolve, 150));
        return route.fulfill({ json: { token: fresh, refreshToken: 'web-rotated', user } });
      }
      if (path.endsWith('/auth/revoke')) return route.fulfill({ status: 204 });
      return route.fulfill({ json: { items: [], totalCount: 0, page: 1, pageSize: 10 } });
    });
    await page.goto('/login');
    await page.evaluate(token => {
      localStorage.setItem('sd.accessProof', token);
      localStorage.setItem('sd.refreshProof', 'initial');
    }, 'web-' + subject + '.old');
    const other = await context.newPage();
    await Promise.all([page.goto('/knowledge'), other.goto('/knowledge')]);
    for (const tab of [page, other]) await expect(tab.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
    expect(rotations).toBe(1);
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    for (const tab of [page, other]) await expect(tab).toHaveURL(/login/);
  });
}
