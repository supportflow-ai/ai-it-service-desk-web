import { storedSession } from '../tests/proof';
import { test, expect } from './fixtures';

const binh = { userId: '00000000-0000-0000-0000-000000000005', fullName: 'Trần Thị Bình' };
const an = { userId: '00000000-0000-0000-0000-000000000011', fullName: 'Nguyễn Văn An' };
const rolesPath = (userId: string) => `PUT /api/users/${userId}/roles`;

test.beforeEach(async ({ page, api }) => {
  api.roles = ['Admin'];
  // Bình is both a requester and an agent; An is only a requester.
  api.adminUsers = [
    { ...binh, roles: ['Requester', 'Agent'], version: 'v1' },
    { ...an, roles: ['Requester'], version: 'v2' },
  ];
  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/admin-panel');
  await expect(page.getByRole('heading', { name: 'Quản trị phân quyền người dùng' })).toBeVisible();
});

const rowOf = (page: import('@playwright/test').Page, name: string) => page.getByRole('row', { name: new RegExp(name) });

test('lists each person once with every role, and the filter narrows by role', async ({ page }) => {
  await expect(rowOf(page, 'Trần Thị Bình').getByText('Requester', { exact: true })).toBeVisible();
  await expect(rowOf(page, 'Trần Thị Bình').getByText('Agent', { exact: true })).toBeVisible();
  await expect(rowOf(page, 'Nguyễn Văn An').getByText('Agent', { exact: true })).toHaveCount(0);
  await page.getByText('Kỹ thuật viên', { exact: true }).click();
  await expect(rowOf(page, 'Trần Thị Bình')).toBeVisible();
  await expect(rowOf(page, 'Nguyễn Văn An')).toHaveCount(0);
});

test('granting a role sends the full role set and the list shows it afterwards', async ({ page, api }) => {
  await rowOf(page, 'Nguyễn Văn An').getByRole('button', { name: 'Phân quyền' }).click();
  await page.getByRole('checkbox', { name: 'Kỹ thuật viên (Agent)' }).press('Space');
  await page.getByRole('button', { name: 'Lưu vai trò' }).click();
  // The dialog closes and the reloaded list shows the new role (the toast is transient, so it is not asserted).
  await expect(page.getByRole('button', { name: 'Lưu vai trò' })).toHaveCount(0);
  await expect(rowOf(page, 'Nguyễn Văn An').getByText('Agent', { exact: true })).toBeVisible();
  expect(api.roleWrites).toHaveLength(1);
  expect(api.roleWrites[0]?.key).toBe(rolesPath(an.userId));
  expect(api.roleWrites[0]?.body).toMatchObject({ expectedVersion: 'v2' });
  const sent = (api.roleWrites[0]?.body as { roles: string[] }).roles;
  expect([...sent].sort()).toEqual(['Agent', 'Requester']);
});

test('removing every role is refused in the dialog and sends nothing', async ({ page, api }) => {
  await rowOf(page, 'Nguyễn Văn An').getByRole('button', { name: 'Phân quyền' }).click();
  await page.getByRole('checkbox', { name: 'Người dùng (Requester)' }).press('Space');
  await page.getByRole('button', { name: 'Lưu vai trò' }).click();
  await expect(page.getByText('Người dùng phải có ít nhất một vai trò.')).toBeVisible();
  expect(api.roleWrites).toEqual([]);
});

test('a refused role change keeps the dialog open with the error and changes nothing', async ({ page, api }) => {
  api.roleWriteStatus = 403;
  await rowOf(page, 'Nguyễn Văn An').getByRole('button', { name: 'Phân quyền' }).click();
  await page.getByRole('checkbox', { name: 'Quản trị viên (Admin)' }).press('Space');
  await page.getByRole('button', { name: 'Lưu vai trò' }).click();
  await expect(page.getByText('Bạn không có quyền thực hiện thao tác này.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu vai trò' })).toBeVisible();
  expect(api.roleWrites).toHaveLength(1);
  await page.getByRole('button', { name: 'Hủy' }).click();
  await expect(rowOf(page, 'Nguyễn Văn An').getByText('Admin', { exact: true })).toHaveCount(0);
});
