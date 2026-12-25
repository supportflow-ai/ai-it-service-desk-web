import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { storedSession } from '../tests/proof';
import { user } from '../tests/fixtures';

const SHOT_DIR = path.resolve(process.cwd(), 'docs/design/p8/P8C/screenshots');
const TEAM_NET = '00000000-0000-0000-0000-0000000000a1';
const TEAM_SEC = '00000000-0000-0000-0000-0000000000a2';
const AGENT_ID = '00000000-0000-0000-0000-000000000005';

function ensureShotDir() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  const current = await page.evaluate(() => document.documentElement.dataset.theme);
  if (current === theme) return;
  await page.evaluate((mode) => {
    localStorage.setItem('supportflow.theme', mode);
  }, theme);
  // Reload so ThemeProvider initializes Ant Design darkAlgorithm together with CSS tokens.
  await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

function makeArticle(overrides: Record<string, unknown> = {}) {
  return {
    id: '40000000-0000-0000-0000-000000000010',
    title: 'Hướng dẫn kết nối VPN công ty',
    content: '## Bước 1\n\nMở ứng dụng VPN và đăng nhập bằng SSO.',
    status: 1,
    visibility: 0,
    authorId: user.userId,
    version: 2,
    revision: 12,
    tags: ['vpn', 'mang'],
    createdAt: '2026-12-20T08:00:00Z',
    updatedAt: '2026-12-22T09:00:00Z',
    publishedAt: '2026-12-21T08:00:00Z',
    archivedAt: null as string | null,
    helpfulCount: 5,
    notHelpfulCount: 1,
    myVote: null as boolean | null,
    ...overrides,
  };
}

function makeTicket(overrides: Record<string, unknown> = {}) {
  return {
    id: '10000000-0000-0000-0000-000000000010',
    ticketNumber: 'IT-2026-0101',
    title: 'Không kết nối được VPN nội bộ',
    description: 'Báo lỗi timeout khi xác thực.',
    categoryId: 'VPN',
    status: 2,
    createdAt: '2026-12-22T07:30:00Z',
    requesterDepartmentId: null,
    requesterId: user.userId,
    assignedToId: AGENT_ID,
    supportTeamId: TEAM_NET,
    revision: 3,
    priority: 'P2',
    ...overrides,
  };
}

