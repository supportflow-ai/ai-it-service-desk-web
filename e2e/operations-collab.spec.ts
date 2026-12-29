import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { storedSession } from '../tests/proof';
import { user } from '../tests/fixtures';

const SHOT_DIR = path.resolve(process.cwd(), 'docs/design/p8/P8B/screenshots');
const DEPT_IT = '00000000-0000-0000-0000-0000000000d1';
const DEPT_HR = '00000000-0000-0000-0000-0000000000d2';
const TEAM_NET = '00000000-0000-0000-0000-0000000000a2';
const TEAM_SEC = '00000000-0000-0000-0000-0000000000a3';
const TICKET_ID = '00000000-0000-0000-0000-0000000000c1';
const N1_ID = '00000000-0000-0000-0000-0000000000b1';
const N2_ID = '00000000-0000-0000-0000-0000000000b2';
const U1_ID = '11111111-1111-1111-1111-111111111111';

function ensureShotDir() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  const targetLabel = theme === 'dark' ? 'Tối' : 'Sáng';
  const currentBtn = page.getByRole('button', { name: /^Giao diện:/ });
  const currentName = (await currentBtn.getAttribute('aria-label')) ?? '';
  if (!currentName.endsWith(targetLabel)) {
    await currentBtn.click();
    await page.locator('.ant-dropdown:not(.ant-dropdown-hidden) [role="menuitem"]').filter({ hasText: targetLabel }).click();
    await expect(page.getByRole('button', { name: `Giao diện: ${targetLabel}` })).toBeVisible();
  }
  await expect(page.locator('.ant-dropdown:not(.ant-dropdown-hidden)')).toHaveCount(0);
  await page.waitForTimeout(250);
}

async function seedSession(page: Page) {
  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
}

test('notification center opens from header bell, filters, marks read, handles error, and navigates', async ({ page }) => {
  ensureShotDir();
  let n1Read = false;
  let listAttempts = 0;

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Agent'] } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { count: n1Read ? 0 : 1 } });
    if (pathname === '/api/notifications') {
      listAttempts += 1;
      if (listAttempts === 1) return route.fulfill({ status: 500, json: { error: 'Temporary error' } });
      const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
      const all = [
        {
          id: N1_ID,
          eventType: 'TicketAssigned',
          title: 'Bạn được phân công SD-401',
          body: 'Sự cố mất VPN tại văn phòng chính.',
          entityType: 'Ticket',
          entityId: TICKET_ID,
          isRead: n1Read,
          readAt: n1Read ? '2026-12-23T10:05:00Z' : null,
          createdAt: '2026-12-23T10:00:00Z',
        },
        {
          id: N2_ID,
          eventType: 'SlaAtRisk',
          title: 'Cảnh báo SLA sắp chạm ngưỡng SD-388',
          body: 'Còn 30 phút trước hạn phản hồi.',
          entityType: 'Ticket',
          entityId: TICKET_ID,
          isRead: true,
          readAt: '2026-12-23T08:00:00Z',
          createdAt: '2026-12-23T07:30:00Z',
        },
      ];
      const items = unreadOnly ? all.filter((i) => !i.isRead) : all;
      return route.fulfill({ json: { items, page: 1, pageSize: 20, totalCount: items.length, unreadCount: n1Read ? 0 : 1 } });
    }
    if (pathname === `/api/notifications/${N1_ID}/read`) {
      n1Read = true;
      return route.fulfill({ json: { id: N1_ID, isRead: true } });
    }
    if (pathname === '/api/notifications/read-all') {
      n1Read = true;
      return route.fulfill({ json: { updatedCount: 1 } });
    }
    if (pathname === '/api/tickets') {
      return route.fulfill({ json: { items: [], page: 1, pageSize: 20, totalCount: 0 } });
    }
    if (pathname.startsWith('/api/tickets/')) {
      return route.fulfill({
        json: {
          id: TICKET_ID,
          ticketNumber: 'SD-401',
          title: 'Mất VPN văn phòng chính',
          description: 'Không kết nối được VPN',
          category: 'VPN',
          priority: 'High',
          status: 'Open',
          requesterId: user.userId,
          requesterName: user.fullName,
          assigneeId: user.userId,
          supportTeamId: TEAM_NET,
          revision: 1,
          createdAt: '2026-12-23T09:00:00Z',
          updatedAt: '2026-12-23T09:00:00Z',
        },
      });
    }
    return route.fulfill({ json: [] });
  });

  await seedSession(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/agent-workspace');
  await expect(page.getByRole('textbox', { name: /Tìm kiếm/ })).toBeDisabled();

  await page.getByRole('button', { name: 'Thông báo (1 chưa đọc)' }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  await drawer.getByRole('button', { name: 'Thử lại' }).click();
  await expect(drawer.getByText('Bạn được phân công SD-401')).toBeVisible();

  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'notifications-drawer-1366-light.png') });

  await drawer.getByRole('button', { name: 'Đóng' }).click();
  await expect(drawer).toBeHidden();
  await setTheme(page, 'dark');
  await page.getByRole('button', { name: 'Thông báo (1 chưa đọc)' }).click();
  await expect(drawer.getByText('Bạn được phân công SD-401')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOT_DIR, 'notifications-drawer-1366-dark.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'notifications-drawer-390-dark.png') });

  await drawer.getByRole('button', { name: 'Đóng' }).click();
  await expect(drawer).toBeHidden();
  await setTheme(page, 'light');
  await page.getByRole('button', { name: 'Thông báo (1 chưa đọc)' }).click();
  await expect(drawer.getByText('Bạn được phân công SD-401')).toBeVisible();
  await page.waitForTimeout(400);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'notifications-drawer-390-light.png') });

  await page.getByRole('dialog').getByText('Chưa đọc').click();
  await expect(page.getByText('Cảnh báo SLA sắp chạm ngưỡng SD-388')).toBeHidden();
  await page.getByRole('button', { name: /Bạn được phân công SD-401/ }).click();
  await expect(page).toHaveURL(new RegExp(`/agent-workspace/tickets/${TICKET_ID}`));
  expect(n1Read).toBe(true);
});

