import { proof } from '../tests/proof';
import { expect, test } from '@playwright/test';
import { user } from '../tests/fixtures';

for (const webLocks of [true, false]) {
  test('two tabs rotate once and logout reaches both, Web Locks ' + webLocks, async ({ context, page }) => {
    if (!webLocks) {
      await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
    }
    const subject = 'a'.repeat(32);
    const fresh = proof();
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
        return route.fulfill({ json: { token: fresh, refreshToken: proof('B'), user } });
      }
      if (path.endsWith('/auth/revoke')) return route.fulfill({ status: 204 });
      return route.fulfill({ json: { items: [], totalCount: 0, page: 1, pageSize: 10 } });
    });
    await page.goto('/login');
    await page.evaluate(record => localStorage.setItem('sd.session', record),
      JSON.stringify({ v: 1, id: subject, token: proof('C'), refreshToken: proof('D') }));
    const other = await context.newPage();
    await Promise.all([page.goto('/knowledge'), other.goto('/knowledge')]);
    for (const tab of [page, other]) await expect(tab.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
    expect(rotations).toBe(1);
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    for (const tab of [page, other]) await expect(tab).toHaveURL(/login/);
  });
}

test('a late refresh cannot overwrite a sign-in from another tab', async ({ context, page }) => {
  let release!: () => void;
  let notify!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const started = new Promise<void>(resolve => { notify = resolve; });
  const next = JSON.stringify({ v: 1, id: 'b'.repeat(32), token: proof('A', 'b'), refreshToken: null });
  await context.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) {
      notify();
      await gate;
      return route.fulfill({ json: { token: proof(), refreshToken: proof('B'), user } });
    }
    if (path.endsWith('/auth/me')) return route.request().headers().authorization === 'Bearer ' + proof('A', 'b')
      ? route.fulfill({ json: user }) : route.fulfill({ status: 401 });
    return route.fulfill({ json: { items: [], totalCount: 0 } });
  });
  const other = await context.newPage();
  await Promise.all([page.goto('/login'), other.goto('/login')]);
  await page.evaluate(record => localStorage.setItem('sd.session', record),
    JSON.stringify({ v: 1, id: 'a'.repeat(32), token: proof('C'), refreshToken: proof('D') }));
  const refreshed = context.waitForEvent('response', r => r.url().endsWith('/auth/refresh'));
  await started;
  await page.evaluate(record => localStorage.setItem('sd.session', record), next);
  release();
  await (await refreshed).finished();
  expect(await other.evaluate(() => localStorage.getItem('sd.session'))).toBe(next);
  await other.goto('/knowledge');
  await expect(other.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  expect(await other.evaluate(() => localStorage.getItem('sd.session'))).toBe(next);
});

for (const denied of [true, false]) {
  test('requires login without safe refresh coordination, denied=' + denied, async ({ page }) => {
    await page.addInitScript(blocked => {
      Object.defineProperty(navigator, 'locks', { value: undefined });
      Object.defineProperty(window, 'indexedDB', { value: blocked ? { open() { throw new DOMException('Denied'); } } : undefined });
    }, denied);
    let calls = 0;
    await page.route('**/api/**', route => {
      calls++;
      return route.fulfill({ status: 401 });
    });
    await page.goto('/login');
    await page.evaluate(record => localStorage.setItem('sd.session', record),
      JSON.stringify({ v: 1, id: 'a'.repeat(32), token: proof(), refreshToken: proof('B') }));
    await page.goto('/knowledge');
    await expect(page.getByText(/Không thể đồng bộ phiên giữa các tab/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
    expect(calls).toBe(1);
  });
}

for (const operation of ['getItem', 'setItem', 'removeItem']) {
  test('safe startup when storage denies ' + operation, async ({ page }) => {
    await page.addInitScript(name => {
      Object.defineProperty(Storage.prototype, name, { value() { throw new DOMException('blocked'); } });
    }, operation);
    await page.goto('/knowledge');
    await expect(page.getByRole('alert')).toContainText('Không thể truy cập bộ nhớ');
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  });
}