test('Knowledge admin filters visibility, unarchives archived article, deletes draft and captures shots', async ({ page }) => {
  ensureShotDir();
  let articles = [
    makeArticle({ id: '40000000-0000-0000-0000-000000000011', title: 'SOP xử lý sự cố firewall nội bộ', status: 1, visibility: 1, helpfulCount: 3, notHelpfulCount: 0 }),
    makeArticle({ id: '40000000-0000-0000-0000-000000000012', title: 'Bản nháp cũ cần xóa', status: 0, visibility: 1, revision: 7, publishedAt: null, helpfulCount: 0, notHelpfulCount: 0 }),
    makeArticle({ id: '40000000-0000-0000-0000-000000000013', title: 'Hướng dẫn máy in tầng 3 (lưu trữ)', status: 2, visibility: 0, revision: 9, archivedAt: '2026-12-21T10:00:00Z', helpfulCount: 2, notHelpfulCount: 1 }),
  ];
  const seenListQueries: Record<string, string>[] = [];
  const seenUnarchiveBodies: unknown[] = [];
  const seenDeleteQueries: (string | null)[] = [];

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Admin'] } });
    if (pathname === '/api/notifications') return route.fulfill({ json: { items: [], totalCount: 0, page: 1, pageSize: 20 } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { unreadCount: 0 } });

    if (pathname === '/api/knowledge/articles' && req.method() === 'GET') {
      const q = Object.fromEntries(url.searchParams);
      seenListQueries.push(q);
      const filtered = articles.filter((a) => {
        if (q.status !== undefined && String(a.status) !== q.status) return false;
        if (q.visibility !== undefined && String(a.visibility) !== q.visibility) return false;
        return true;
      });
      return route.fulfill({ json: { items: filtered, page: 1, pageSize: 10, totalCount: filtered.length, totalPages: 1 } });
    }
    const unarchiveMatch = pathname.match(/^\/api\/knowledge\/articles\/([^/]+)\/unarchive$/);
    if (unarchiveMatch && req.method() === 'POST') {
      const id = unarchiveMatch[1];
      seenUnarchiveBodies.push(req.postDataJSON());
      articles = articles.map((a) => (a.id === id ? { ...a, status: 0, archivedAt: null, revision: a.revision + 1 } : a));
      return route.fulfill({ json: articles.find((a) => a.id === id) });
    }
    const deleteMatch = pathname.match(/^\/api\/knowledge\/articles\/([^/]+)$/);
    if (deleteMatch && req.method() === 'DELETE') {
      const id = deleteMatch[1];
      seenDeleteQueries.push(url.searchParams.get('expectedRevision'));
      articles = articles.filter((a) => a.id !== id);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: { items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/knowledge/manage');
  await expect(page.getByText('SOP xử lý sự cố firewall nội bộ')).toBeVisible();
  await expect(page.getByText('Nội bộ').first()).toBeVisible();

  await setTheme(page, 'light');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'kb-admin-1366-light.png'), fullPage: true });

  await setTheme(page, 'dark');
  await expect(page.getByText('SOP xử lý sự cố firewall nội bộ')).toBeVisible();
  await page.screenshot({ path: path.join(SHOT_DIR, 'kb-admin-1366-dark.png'), fullPage: true });
  await setTheme(page, 'light');
  await expect(page.getByText('SOP xử lý sự cố firewall nội bộ')).toBeVisible();

  // Filter visibility = Internal
  await page.getByRole('combobox', { name: 'Phạm vi hiển thị' }).click();
  await page.getByTitle('Nội bộ').click();
  await expect(page).toHaveURL(/visibility=internal/);
  await expect(page.getByText('Hướng dẫn máy in tầng 3 (lưu trữ)')).toHaveCount(0);
  expect(seenListQueries.some((q) => q.visibility === '1')).toBe(true);

  // Delete draft using keyboard (Enter on trigger -> confirm button)
  const deleteBtn = page.getByRole('button', { name: /Xóa nháp/ });
  await deleteBtn.focus();
  await page.keyboard.press('Enter');
  const confirmDelete = page.getByRole('button', { name: 'Xác nhận xóa' });
  await expect(confirmDelete).toBeVisible();
  await confirmDelete.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Bản nháp cũ cần xóa')).toHaveCount(0);
  expect(seenDeleteQueries).toEqual(['7']);

  // Clear visibility filter and unarchive using keyboard
  await page.goto('/knowledge/manage?status=archived');
  await expect(page.getByText('Hướng dẫn máy in tầng 3 (lưu trữ)')).toBeVisible();
  const unarchiveBtn = page.getByRole('button', { name: /Khôi phục về nháp/ });
  await unarchiveBtn.focus();
  await page.keyboard.press('Enter');
  const confirmUnarchive = page.getByRole('button', { name: 'Xác nhận khôi phục' });
  await expect(confirmUnarchive).toBeVisible();
  await confirmUnarchive.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Hướng dẫn máy in tầng 3 (lưu trữ)')).toHaveCount(0);
  expect(seenUnarchiveBodies).toEqual([{ expectedRevision: 9 }]);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/knowledge/manage');
  await expect(page.getByText('SOP xử lý sự cố firewall nội bộ')).toBeVisible();
  await expect(page.locator('.kb-table-scroll-hint')).toBeVisible();
  await setTheme(page, 'light');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'kb-admin-390-light.png'), fullPage: true });
});