test('Admin creates user (409 then 201), assigns department, and filters by departmentId', async ({ page }) => {
  ensureShotDir();
  const seenDept: (string | null)[] = [];
  const deptUpdates: unknown[] = [];
  const departments = [
    { id: DEPT_IT, code: 'IT', name: 'Công nghệ thông tin', description: 'Đội ngũ IT' },
    { id: DEPT_HR, code: 'HR', name: 'Nhân sự', description: 'Hành chính nhân sự' },
  ];
  const usersState = [
    {
      userId: U1_ID,
      email: 'binh@example.invalid',
      fullName: 'Trần Thị Bình',
      roles: ['Agent'],
      isActive: true,
      isLockedOut: false,
      departmentId: null as string | null,
      departmentName: null as string | null,
      version: 'v1',
    },
  ];

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Admin'] } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (pathname === '/api/departments') return route.fulfill({ json: departments });
    if (pathname === '/api/admin/users' && method === 'GET') {
      const deptFilter = url.searchParams.get('departmentId');
      seenDept.push(deptFilter);
      const items = deptFilter ? usersState.filter((u) => u.departmentId === deptFilter) : usersState;
      return route.fulfill({ json: { items, page: 1, pageSize: 20, totalCount: items.length } });
    }
    if (pathname === '/api/admin/users' && method === 'POST') {
      const body = route.request().postDataJSON() as { email: string; fullName?: string; roles: string[]; departmentId?: string | null };
      if (body.email === 'dup@example.invalid') {
        return route.fulfill({ status: 409, json: { error: 'Duplicate' } });
      }
      usersState.push({
        userId: '22222222-2222-2222-2222-222222222222',
        email: body.email,
        fullName: body.fullName ?? 'Nhân sự mới',
        roles: body.roles,
        isActive: true,
        isLockedOut: false,
        departmentId: body.departmentId ?? null,
        departmentName: departments.find((d) => d.id === body.departmentId)?.name ?? null,
        version: 'v1',
      });
      return route.fulfill({
        status: 201,
        json: {
          userId: '22222222-2222-2222-2222-222222222222',
          email: body.email,
          fullName: body.fullName ?? null,
          roles: body.roles,
          departmentId: body.departmentId ?? null,
          inviteQueued: true,
        },
      });
    }
    if (pathname === `/api/users/${U1_ID}/department` && method === 'PUT') {
      const body = route.request().postDataJSON() as { departmentId: string | null };
      deptUpdates.push(body);
      const first = usersState[0];
      if (first) {
        first.departmentId = body.departmentId;
        first.departmentName = departments.find((d) => d.id === body.departmentId)?.name ?? null;
      }
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: [] });
  });

  await seedSession(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/admin-panel');
  await expect(page.getByText('Trần Thị Bình')).toBeVisible();

  await page.getByRole('button', { name: /Tạo người dùng/ }).click();
  const createDialog = page.getByRole('dialog');
  await createDialog.getByRole('textbox', { name: 'Email' }).fill('dup@example.invalid');
  await createDialog.getByLabel(/Họ tên/).fill('Lê Mới');
  await createDialog.getByRole('button', { name: 'Tạo người dùng' }).click();
  await expect(createDialog.getByText('Email này đã tồn tại trong hệ thống.')).toBeVisible();

  await createDialog.getByRole('textbox', { name: 'Email' }).fill('new-user@example.invalid');
  await createDialog.getByRole('button', { name: 'Tạo người dùng' }).click();
  await expect(page.getByText('new-user@example.invalid')).toBeVisible();

  await page.getByRole('row', { name: /Trần Thị Bình/ }).getByRole('button', { name: 'Phòng ban' }).click();
  const deptDialog = page.getByRole('dialog');
  await deptDialog.getByRole('combobox', { name: 'Chọn phòng ban cho người dùng' }).click();
  await page.locator('.ant-select-dropdown:visible').getByText('Công nghệ thông tin (IT)').click();
  await deptDialog.getByRole('button', { name: 'Lưu phòng ban' }).click();
  await expect.poll(() => deptUpdates.length).toBe(1);

  await page.getByRole('combobox', { name: 'Lọc theo phòng ban' }).click();
  await page.locator('.ant-select-dropdown:visible').getByText('Công nghệ thông tin (IT)').click();
  await expect.poll(() => seenDept.includes(DEPT_IT)).toBe(true);
  await page.getByRole('heading', { name: /Quản trị người dùng/ }).click();
  await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);

  await setTheme(page, 'light');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'admin-users-1366-light.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await setTheme(page, 'dark');
  await page.waitForTimeout(200);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'admin-users-390-dark.png'), fullPage: true });
});

