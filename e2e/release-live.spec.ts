import { createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

function required(key: string) {
  const value = process.env[key];
  if (!value) throw new Error('Thiếu ' + key);
  return value;
}

function origins() {
  const hosts = required('RELEASE_ORIGINS').split(',');
  expect(hosts).toHaveLength(2);
  expect(new Set(hosts).size).toBe(2);
  for (const host of hosts) expect(host).toMatch(/^https:\/\/[a-z0-9.-]+\.test$/);
  if (!hosts[0] || !hosts[1]) throw new Error('Thiếu origin');
  return [hosts[0], hosts[1]] as const;
}

async function login(page: Page, host: string, i: number, path = '/requester-dashboard/tickets', api = host) {
  await page.goto(host + path);
  await expect(page).toHaveURL(host + '/login');
  expect(new URL(page.url()).origin).toBe(host);
  await page.getByLabel('Email', { exact: true }).fill(required('RELEASE_EMAIL_' + i));
  await page.getByLabel('Mật khẩu', { exact: true }).fill(required('RELEASE_PASSWORD_' + i));
  const loggedIn = page.waitForResponse(r => r.url() === api + '/api/auth/login' && r.ok());
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await loggedIn;
  await expect(page).toHaveURL(host + path);
}

for (const i of [0, 1] as const) {
  test('Đăng nhập, refresh và tạo phiếu trên máy thử ' + i, async ({ page }, info) => {
    const host = origins()[i];
    const trace = required('RELEASE_TRACE_ID') + '-' + i;
    expect(trace).toMatch(/^[a-zA-Z0-9_-]{4,64}$/);
    await login(page, host, i);
    // Máy thử cấp access token ngắn hạn. Chờ hết hạn thật trước khi đọc lại danh sách.
    const delay = Number(required('RELEASE_EXPIRY_WAIT_MS'));
    expect(delay).toBeGreaterThan(0);
    expect(delay).toBeLessThan(120_000);
    await page.waitForTimeout(delay);
    const refreshed = page.waitForResponse(r => r.url() === host + '/api/auth/refresh' && r.ok());
    await page.reload();
    await refreshed;
    await page.goto(host + '/tickets/new');
    await page.getByLabel('Tiêu đề yêu cầu').fill(trace);
    await page.getByLabel('Danh mục sự cố').click();
    await page.getByText(required('RELEASE_CATEGORY_' + i), { exact: true }).click();
    await page.getByLabel('Mô tả chi tiết').fill('Kiểm thử phát hành ' + trace);
    const created = page.waitForResponse(r => r.url() === host + '/api/tickets'
      && r.request().method() === 'POST' && r.ok());
    await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
    await created;
    await expect(page.getByRole('heading', { name: trace, exact: true })).toBeVisible();
    await info.attach('ticket.json', { body: JSON.stringify({ host, trace, path: new URL(page.url()).pathname }),
      contentType: 'application/json' });
  });
}

// Bộ điều phối thử đổi alias sau khi nhận A.ready rồi trả lại sau B.ready.
// Dùng thư mục đồng bộ trống riêng cho từng lần chạy. Không điều khiển đích từ Web.
test('Tab cũ tải module đúng bản sau đổi alias và quay lui', async ({ browser }) => {
  test.setTimeout(600_000);
  const host = origins()[0];
  const directory = required('RELEASE_SYNC_DIR');
  const api = required('RELEASE_TEST_API');
  expect(api).toMatch(/^https:\/\/[a-z0-9.-]+\.test$/);
  const previous = new Set<string>();
  for (const version of ['A', 'B']) {
    const chunks = ['ADMIN', 'AI'].map(name => {
      const url = required('RELEASE_' + version + '_' + name + '_URL');
      const hash = required('RELEASE_' + version + '_' + name + '_SHA256');
      expect(url).toMatch(/^https:\/\/[a-z0-9.-]+\.test\/[^?#]+\.js$/);
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
      expect(previous.has(hash)).toBe(false);
      previous.add(hash);
      return { url, hash };
    });
    const admin = await browser.newPage();
    const draft = await browser.newPage();
    try {
      const seen = new Set<string>();
      admin.on('request', request => seen.add(request.url()));
      await login(admin, host, 2, '/agent-workspace', api);
      await login(draft, host, 3, '/tickets/new', api);
      const title = draft.getByLabel('Tiêu đề yêu cầu');
      await title.fill('Bản nháp ' + version);
      const switched = join(directory, version + '.switched');
      expect(existsSync(switched)).toBe(false);
      writeFileSync(join(directory, version + '.ready'), host, { flag: 'wx' });
      await expect.poll(() => existsSync(switched), { timeout: 210_000 }).toBe(true);
      await expect(title).toHaveValue('Bản nháp ' + version);
      for (const [index, chunk] of chunks.entries()) {
        expect(seen.has(chunk.url)).toBe(false);
        const pending = admin.waitForResponse(r => r.url() === chunk.url);
        if (index === 0) {
          await admin.getByRole('menuitem', { name: 'Quản trị hệ thống' }).click();
          await expect(admin.getByRole('heading', { name: 'Quản trị phân quyền người dùng' })).toBeVisible();
          await admin.getByRole('menuitem', { name: 'Hàng đợi xử lý' }).click();
        } else {
          await admin.getByRole('link', { name: 'Mở ticket ' + required('RELEASE_TICKET') }).click();
          await expect(admin.getByRole('button', { name: 'Chấp nhận' })).toBeVisible();
        }
        const response = await pending;
        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toMatch(/javascript/);
        expect(createHash('sha256').update(await response.body()).digest('hex')).toBe(chunk.hash);
      }
      await title.press('End');
      await title.press('1');
      await expect(title).toHaveValue('Bản nháp ' + version + '1');
    } finally {
      await admin.close();
      await draft.close();
    }
  }
});