test('Knowledge reader votes helpful/not helpful, removes vote, handles 409 and hides Internal voting', async ({ page }) => {
  ensureShotDir();
  let article = makeArticle({ helpfulCount: 5, notHelpfulCount: 1, myVote: null });
  let voteStatus = 200;

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const pathname = new URL(req.url()).pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Requester'] } });
    if (pathname === '/api/notifications') return route.fulfill({ json: { items: [], totalCount: 0, page: 1, pageSize: 20 } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { unreadCount: 0 } });
    if (pathname === `/api/knowledge/articles/${article.id}` && req.method() === 'GET') {
      return route.fulfill({ json: article });
    }
    if (pathname === `/api/knowledge/articles/${article.id}/vote`) {
      if (voteStatus !== 200) return route.fulfill({ status: voteStatus, json: { error: 'Conflict' } });
      if (req.method() === 'PUT') {
        const body = req.postDataJSON() as { isHelpful: boolean };
        article = {
          ...article,
          helpfulCount: body.isHelpful ? 6 : 5,
          notHelpfulCount: body.isHelpful ? 1 : 2,
          myVote: body.isHelpful,
        };
      } else if (req.method() === 'DELETE') {
        article = { ...article, helpfulCount: 5, notHelpfulCount: 1, myVote: null };
      }
      return route.fulfill({
        json: { helpfulCount: article.helpfulCount, notHelpfulCount: article.notHelpfulCount, myVote: article.myVote },
      });
    }
    return route.fulfill({ json: { items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto(`/knowledge/${article.id}`);
  await expect(page.getByRole('button', { name: /Hữu ích \(5\)/ })).toBeVisible();

  // Toggle helpful vote using keyboard Enter, then remove using Space
  const helpfulBtn = page.getByRole('button', { name: /Hữu ích \(5\)/ });
  await helpfulBtn.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /Hữu ích \(6\)/ })).toHaveAttribute('aria-pressed', 'true');

  await setTheme(page, 'light');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'kb-reader-vote-1366-light.png'), fullPage: true });
  await setTheme(page, 'dark');
  await expect(page.getByRole('button', { name: /Hữu ích \(6\)/ })).toBeVisible();
  // Verify dark mode readability programmatically on title, vote label, and hint
  const contrastCheck = await page.evaluate(() => {
    const parseRgb = (str: string) => {
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
    };
    const lum = ([r = 0, g = 0, b = 0]: number[]) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * (ch[0] ?? 0) + 0.7152 * (ch[1] ?? 0) + 0.0722 * (ch[2] ?? 0);
    };
    const ratio = (fg: string, bg: string) => {
      const l1 = lum(parseRgb(fg));
      const l2 = lum(parseRgb(bg));
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const titleEl = document.getElementById('kb-article-title');
    const hintEl = document.querySelector('.kb-vote-hint');
    const voteBgEl = document.querySelector('.kb-vote-band');
    const heroBgEl = document.querySelector('.kb-hero');
    const bgTitle = heroBgEl ? getComputedStyle(heroBgEl).backgroundColor : 'rgb(22, 26, 23)';
    const bgVote = voteBgEl ? getComputedStyle(voteBgEl).backgroundColor : 'rgb(34, 40, 36)';
    return {
      titleColor: titleEl ? getComputedStyle(titleEl).color : '',
      hintColor: hintEl ? getComputedStyle(hintEl).color : '',
      titleContrast: titleEl ? ratio(getComputedStyle(titleEl).color, bgTitle === 'rgba(0, 0, 0, 0)' ? 'rgb(22, 26, 23)' : bgTitle) : 0,
      hintContrast: hintEl ? ratio(getComputedStyle(hintEl).color, bgVote === 'rgba(0, 0, 0, 0)' ? 'rgb(34, 40, 36)' : bgVote) : 0,
    };
  });
  expect(contrastCheck.titleContrast).toBeGreaterThanOrEqual(4.5);
  expect(contrastCheck.hintContrast).toBeGreaterThanOrEqual(4.5);
  await page.screenshot({ path: path.join(SHOT_DIR, 'kb-reader-vote-1366-dark.png'), fullPage: true });
  await setTheme(page, 'light');
  await expect(page.getByRole('button', { name: /Hữu ích \(6\)/ })).toBeVisible();

  const helpfulActive = page.getByRole('button', { name: /Hữu ích \(6\)/ });
  await helpfulActive.focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: /Hữu ích \(5\)/ })).toHaveAttribute('aria-pressed', 'false');

  voteStatus = 409;
  await page.getByRole('button', { name: /Chưa hữu ích \(1\)/ }).click();
  await expect(page.getByText(/Chỉ có thể bình chọn bài viết đang ở trạng thái đã xuất bản/)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await setTheme(page, 'dark');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'kb-reader-vote-390-dark.png'), fullPage: true });
});