test('Admin manages category routing rules in /support-teams and Requester gets 403', async ({ page }) => {
  ensureShotDir();
  const teams = [
    { id: TEAM_NET, code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] },
    { id: TEAM_SEC, code: 'SEC', name: 'Đội Bảo mật', isTriageQueue: false, isActive: true, members: [] },
  ];
  const categories = [
    { code: 'NET', name: 'Mạng nội bộ', description: 'Wi-Fi, LAN', defaultPriority: 'Medium' },
    { code: 'SEC', name: 'Bảo mật', description: 'An toàn thông tin', defaultPriority: 'High' },
  ];
  let rules: {
    categoryId: string;
    supportTeamId: string;
    supportTeamName: string | null;
    supportTeamCode: string | null;
    isActive: boolean;
    updatedAt: string;
  }[] = [
    {
      categoryId: 'NET',
      supportTeamId: TEAM_NET,
      supportTeamName: 'Đội Mạng',
      supportTeamCode: 'NET',
      isActive: true,
      updatedAt: '2026-12-23T10:00:00Z',
    },
  ];
  let currentRoles = ['Admin'];

  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: currentRoles } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (pathname === '/api/users') return route.fulfill({ json: [] });
    if (pathname === '/api/support-teams') return route.fulfill({ json: teams });
    if (pathname === '/api/categories') return route.fulfill({ json: categories });
    if (pathname === '/api/support-teams/routing-rules' && method === 'GET') {
      return route.fulfill({ json: rules });
    }
    if (pathname.startsWith('/api/support-teams/routing-rules/') && method === 'PUT') {
      const catId = pathname.split('/').pop() ?? '';
      const body = route.request().postDataJSON() as { supportTeamId: string; isActive: boolean };
      const team = teams.find((t) => t.id === body.supportTeamId);
      const next = {
        categoryId: catId,
        supportTeamId: body.supportTeamId,
        supportTeamName: team?.name ?? null,
        supportTeamCode: team?.code ?? null,
        isActive: body.isActive,
        updatedAt: '2026-12-23T11:30:00Z',
      };
      rules = [...rules.filter((r) => r.categoryId !== catId), next];
      return route.fulfill({ json: next });
    }
    if (pathname.startsWith('/api/support-teams/routing-rules/') && method === 'DELETE') {
      const catId = pathname.split('/').pop() ?? '';
      rules = rules.filter((r) => r.categoryId !== catId);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: [] });
  });

  await seedSession(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/support-teams');
  await page.getByRole('tab', { name: 'Quy tắc định tuyến' }).click();
  const tabPanel = page.getByRole('tabpanel', { name: 'Quy tắc định tuyến' });
  await expect(tabPanel.getByText('Mạng nội bộ', { exact: true })).toBeVisible();
  await expect(tabPanel.getByText('Bảo mật', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Cấu hình định tuyến SEC' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('.ant-select').click();
  await page.locator('.ant-select-dropdown:visible').getByText('Đội Bảo mật (SEC)').click();
  await dialog.getByRole('button', { name: 'Lưu quy tắc' }).click();
  await expect(tabPanel.getByRole('row', { name: /SEC/ }).getByText('Đội Bảo mật')).toBeVisible();

  await setTheme(page, 'light');
  await expect(dialog).toBeHidden();
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'routing-rules-1366-light.png'), fullPage: true });

  await setTheme(page, 'dark');
  await page.screenshot({ path: path.join(SHOT_DIR, 'routing-rules-1366-dark.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await setTheme(page, 'light');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: path.join(SHOT_DIR, 'routing-rules-390-light.png'), fullPage: true });

  // Delete rule
  await page.getByRole('button', { name: 'Xóa quy tắc NET' }).click();
  await page.locator('.ant-popover:visible').getByRole('button', { name: 'Xóa' }).click();
  await expect(tabPanel.getByRole('row', { name: /NET/ }).getByText('Chưa cấu hình')).toBeVisible();

  // Requester denied admin routes
  currentRoles = ['Requester'];
  await page.goto('/support-teams');
  await expect(page).toHaveURL(/\/403$/);
  await page.goto('/admin-panel');
  await expect(page).toHaveURL(/\/403$/);
});

test('keyboard Escape restores trigger focus for notifications', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Admin'] } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (pathname === '/api/notifications') return route.fulfill({ json: { items: [], page: 1, pageSize: 20, totalCount: 0, unreadCount: 0 } });
    return route.fulfill({ json: [] });
  });

  await seedSession(page);
  await page.goto('/agent-workspace');
  await expect(page.getByRole('heading', { name: 'Hàng đợi xử lý' })).toBeVisible();
  const bell = page.locator('.nf-bell-btn');
  await expect(bell).toBeVisible();
  await bell.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog');
  await expect(drawer).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('.nf-drawer')))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(bell).toBeFocused();
});

