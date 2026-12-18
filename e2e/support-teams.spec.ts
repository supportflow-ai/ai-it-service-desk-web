import { storedSession } from '../tests/proof';
import { test, expect } from './fixtures';

const netTeam = {
  id: '00000000-0000-0000-0000-0000000000a2',
  code: 'NET',
  name: 'Đội Mạng',
  isTriageQueue: false,
  isActive: true,
  members: [{ userId: 'u-1', displayName: 'Trần Thị Bình', isLead: true }],
};

test('Admin sees the support teams with their members', async ({ page, api }) => {
  api.roles = ['Admin'];
  api.supportTeams = [netTeam];
  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/support-teams');
  await expect(page.getByRole('heading', { name: 'Quản lý đội hỗ trợ' })).toBeVisible();
  await expect(page.getByText('Đội Mạng', { exact: true })).toBeVisible();
  await expect(page.getByText('Trần Thị Bình')).toBeVisible();
  await expect(page.getByText('Trưởng nhóm', { exact: true })).toBeVisible();
});

test('Admin creates a team and it appears in the list', async ({ page, api }) => {
  api.roles = ['Admin'];
  api.supportTeams = [netTeam];
  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/support-teams');
  await expect(page.getByText('Đội Mạng', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Tạo đội/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Mã đội').fill('SEC');
  await dialog.getByLabel('Tên đội').fill('Đội Bảo mật');
  await dialog.getByRole('button', { name: 'Tạo đội' }).click();
  await expect(page.getByText('Đội Bảo mật', { exact: true })).toBeVisible();
  expect(api.supportTeamWrites).toEqual([{ key: 'POST /api/support-teams', body: { code: 'SEC', name: 'Đội Bảo mật' } }]);
});

test('creating a team with a code already in use says so', async ({ page, api }) => {
  api.roles = ['Admin'];
  api.supportTeams = [netTeam];
  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/support-teams');
  await expect(page.getByText('Đội Mạng', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Tạo đội/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Mã đội').fill('NET');
  await dialog.getByLabel('Tên đội').fill('Đội Mạng 2');
  await dialog.getByRole('button', { name: 'Tạo đội' }).click();
  await expect(dialog.getByText('Mã đội này đã tồn tại. Hãy chọn mã khác.')).toBeVisible();
});