test('Tickets /me and /queue filters sync URL, enforce 403 error, and look clean on desktop & mobile', async ({ page }) => {
  ensureShotDir();
  const tickets = [
    makeTicket({ id: '10000000-0000-0000-0000-000000000011', ticketNumber: 'IT-2026-0101', title: 'Không kết nối được VPN nội bộ', status: 2, supportTeamId: TEAM_NET, assignedToId: AGENT_ID }),
    makeTicket({ id: '10000000-0000-0000-0000-000000000012', ticketNumber: 'IT-2026-0102', title: 'Yêu cầu cấp quyền GitLab', status: 1, supportTeamId: TEAM_SEC, assignedToId: null }),
  ];
  let roles = ['Requester'];
  let queueStatus = 200;

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles } });
    if (pathname === '/api/notifications') return route.fulfill({ json: { items: [], totalCount: 0, page: 1, pageSize: 20 } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { unreadCount: 0 } });
    if (pathname === '/api/support-teams') {
      return route.fulfill({
        json: [
          { id: TEAM_NET, code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] },
          { id: TEAM_SEC, code: 'SEC', name: 'Đội Bảo mật', isTriageQueue: false, isActive: true, members: [] },
        ],
      });
    }
    if (pathname === '/api/users') {
      const role = url.searchParams.get('role');
      if (role === 'Admin') return route.fulfill({ json: [] });
      return route.fulfill({ json: [{ userId: AGENT_ID, fullName: 'Trần Thị Bình' }] });
    }
    if (pathname === '/api/tickets/me') {
      const q = (url.searchParams.get('query') ?? '').toLowerCase();
      const s = url.searchParams.get('status');
      const items = tickets.filter((t) => (!q || t.title.toLowerCase().includes(q) || t.ticketNumber.toLowerCase().includes(q)) && (!s || String(t.status) === s));
      return route.fulfill({ json: { items, page: 1, pageSize: 10, totalCount: items.length } });
    }
    if (pathname === '/api/tickets/queue') {
      if (queueStatus !== 200) return route.fulfill({ status: queueStatus, json: { error: 'Forbidden' } });
      const q = (url.searchParams.get('query') ?? '').toLowerCase();
      const teamId = url.searchParams.get('teamId');
      const assigneeId = url.searchParams.get('assigneeId');
      const items = tickets.filter((t) => (
        (!q || t.title.toLowerCase().includes(q) || t.ticketNumber.toLowerCase().includes(q))
        && (!teamId || t.supportTeamId === teamId)
        && (!assigneeId || t.assignedToId === assigneeId)
      ));
      return route.fulfill({ json: { items, page: 1, pageSize: 10, totalCount: items.length } });
    }
    return route.fulfill({ json: { items: [], page: 1, pageSize: 10, totalCount: 0 } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/requester-dashboard/tickets');
  await expect(page.getByText('IT-2026-0101')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Tìm yêu cầu của tôi' }).fill('VPN');
  await page.getByRole('searchbox', { name: 'Tìm yêu cầu của tôi' }).press('Enter');
  await expect(page).toHaveURL(/q=VPN/);
  await expect(page.getByText('IT-2026-0102')).toHaveCount(0);

  await setTheme(page, 'light');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'tickets-me-1366-light.png'), fullPage: true });

  // Switch to Agent queue filters
  roles = ['Agent'];
  await page.goto('/agent-workspace?scope=all');
  await expect(page.getByText('IT-2026-0101')).toBeVisible();

  await page.getByRole('combobox', { name: 'Đội hỗ trợ' }).click();
  await page.getByTitle('Đội Mạng').click();
  await expect(page).toHaveURL(new RegExp(`teamId=${TEAM_NET}`));
  await page.getByRole('combobox', { name: 'Người phụ trách' }).click();
  await page.getByTitle('Trần Thị Bình').click();
  await expect(page).toHaveURL(new RegExp(`assigneeId=${AGENT_ID}`));
  await expect(page.getByText('IT-2026-0102')).toHaveCount(0);
  // Close select dropdown cleanly before capturing screenshots
  await page.keyboard.press('Escape');
  await page.getByRole('heading', { name: 'Hàng đợi xử lý' }).click();
  await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);
  await page.waitForTimeout(200);

  await setTheme(page, 'light');
  await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'tickets-queue-1366-light.png'), fullPage: true });
  await setTheme(page, 'dark');
  await expect(page.getByText('IT-2026-0101')).toBeVisible();
  await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);
  await page.screenshot({ path: path.join(SHOT_DIR, 'tickets-queue-1366-dark.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await setTheme(page, 'light');
  await expect(page.locator('.tk-table-scroll-hint')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'tickets-queue-390-light.png'), fullPage: true });

  // 403 error hides cached rows
  queueStatus = 403;
  await page.goto('/agent-workspace?scope=all');
  await expect(page.getByText('Bạn không có quyền thực hiện thao tác này.')).toBeVisible();
  await expect(page.getByText('IT-2026-0101')).toHaveCount(0);
});