test('keyboard Escape restores trigger focus for create user modal', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Admin'] } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (pathname === '/api/departments') return route.fulfill({ json: [] });
    if (pathname === '/api/admin/users') return route.fulfill({ json: { items: [], page: 1, pageSize: 20, totalCount: 0 } });
    return route.fulfill({ json: [] });
  });

  await seedSession(page);
  await page.goto('/admin-panel');
  const createBtn = page.getByRole('button', { name: /Tạo người dùng/ });
  await expect(createBtn).toBeVisible();
  await createBtn.focus();
  await page.keyboard.press('Enter');
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect.poll(() => modal.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(createBtn).toBeFocused();
});

test('keyboard Escape restores trigger focus for routing rule modal', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/api/auth/me') return route.fulfill({ json: { ...user, roles: ['Admin'] } });
    if (pathname === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (pathname === '/api/categories') return route.fulfill({ json: [{ code: 'SEC', name: 'Bảo mật', description: 'An toàn', defaultPriority: 'High' }] });
    if (pathname === '/api/support-teams') return route.fulfill({ json: [{ id: TEAM_SEC, code: 'SEC', name: 'Đội Bảo mật', isTriageQueue: false, isActive: true, members: [] }] });
    if (pathname === '/api/support-teams/routing-rules') return route.fulfill({ json: [] });
    return route.fulfill({ json: [] });
  });

  await seedSession(page);
  await page.goto('/support-teams');
  const routingTab = page.getByRole('tab', { name: 'Quy tắc định tuyến' });
  await routingTab.focus();
  await page.keyboard.press('Enter');
  const panel = page.getByRole('tabpanel', { name: 'Quy tắc định tuyến' });
  const cfgBtn = panel.getByRole('button', { name: /Cấu hình định tuyến SEC/ });
  await expect(cfgBtn).toBeVisible();
  await cfgBtn.focus();
  await page.keyboard.press('Enter');
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect.poll(() => modal.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(cfgBtn).toBeFocused();
});
