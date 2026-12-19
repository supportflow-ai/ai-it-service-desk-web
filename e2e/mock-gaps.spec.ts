import { proof, storedSession } from '../tests/proof';
import { test, expect } from './fixtures';
import { namedAgent, ownDraft, ticketA, ticketB, user } from '../tests/fixtures';
import { allowedActionsFor } from '../tests/allowedActions';
import type { TicketDto } from '../src/features/tickets/model/ticket.types';

const slaClock = {
  targetMinutes: 60,
  elapsedMinutes: 45,
  remainingMinutes: 15,
  deadline: '2026-12-20T09:00:00Z',
  isBreached: false,
  state: 'RunningAtRisk',
};

const atRiskSla = {
  isApplicable: true,
  evaluatedAt: '2026-12-20T08:00:00Z',
  overallStatus: 'AtRisk',
  firstResponse: slaClock,
  resolution: slaClock,
};

type SupportTeamRecord = {
  id: string;
  code: string;
  name: string;
  isTriageQueue: boolean;
  isActive: boolean;
  members: { userId: string; displayName: string | null; isLead: boolean }[];
};

const baseNetTeam = (): SupportTeamRecord => ({
  id: '00000000-0000-0000-0000-0000000000a2',
  code: 'NET',
  name: 'Đội Mạng',
  isTriageQueue: false,
  isActive: true,
  members: [{ userId: '00000000-0000-0000-0000-0000000000a9', displayName: 'Lê Minh Tuấn', isLead: false }],
});

// Nhóm 1 — Xác thực & Tài khoản
test('auth-register-ui: validate mật khẩu yếu, báo lỗi email trùng, đăng ký thành công về role Requester', async ({ page }) => {
  const registerBodies: unknown[] = [];
  let shouldRejectDuplicate = true;

  await page.route('**/api/auth/register', async (route) => {
    registerBodies.push(route.request().postDataJSON());
    if (shouldRejectDuplicate) {
      return route.fulfill({ status: 400, json: { errors: ['Email is already registered.'] } });
    }
    return route.fulfill({
      status: 201,
      json: {
        token: proof(),
        user: {
          userId: '00000000-0000-0000-0000-000000000077',
          email: 'new-user@example.invalid',
          fullName: 'Phạm Minh Khôi',
          roles: ['Requester'],
        },
      },
    });
  });

  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Đăng ký tài khoản' })).toBeVisible();

  // Mật khẩu yếu bị chặn ở client, không gọi API
  await page.getByLabel('Họ và tên').fill('Phạm Minh Khôi');
  await page.getByLabel('Email').fill('new-user@example.invalid');
  await page.getByLabel('Mật khẩu').fill('weak1234');
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(page.getByText('Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số.')).toBeVisible();
  expect(registerBodies).toHaveLength(0);

  // Email trùng trả 400 -> giữ người dùng ở /register và hiển thị lỗi tiếng Việt
  await page.getByLabel('Mật khẩu').fill('StrongPass1');
  const duplicateResponse = page.waitForResponse((res) => res.url().includes('/api/auth/register') && res.status() === 400);
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await duplicateResponse;
  await expect(page.getByText('Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.')).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);

  // Đăng ký hợp lệ -> trả 201 role Requester và điều hướng về /login
  shouldRejectDuplicate = false;
  const submitButton = page.locator('button[type="submit"]');
  await expect(submitButton).toBeEnabled();
  const successResponse = page.waitForResponse((res) => res.url().includes('/api/auth/register') && res.status() === 201);
  await submitButton.click();
  const created = await (await successResponse).json() as { user: { roles: string[] } };
  expect(created.user.roles).toEqual(['Requester']);
  await expect(page).toHaveURL(/\/login$/);
  expect(registerBodies).toEqual([
    { email: 'new-user@example.invalid', password: 'StrongPass1', fullName: 'Phạm Minh Khôi' },
    { email: 'new-user@example.invalid', password: 'StrongPass1', fullName: 'Phạm Minh Khôi' },
  ]);
});

test('auth-password-ui: đổi mật khẩu qua modal, kiểm xác nhận mật khẩu, báo lỗi sai mật khẩu cũ và thành công', async ({ page, api }) => {
  void api;
  const passwordBodies: unknown[] = [];
  let shouldFailOldPassword = true;

  await page.route('**/api/auth/change-password', async (route) => {
    passwordBodies.push(route.request().postDataJSON());
    if (shouldFailOldPassword) {
      return route.fulfill({ status: 400, json: { error: 'Invalid current password.' } });
    }
    return route.fulfill({ status: 200, json: { message: 'Đổi mật khẩu thành công.' } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/requester-dashboard/tickets');
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();

  const dialog = page.getByRole('dialog', { name: 'Đổi mật khẩu' });
  await expect(dialog).toBeVisible();

  // Xác nhận mật khẩu không khớp -> không gửi API
  await dialog.getByLabel('Mật khẩu hiện tại').fill('OldPass123');
  await dialog.getByLabel('Mật khẩu mới', { exact: true }).fill('NewPass123');
  await dialog.getByLabel('Xác nhận mật khẩu mới').fill('Different123');
  await dialog.getByRole('button', { name: 'Lưu mật khẩu' }).click();
  await expect(dialog.getByText('Mật khẩu xác nhận không khớp.')).toBeVisible();
  expect(passwordBodies).toHaveLength(0);

  // Sai mật khẩu cũ -> hiện cảnh báo lỗi và giữ modal mở
  await dialog.getByLabel('Xác nhận mật khẩu mới').fill('NewPass123');
  const failRes = page.waitForResponse((res) => res.url().includes('/api/auth/change-password') && res.status() === 400);
  await dialog.getByRole('button', { name: 'Lưu mật khẩu' }).click();
  await failRes;
  await expect(dialog.getByRole('alert').getByText('Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.')).toBeVisible();
  await expect(dialog).toBeVisible();

  // Đổi thành công -> hiện thông báo và đóng modal
  shouldFailOldPassword = false;
  const okRes = page.waitForResponse((res) => res.url().includes('/api/auth/change-password') && res.status() === 200);
  await dialog.getByRole('button', { name: 'Lưu mật khẩu' }).click();
  await okRes;
  await expect(page.getByText('Đổi mật khẩu thành công.')).toBeVisible();
  await expect(dialog).toBeHidden();
  expect(passwordBodies).toEqual([
    { currentPassword: 'OldPass123', newPassword: 'NewPass123' },
    { currentPassword: 'OldPass123', newPassword: 'NewPass123' },
  ]);
});

// Nhóm 2 — Quản trị Users & Phòng ban
test('admin-users-search-filter: lọc theo tab vai trò và phân trang trên AdminUsersPage', async ({ page, api }) => {
  api.roles = ['Admin'];
  const requestedQueries: string[] = [];

  await page.route('**/api/admin/users**', async (route) => {
    const url = new URL(route.request().url());
    requestedQueries.push(url.search);
    const pageNum = Number(url.searchParams.get('page') ?? '1');
    const role = url.searchParams.get('role');

    if (role === 'Agent') {
      return route.fulfill({
        json: {
          items: [{ userId: '00000000-0000-0000-0000-000000000010', fullName: 'Kỹ thuật viên A', roles: ['Requester', 'Agent'], version: 'v1' }],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        },
      });
    }
    if (role === 'Admin') {
      return route.fulfill({
        json: {
          items: [{ userId: '00000000-0000-0000-0000-000000000011', fullName: 'Quản trị viên A', roles: ['Admin'], version: 'v1' }],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        },
      });
    }
    if (role === 'Requester') {
      return route.fulfill({
        json: {
          items: [{ userId: '00000000-0000-0000-0000-000000000012', fullName: 'Người dùng A', roles: ['Requester'], version: 'v1' }],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        },
      });
    }
    const items = pageNum === 2
      ? [{ userId: '00000000-0000-0000-0000-000000000021', fullName: 'Nhân sự trang 2', roles: ['Requester'], version: 'v1' }]
      : [{ userId: '00000000-0000-0000-0000-000000000001', fullName: 'Nhân sự trang 1', roles: ['Requester'], version: 'v1' }];
    return route.fulfill({ json: { items, page: pageNum, pageSize: 20, totalCount: 21 } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/admin-panel');
  await expect(page.getByText('Nhân sự trang 1')).toBeVisible();

  // Chuyển sang trang 2
  const page2Res = page.waitForResponse((res) => res.url().includes('/api/admin/users') && res.url().includes('page=2'));
  await page.locator('.ant-pagination-next').click();
  await page2Res;
  await expect(page.getByText('Nhân sự trang 2')).toBeVisible();

  // Lọc theo từng vai trò (tự quay về trang 1)
  const main = page.getByRole('main');
  const roleFilter = main.locator('.ant-radio-group');
  const requesterRes = page.waitForResponse((res) => res.url().includes('/api/admin/users') && res.url().includes('role=Requester'));
  await roleFilter.getByText('Người yêu cầu', { exact: true }).click();
  await requesterRes;
  await expect(page.getByText('Người dùng A')).toBeVisible();

  const agentRes = page.waitForResponse((res) => res.url().includes('/api/admin/users') && res.url().includes('role=Agent'));
  await roleFilter.getByText('Kỹ thuật viên', { exact: true }).click();
  await agentRes;
  await expect(page.getByText('Kỹ thuật viên A')).toBeVisible();

  const adminRes = page.waitForResponse((res) => res.url().includes('/api/admin/users') && res.url().includes('role=Admin'));
  await roleFilter.getByText('Quản trị viên', { exact: true }).click();
  await adminRes;
  await expect(page.getByText('Quản trị viên A')).toBeVisible();

  expect(requestedQueries).toContain('?page=2&pageSize=20');
  expect(requestedQueries).toContain('?page=1&pageSize=20&role=Requester');
  expect(requestedQueries).toContain('?page=1&pageSize=20&role=Agent');
  expect(requestedQueries).toContain('?page=1&pageSize=20&role=Admin');
});

test('admin-users-search-filter (search input): tìm kiếm người dùng gửi query và hiển thị email', async ({ page, api }) => {
  api.roles = ['Admin'];
  const queries: string[] = [];
  const allUsers = [
    {
      userId: '00000000-0000-0000-0000-000000000010',
      fullName: 'Nguyễn Văn An',
      email: 'an.nguyen@example.invalid',
      roles: ['Requester', 'Agent'],
      version: 'v1',
      isActive: true,
      isLockedOut: false,
    },
    {
      userId: '00000000-0000-0000-0000-000000000011',
      fullName: 'Trần Thị Bình',
      email: 'binh.tran@example.invalid',
      roles: ['Requester'],
      version: 'v1',
      isActive: true,
      isLockedOut: false,
    },
  ];

  await page.route('**/api/admin/users**', async (route) => {
    const url = new URL(route.request().url());
    const q = url.searchParams.get('query') ?? '';
    queries.push(url.search);
    const filtered = q
      ? allUsers.filter((u) =>
        `${u.fullName} ${u.email}`.toLowerCase().includes(q.toLowerCase()),
      )
      : allUsers;
    return route.fulfill({
      json: { items: filtered, page: 1, pageSize: 20, totalCount: filtered.length },
    });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/admin-panel');
  await expect(page.getByText('an.nguyen@example.invalid')).toBeVisible();
  await expect(page.getByText('binh.tran@example.invalid')).toBeVisible();

  const searchInput = page.getByPlaceholder('Tìm theo email hoặc họ tên');
  const searchRes = page.waitForResponse((res) =>
    res.url().includes('/api/admin/users') && res.url().includes('query=binh'),
  );
  await searchInput.fill('binh');
  await searchInput.press('Enter');
  await searchRes;

  await expect(page.getByText('Trần Thị Bình')).toBeVisible();
  await expect(page.getByText('Nguyễn Văn An')).toHaveCount(0);

  await searchInput.fill('');
  await searchInput.press('Enter');

  await expect(page.getByText('Nguyễn Văn An')).toBeVisible();
  await expect(page.getByText('Trần Thị Bình')).toBeVisible();
  expect(queries.some((q) => q.includes('query=binh'))).toBe(true);
});

test('admin-users-status-unlock: hiển thị trạng thái, khóa/kích hoạt qua Modal và mở khóa tạm thời', async ({ page, api }) => {
  api.roles = ['Admin'];
  const statusWrites: { path: string; body: unknown }[] = [];
  const unlockCalls: string[] = [];

  const rows = [
    {
      userId: '00000000-0000-0000-0000-000000000031',
      fullName: 'Người Dùng Hoạt Động',
      email: 'active@example.invalid',
      roles: ['Requester'],
      version: 'v1',
      isActive: true,
      isLockedOut: false,
    },
    {
      userId: '00000000-0000-0000-0000-000000000032',
      fullName: 'Người Dùng Đã Khóa',
      email: 'inactive@example.invalid',
      roles: ['Requester'],
      version: 'v1',
      isActive: false,
      isLockedOut: false,
    },
    {
      userId: '00000000-0000-0000-0000-000000000033',
      fullName: 'Người Dùng Tạm Khóa',
      email: 'lockedout@example.invalid',
      roles: ['Agent'],
      version: 'v1',
      isActive: true,
      isLockedOut: true,
    },
  ];

  await page.route('**/api/admin/users**', async (route) => (
    route.fulfill({ json: { items: rows, page: 1, pageSize: 20, totalCount: rows.length } })
  ));

  await page.route('**/api/users/*/status', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON() as { isActive: boolean; reason?: string };
    statusWrites.push({ path: pathname, body });
    const id = pathname.split('/')[3];
    const target = rows.find((r) => r.userId === id);
    if (target) target.isActive = body.isActive;
    return route.fulfill({ status: 200, json: { message: 'Cập nhật trạng thái thành công.' } });
  });

  await page.route('**/api/users/*/unlock', async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    unlockCalls.push(pathname);
    const id = pathname.split('/')[3];
    const target = rows.find((r) => r.userId === id);
    if (target) target.isLockedOut = false;
    return route.fulfill({ status: 200, json: { message: 'Mở khóa tài khoản thành công.' } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/admin-panel');

  const activeRow = page.getByRole('row', { name: /Người Dùng Hoạt Động/ });
  const inactiveRow = page.getByRole('row', { name: /Người Dùng Đã Khóa/ });
  const lockedOutRow = page.getByRole('row', { name: /Người Dùng Tạm Khóa/ });

  await expect(activeRow.getByText('Hoạt động', { exact: true })).toBeVisible();
  await expect(inactiveRow.getByText('Đã khóa', { exact: true })).toBeVisible();
  await expect(lockedOutRow.getByText('Tạm khóa đăng nhập', { exact: true })).toBeVisible();

  // Khóa tài khoản đang hoạt động qua Modal kèm lý do
  await activeRow.getByRole('button', { name: 'Khóa', exact: true }).click();
  const lockDialog = page.getByRole('dialog', { name: 'Khóa tài khoản' });
  await expect(lockDialog).toBeVisible();
  await lockDialog.getByPlaceholder('Nhập lý do khóa tài khoản...').fill('Nghỉ việc tạm thời');
  const lockRes = page.waitForResponse((res) => res.url().includes('/status') && res.request().method() === 'PUT');
  await lockDialog.getByRole('button', { name: 'Xác nhận khóa' }).click();
  await lockRes;
  await expect(activeRow.getByText('Đã khóa', { exact: true })).toBeVisible();

  // Kích hoạt lại tài khoản đang bị khóa
  await inactiveRow.getByRole('button', { name: 'Kích hoạt', exact: true }).click();
  const activateDialog = page.getByRole('dialog', { name: 'Kích hoạt tài khoản' });
  await expect(activateDialog).toBeVisible();
  const activateRes = page.waitForResponse((res) => res.url().includes('/status') && res.request().method() === 'PUT');
  await activateDialog.getByRole('button', { name: 'Xác nhận kích hoạt' }).click();
  await activateRes;
  await expect(inactiveRow.getByText('Hoạt động', { exact: true })).toBeVisible();

  // Mở khóa tài khoản tạm khóa đăng nhập
  const unlockRes = page.waitForResponse((res) => res.url().includes('/unlock') && res.request().method() === 'POST');
  await lockedOutRow.getByRole('button', { name: 'Mở khóa', exact: true }).click();
  await unlockRes;
  await expect(lockedOutRow.getByText('Hoạt động', { exact: true })).toBeVisible();

  expect(statusWrites).toEqual([
    { path: `/api/users/${rows[0]?.userId}/status`, body: { isActive: false, reason: 'Nghỉ việc tạm thời' } },
    { path: `/api/users/${rows[1]?.userId}/status`, body: { isActive: true } },
  ]);
  expect(unlockCalls).toEqual([`/api/users/${rows[2]?.userId}/unlock`]);
});

test('admin-departments-ui: tạo phòng ban, chặn trùng mã 409 và sửa phòng ban trên /departments', async ({ page, api }) => {
  api.roles = ['Admin'];
  const departments: { id: string; code: string; name: string; description: string | null }[] = [
    { id: '00000000-0000-0000-0000-000000000d01', code: 'IT', name: 'Công nghệ thông tin', description: 'Hạ tầng & phần mềm' },
  ];
  const writes: { method: string; path: string; body: unknown }[] = [];

  await page.route('**/api/departments', async (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ json: departments });
    }
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as { code: string; name: string; description?: string | null };
      writes.push({ method: 'POST', path: '/api/departments', body });
      if (departments.some((d) => d.code.toLowerCase() === body.code.toLowerCase())) {
        return route.fulfill({ status: 409, json: { error: 'Duplicate code' } });
      }
      const created = {
        id: '00000000-0000-0000-0000-000000000d02',
        code: body.code,
        name: body.name,
        description: body.description ?? null,
      };
      departments.push(created);
      return route.fulfill({ status: 201, json: created });
    }
    return route.fallback();
  });

  await page.route('**/api/departments/*', async (route) => {
    if (route.request().method() !== 'PUT') return route.fallback();
    const pathname = new URL(route.request().url()).pathname;
    const id = pathname.split('/').pop() ?? '';
    const body = route.request().postDataJSON() as { name: string; description?: string | null };
    writes.push({ method: 'PUT', path: pathname, body });
    const target = departments.find((d) => d.id === id);
    if (!target) return route.fulfill({ status: 404 });
    target.name = body.name;
    target.description = body.description ?? null;
    return route.fulfill({ status: 200, json: target });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/departments');
  await expect(page.getByRole('heading', { name: 'Quản lý phòng ban' })).toBeVisible();
  await expect(page.getByText('Công nghệ thông tin')).toBeVisible();

  // Trùng mã -> 409 hiển thị thông báo rõ ràng
  await page.getByRole('button', { name: 'Thêm phòng ban' }).click();
  const createDialog = page.getByRole('dialog', { name: 'Thêm phòng ban mới' });
  await createDialog.getByLabel('Mã phòng ban').fill('IT');
  await createDialog.getByLabel('Tên phòng ban').fill('IT Trùng');
  const dupRes = page.waitForResponse((res) => res.url().endsWith('/api/departments') && res.status() === 409);
  await createDialog.getByRole('button', { name: 'Tạo phòng ban' }).click();
  await dupRes;
  await expect(createDialog.getByText('Mã phòng ban đã tồn tại. Vui lòng chọn mã khác.')).toBeVisible();

  // Tạo phòng ban mới hợp lệ -> 201
  await createDialog.getByLabel('Mã phòng ban').fill('HR');
  await createDialog.getByLabel('Tên phòng ban').fill('Nhân sự');
  await createDialog.getByLabel('Mô tả').fill('Tuyển dụng & C&B');
  const createRes = page.waitForResponse((res) => res.url().endsWith('/api/departments') && res.status() === 201);
  await createDialog.getByRole('button', { name: 'Tạo phòng ban' }).click();
  await createRes;
  await expect(page.getByRole('row', { name: /Nhân sự/ })).toBeVisible();

  // Sửa phòng ban vừa tạo -> mã bị khóa (disabled)
  await page.getByRole('row', { name: /Nhân sự/ }).getByRole('button', { name: 'Sửa' }).click();
  const editDialog = page.getByRole('dialog', { name: 'Cập nhật phòng ban' });
  await expect(editDialog.getByLabel('Mã phòng ban')).toBeDisabled();
  await editDialog.getByLabel('Tên phòng ban').fill('Hành chính Nhân sự');
  await editDialog.getByLabel('Mô tả').fill('Vận hành nội bộ');
  const updateRes = page.waitForResponse((res) => res.url().includes('/api/departments/00000000-0000-0000-0000-000000000d02') && res.request().method() === 'PUT');
  await editDialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await updateRes;

  await expect(page.getByRole('row', { name: /Hành chính Nhân sự/ })).toBeVisible();
  expect(writes).toEqual([
    { method: 'POST', path: '/api/departments', body: { code: 'IT', name: 'IT Trùng', description: null } },
    { method: 'POST', path: '/api/departments', body: { code: 'HR', name: 'Nhân sự', description: 'Tuyển dụng & C&B' } },
    { method: 'PUT', path: '/api/departments/00000000-0000-0000-0000-000000000d02', body: { name: 'Hành chính Nhân sự', description: 'Vận hành nội bộ' } },
  ]);
});

// Nhóm 3 — Vòng đời Phiếu hỗ trợ
test('ticket-filters-sort-ui: kết hợp lọc Trạng thái, Danh mục, Ưu tiên, SLA và Sắp xếp trên Agent Queue', async ({ page, api }) => {
  api.roles = ['Agent'];
  const queueQueries: string[] = [];

  const matchedTicket: TicketDto = {
    ...ticketA,
    title: 'Sự cố VPN khẩn cấp P1',
    status: 2,
    categoryId: 'VPN',
    priority: 'P1',
    sla: atRiskSla,
  };
  const otherTicket: TicketDto = {
    ...ticketB,
    title: 'Sự cố mạng thường P3',
    status: 1,
    categoryId: 'NET',
    priority: 'P3',
  };

  await page.route('**/api/tickets/queue**', async (route) => {
    const url = new URL(route.request().url());
    queueQueries.push(url.search);
    const isCombined = url.searchParams.get('status') === '2'
      && url.searchParams.get('category') === 'VPN'
      && url.searchParams.get('priority') === 'P1'
      && url.searchParams.get('slaStatus') === 'AtRisk'
      && url.searchParams.get('sortByPriority') === 'true';
    const items = isCombined ? [matchedTicket] : [otherTicket, matchedTicket];
    return route.fulfill({ json: { items, page: 1, pageSize: 10, totalCount: items.length } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/agent-workspace');
  await expect(page.getByText('Sự cố mạng thường P3')).toBeVisible();

  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: 'Đang xử lý' }).click();

  await page.getByRole('combobox', { name: 'Danh mục' }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: 'VPN' }).click();

  await page.getByRole('combobox', { name: 'Ưu tiên' }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: 'P1 · Khẩn cấp' }).click();

  await page.getByRole('combobox', { name: 'SLA' }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: 'Sắp vi phạm' }).click();

  const finalQueueRes = page.waitForResponse((res) =>
    res.url().includes('/api/tickets/queue')
    && res.url().includes('status=2')
    && res.url().includes('category=VPN')
    && res.url().includes('priority=P1')
    && res.url().includes('slaStatus=AtRisk')
    && res.url().includes('sortByPriority=true'),
  );
  await page.locator('.ant-select', { has: page.getByRole('combobox', { name: 'Sắp xếp' }) }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: 'Sắp xếp: ưu tiên cao trước' }).click();
  await finalQueueRes;

  await expect(page.getByText('Sự cố VPN khẩn cấp P1')).toBeVisible();
  await expect(page.getByText('Sự cố mạng thường P3')).toHaveCount(0);
  expect(queueQueries.some((q) =>
    q.includes('status=2') && q.includes('category=VPN') && q.includes('priority=P1') && q.includes('slaStatus=AtRisk') && q.includes('sortByPriority=true'),
  )).toBe(true);
});

test('ticket-cancel-reopen-ui: Requester hủy phiếu mới tạo và mở lại phiếu đã giải quyết', async ({ page, api }) => {
  const cancelTicket: TicketDto = {
    ...ticketA,
    id: '10000000-0000-0000-0000-000000000031',
    ticketNumber: 'IT-2026-0031',
    title: 'Phiếu cần hủy',
    status: 1,
    requesterId: user.userId,
    revision: 7,
  };
  const reopenTicket: TicketDto = {
    ...ticketA,
    id: '10000000-0000-0000-0000-000000000032',
    ticketNumber: 'IT-2026-0032',
    title: 'Phiếu cần mở lại',
    status: 4,
    requesterId: user.userId,
    revision: 7,
  };
  api.tickets = [cancelTicket, reopenTicket];

  const lifecycleCalls: string[] = [];
  await page.route('**/api/tickets/*/cancel**', async (route) => {
    const url = new URL(route.request().url());
    lifecycleCalls.push(`POST ${url.pathname}${url.search}`);
    cancelTicket.status = 6;
    cancelTicket.revision += 1;
    return route.fulfill({ json: { ...cancelTicket, allowedActions: allowedActionsFor(['Requester'], user.userId, cancelTicket) } });
  });
  await page.route('**/api/tickets/*/reopen**', async (route) => {
    const url = new URL(route.request().url());
    lifecycleCalls.push(`POST ${url.pathname}${url.search}`);
    reopenTicket.status = 2;
    reopenTicket.revision += 1;
    return route.fulfill({ json: { ...reopenTicket, allowedActions: allowedActionsFor(['Requester'], user.userId, reopenTicket) } });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());

  // Hủy phiếu mới tạo (Submitted -> Cancelled)
  await page.goto(`/requester-dashboard/tickets/${cancelTicket.id}`);
  await expect(page.getByRole('heading', { name: 'Phiếu cần hủy' })).toBeVisible();
  await page.getByRole('button', { name: /Hủy vé/i }).click();
  await expect(page.getByText('Hủy yêu cầu này?')).toBeVisible();
  const cancelRes = page.waitForResponse((res) => res.url().includes(`/api/tickets/${cancelTicket.id}/cancel`));
  await page.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await cancelRes;
  await expect(page.getByText('Đã hủy', { exact: true })).toBeVisible();

  // Mở lại phiếu đã giải quyết (Resolved -> InProgress). Lưu ý: UI chưa có ô nhập lý do mở lại.
  await page.goto(`/requester-dashboard/tickets/${reopenTicket.id}`);
  await expect(page.getByRole('heading', { name: 'Phiếu cần mở lại' })).toBeVisible();
  const reopenRes = page.waitForResponse((res) => res.url().includes(`/api/tickets/${reopenTicket.id}/reopen`));
  await page.getByRole('button', { name: /Mở lại vé/i }).click();
  await reopenRes;
  await expect(page.getByText('Đang xử lý', { exact: true })).toBeVisible();

  expect(lifecycleCalls).toEqual([
    `POST /api/tickets/${cancelTicket.id}/cancel?expectedRevision=7`,
    `POST /api/tickets/${reopenTicket.id}/reopen?expectedRevision=7`,
  ]);
});

// Nhóm 4 — Đội hỗ trợ & Định tuyến
test('team-edit-ui: Admin sửa tên đội hỗ trợ và xem cảnh báo khi tắt hoạt động', async ({ page, api }) => {
  api.roles = ['Admin'];
  const netTeam = baseNetTeam();
  api.supportTeams = [netTeam];
  const updatePayloads: unknown[] = [];

  await page.route(`**/api/support-teams/${netTeam.id}`, async (route) => {
    if (route.request().method() !== 'PUT') return route.fallback();
    const body = route.request().postDataJSON() as { name: string; isActive: boolean };
    updatePayloads.push(body);
    Object.assign(netTeam, body);
    return route.fulfill({ json: netTeam });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/support-teams');
  await expect(page.getByText('Đội Mạng', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Sửa đội Đội Mạng' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Mã đội (không đổi được)')).toBeDisabled();

  // Tắt switch Đang hoạt động -> hiện cảnh báo, sau đó bật lại để chỉ đổi tên
  const activeSwitch = dialog.getByRole('switch', { name: 'Đang hoạt động' });
  await activeSwitch.click();
  await expect(dialog.getByText(/Đội sẽ không còn trong danh sách đội/)).toBeVisible();
  await activeSwitch.click();

  await dialog.getByLabel('Tên đội').fill('Đội Mạng & Hạ tầng');
  const putRes = page.waitForResponse((res) => res.url().includes(`/api/support-teams/${netTeam.id}`) && res.request().method() === 'PUT');
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await putRes;

  await expect(page.getByText('Đội Mạng & Hạ tầng', { exact: true })).toBeVisible();
  expect(updatePayloads).toEqual([{ name: 'Đội Mạng & Hạ tầng', isActive: true }]);
});

test('team-member-add-remove-ui: Admin thêm thành viên đặt làm Trưởng nhóm rồi xóa khỏi đội', async ({ page, api }) => {
  api.roles = ['Admin'];
  const netTeam = baseNetTeam();
  api.supportTeams = [netTeam];
  const memberWrites: { method: string; path: string; body: unknown }[] = [];

  await page.route(`**/api/support-teams/${netTeam.id}/members`, async (route) => {
    const body = route.request().postDataJSON() as { userId: string; isLead: boolean };
    memberWrites.push({ method: 'POST', path: new URL(route.request().url()).pathname, body });
    const added = { userId: body.userId, displayName: namedAgent.fullName, isLead: body.isLead };
    netTeam.members.push(added);
    return route.fulfill({ status: 201, json: added });
  });

  await page.route(`**/api/support-teams/${netTeam.id}/members/*`, async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const removedId = pathname.split('/').pop() ?? '';
    memberWrites.push({ method: 'DELETE', path: pathname, body: null });
    netTeam.members = netTeam.members.filter((m) => m.userId !== removedId);
    return route.fulfill({ status: 204 });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/support-teams');
  await expect(page.getByText('Đội Mạng', { exact: true })).toBeVisible();

  await page.locator('.ant-select', { has: page.getByRole('combobox', { name: 'Thêm thành viên vào Đội Mạng' }) }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: namedAgent.fullName }).click();
  await page.getByRole('checkbox', { name: 'Đặt làm Trưởng nhóm' }).check();

  const addRes = page.waitForResponse((res) => res.url().includes(`/api/support-teams/${netTeam.id}/members`) && res.request().method() === 'POST');
  await page.getByRole('button', { name: /Thêm$/ }).click();
  await addRes;

  const addedRow = page.getByRole('row', { name: new RegExp(namedAgent.fullName) });
  await expect(addedRow).toBeVisible();
  await expect(addedRow.getByText('Trưởng nhóm', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Xóa ${namedAgent.fullName} khỏi Đội Mạng` }).click();
  const removeRes = page.waitForResponse((res) => res.url().includes(`/api/support-teams/${netTeam.id}/members/${namedAgent.userId}`) && res.request().method() === 'DELETE');
  await page.getByRole('tooltip').getByRole('button', { name: 'Xóa', exact: true }).click();
  await removeRes;

  await expect(page.getByRole('row', { name: new RegExp(namedAgent.fullName) })).toHaveCount(0);
  expect(memberWrites).toEqual([
    { method: 'POST', path: `/api/support-teams/${netTeam.id}/members`, body: { userId: namedAgent.userId, isLead: true } },
    { method: 'DELETE', path: `/api/support-teams/${netTeam.id}/members/${namedAgent.userId}`, body: null },
  ]);
});

// Nhóm 5 — Kho tri thức
test('knowledge-republish-archive-ui (archive): lưu trữ bài viết đã xuất bản từ KnowledgeAdminPage', async ({ page, api }) => {
  api.roles = ['Agent'];
  const publishedArticle = {
    ...ownDraft,
    id: '40000000-0000-0000-0000-000000000055',
    title: 'Hướng dẫn đặt lại MFA',
    status: 1,
    authorId: user.userId,
    revision: 3,
    version: 1,
    publishedAt: '2026-11-10T08:00:00Z',
  };
  api.articles = [publishedArticle];

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/knowledge/manage?status=published');

  const row = page.getByRole('row', { name: /Hướng dẫn đặt lại MFA/ });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /Lưu trữ/ }).click();

  const archiveRes = page.waitForResponse((res) => res.url().includes(`/api/knowledge/articles/${publishedArticle.id}/archive`));
  await page.getByRole('button', { name: 'Xác nhận lưu trữ' }).click();
  await archiveRes;

  await expect(page.getByRole('row', { name: /Hướng dẫn đặt lại MFA/ })).toHaveCount(0);
  expect(api.articleWrites).toEqual([
    { key: `POST /api/knowledge/articles/${publishedArticle.id}/archive`, body: { expectedRevision: 3 } },
  ]);
});

test('knowledge-republish-archive-ui (republish V2): xuất bản phiên bản mới xử lý 409 và xem tab Lịch sử phiên bản', async ({ page, api }) => {
  api.roles = ['Agent'];
  const publishedArticle = {
    ...ownDraft,
    id: '40000000-0000-0000-0000-000000000066',
    title: 'Hướng dẫn cấu hình VPN',
    content: 'Nội dung phiên bản 1',
    tags: ['vpn'],
    status: 1,
    authorId: user.userId,
    revision: 3,
    version: 1,
    publishedAt: '2026-11-10T08:00:00Z',
  };
  api.articles = [publishedArticle];
  const versions = [
    {
      id: '41000000-0000-0000-0000-000000000001',
      articleId: publishedArticle.id,
      versionNumber: 1,
      title: 'Hướng dẫn cấu hình VPN',
      content: 'Nội dung phiên bản 1',
      publishedById: user.userId,
      publishedAt: '2026-11-10T08:00:00Z',
    },
  ];
  let failStaleOnce = true;

  await page.route(`**/api/knowledge/articles/${publishedArticle.id}/republish`, async (route) => {
    const body = route.request().postDataJSON() as { title: string; content: string; tags: string[]; expectedRevision: number };
    api.articleWrites.push({ key: `POST /api/knowledge/articles/${publishedArticle.id}/republish`, body });
    if (failStaleOnce) {
      failStaleOnce = false;
      return route.fulfill({ status: 409, json: { error: 'stale' } });
    }
    const now = '2026-12-01T09:00:00Z';
    Object.assign(publishedArticle, {
      title: body.title,
      content: body.content,
      tags: body.tags,
      version: 2,
      revision: publishedArticle.revision + 1,
      updatedAt: now,
      publishedAt: now,
    });
    versions.push({
      id: '41000000-0000-0000-0000-000000000002',
      articleId: publishedArticle.id,
      versionNumber: 2,
      title: body.title,
      content: body.content,
      publishedById: user.userId,
      publishedAt: now,
    });
    return route.fulfill({ status: 200, json: publishedArticle });
  });

  await page.route(`**/api/knowledge/articles/${publishedArticle.id}/versions`, async (route) => (
    route.fulfill({ status: 200, json: versions })
  ));

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto(`/knowledge/manage/${publishedArticle.id}`);
  await expect(page.getByRole('heading', { name: 'Hướng dẫn cấu hình VPN' })).toBeVisible();
  await expect(page.getByText('v1', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Xuất bản phiên bản mới' }).click();
  const dialog = page.getByRole('dialog', { name: 'Xuất bản phiên bản mới (v2)' });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Tiêu đề').fill('Hướng dẫn cấu hình VPN V2');
  await dialog.getByLabel('Nội dung (Markdown)').fill('Nội dung phiên bản 2 đã cập nhật');

  // Lần đầu gặp 409 stale revision -> hiển thị cảnh báo kèm nút Tải lại
  const conflictRes = page.waitForResponse((res) => res.url().includes('/republish') && res.status() === 409);
  await dialog.getByRole('button', { name: 'Xuất bản phiên bản mới' }).click();
  await conflictRes;
  await expect(dialog.getByRole('alert')).toContainText('xung đột phiên bản');
  await expect(dialog.getByRole('button', { name: 'Tải lại' })).toBeVisible();

  // Xuất bản lại thành công -> cập nhật lên v2
  const okRes = page.waitForResponse((res) => res.url().includes('/republish') && res.status() === 200);
  await dialog.getByRole('button', { name: 'Xuất bản phiên bản mới' }).click();
  await okRes;

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Hướng dẫn cấu hình VPN V2' })).toBeVisible();
  await expect(page.getByText('v2', { exact: true })).toBeVisible();

  // Chuyển sang tab Lịch sử phiên bản -> thấy V2 (Mới nhất) và V1
  const versionsRes = page.waitForResponse((res) => res.url().includes('/versions') && res.status() === 200);
  await page.getByRole('tab', { name: /Lịch sử phiên bản/ }).click();
  await versionsRes;

  await expect(page.getByText('V2', { exact: true })).toBeVisible();
  await expect(page.getByText('Mới nhất', { exact: true })).toBeVisible();
  await expect(page.getByText('V1', { exact: true })).toBeVisible();
  expect(api.articleWrites).toHaveLength(2);
});

// Nhóm 6 — AI Triage
test('ai-draft-triage-error-states: classify-draft trả 200, 503 và guard khi thiếu Impact/Urgency', async ({ page, api }) => {
  // 1) classify-draft trả 200 -> hiển thị gợi ý danh mục và cho phép áp dụng
  await page.route('**/api/ai/classify-draft', async (route) => (
    route.fulfill({
      status: 200,
      json: {
        outcome: 0,
        suggestedCategory: 2, // VPN
        categoryConfidence: 2, // High
        requiresManualTriage: false,
        failureReason: null,
      },
    })
  ));

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/tickets/new');

  const classify200 = page.waitForResponse((res) => res.url().includes('/api/ai/classify-draft') && res.status() === 200);
  await page.getByLabel('Tiêu đề yêu cầu').fill('Không kết nối được VPN công ty');
  await page.getByLabel('Mô tả chi tiết').fill('Ứng dụng VPN báo lỗi timeout khi xác thực từ xa.');
  await classify200;

  await expect(page.getByText('Danh mục gợi ý:')).toBeVisible();
  await expect(page.getByText('VPN', { exact: true })).toBeVisible();
  await expect(page.getByText('Độ tin cậy: Cao', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Áp dụng danh mục này' }).click();
  await expect(page.getByText('Đã chọn danh mục này')).toBeVisible();

  // 2) classify-draft trả 503 -> thông báo AI chưa bật, nút gửi vẫn hoạt động
  await page.route('**/api/ai/classify-draft', async (route) => route.fulfill({ status: 503 }));
  await page.goto('/tickets/new');

  const classify503 = page.waitForResponse((res) => res.url().includes('/api/ai/classify-draft') && res.status() === 503);
  await page.getByLabel('Tiêu đề yêu cầu').fill('Lỗi phần mềm kế toán');
  await page.getByLabel('Mô tả chi tiết').fill('Không mở được báo cáo tháng trên máy trạm.');
  await classify503;

  await expect(page.getByText('Gợi ý AI chưa được bật. Bạn vẫn có thể gửi yêu cầu bình thường.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gửi yêu cầu', exact: true })).toBeEnabled();

  // 3) Agent workspace: AI gợi ý thiếu Impact và Urgency -> chặn nút Chấp nhận, vẫn cho Override/Reject
  api.roles = ['Agent'];
  await page.route(`**/api/tickets/${ticketA.id}/triage`, async (route) => (
    route.fulfill({
      status: 200,
      json: {
        outcome: 0,
        suggestedCategory: 2,
        suggestedImpact: null,
        suggestedUrgency: null,
        categoryScore: 0.88,
        impactScore: null,
        urgencyScore: null,
        categoryConfidence: 2,
        impactConfidence: null,
        urgencyConfidence: null,
        requiresManualTriage: false,
        failureReason: null,
        validationErrors: [],
        analysisId: '00000000-0000-0000-0000-0000000000c9',
        analyzedTicketRevision: ticketA.revision,
        isStale: false,
        decisionStatus: 'Pending',
      },
    })
  ));

  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);
  await expect(page.getByText('AI chưa có gợi ý Mức ảnh hưởng và Mức khẩn cấp nên không thể chấp nhận trực tiếp. Hãy chọn giá trị khác hoặc từ chối.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Chọn giá trị khác' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Từ chối', exact: true })).toBeEnabled();
});

// Nhóm 8 — Báo cáo
test('reports-dashboard-ui: hiển thị 3 khối báo cáo SLA/Phân bổ/AI, lọc đội/ngày và xuất CSV', async ({ page, api }) => {
  api.roles = ['Admin'];
  api.supportTeams = [baseNetTeam()];
  const reportRequests: string[] = [];

  await page.route('**/api/reports/sla-performance**', async (route) => {
    const url = new URL(route.request().url());
    reportRequests.push(`${url.pathname}${url.search}`);
    return route.fulfill({
      json: {
        totalTickets: 42,
        resolvedTickets: 30,
        firstResponseBreachedCount: 2,
        firstResponseComplianceRate: 0.952,
        resolutionBreachedCount: 1,
        resolutionComplianceRate: 0.967,
        averageMttaMinutes: 12.5,
        averageMttrMinutes: 94.2,
      },
    });
  });

  await page.route('**/api/reports/ticket-distribution**', async (route) => {
    const url = new URL(route.request().url());
    reportRequests.push(`${url.pathname}${url.search}`);
    return route.fulfill({
      json: {
        byStatus: { Submitted: 5, InProgress: 7, Resolved: 30 },
        byPriority: { P1: 4, P2: 18, P3: 20 },
        byCategory: { VPN: 15, NET: 27 },
        byAssignee: [{ agentId: '00000000-0000-0000-0000-0000000000a9', agentName: 'Lê Minh Tuấn', activeTicketCount: 6, resolvedTicketCount: 18 }],
      },
    });
  });

  await page.route('**/api/reports/ai-performance**', async (route) => {
    const url = new URL(route.request().url());
    reportRequests.push(`${url.pathname}${url.search}`);
    return route.fulfill({
      json: {
        totalAnalyses: 50,
        succeededAnalyses: 48,
        failedAnalyses: 2,
        acceptedCount: 36,
        overriddenCount: 8,
        rejectedCount: 4,
        pendingCount: 0,
        acceptanceRate: 0.75,
        byConfidenceBand: [
          { band: 'High', total: 30, accepted: 26, overridden: 3, rejected: 1, pending: 0 },
          { band: 'Medium', total: 12, accepted: 8, overridden: 3, rejected: 1, pending: 0 },
          { band: 'Low', total: 6, accepted: 2, overridden: 2, rejected: 2, pending: 0 },
        ],
      },
    });
  });

  await page.route('**/api/reports/export**', async (route) => {
    const url = new URL(route.request().url());
    reportRequests.push(`${url.pathname}${url.search}`);
    return route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="supportflow-sla-test.csv"',
      },
      body: 'Metric,Value\nTotalTickets,42\n',
    });
  });

  await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/reports');

  await expect(page.getByRole('heading', { name: 'Báo cáo & Thống kê' })).toBeVisible();
  await expect(page.getByText('Hiệu suất SLA', { exact: true })).toBeVisible();
  await expect(page.getByText('Phân bổ phiếu', { exact: true })).toBeVisible();
  await expect(page.getByText('Hiệu quả AI (HITL)', { exact: true })).toBeVisible();

  // Kiểm tra dữ liệu 3 khối
  await expect(page.getByText('95.2%')).toBeVisible();
  await expect(page.getByText('Lê Minh Tuấn')).toBeVisible();
  await expect(page.getByText('Cao (High)')).toBeVisible();
  await expect(page.getByText('75.0%')).toBeVisible();

  // Lọc theo đội hỗ trợ
  const teamSlaRes = page.waitForResponse((res) =>
    res.url().includes('/api/reports/sla-performance') && res.url().includes('teamId=00000000-0000-0000-0000-0000000000a2'),
  );
  await page.locator('.ant-select', { hasText: 'Tất cả đội hỗ trợ' }).click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: 'Đội Mạng' }).click();
  await teamSlaRes;

  // Lọc theo khoảng ngày
  const startDateInput = page.getByPlaceholder('Từ ngày');
  const endDateInput = page.getByPlaceholder('Đến ngày');
  const dateRangeRes = page.waitForResponse((res) =>
    res.url().includes('/api/reports/sla-performance') && res.url().includes('from=') && res.url().includes('to='),
  );
  await startDateInput.fill('01/12/2026');
  await startDateInput.press('Enter');
  await endDateInput.fill('15/12/2026');
  await endDateInput.press('Enter');
  await dateRangeRes;

  // Xuất CSV
  await page.getByRole('button', { name: /Xuất CSV/ }).hover();
  const downloadPromise = page.waitForEvent('download');
  const exportRes = page.waitForResponse((res) =>
    res.url().includes('/api/reports/export') && res.url().includes('type=sla'),
  );
  await page.getByRole('menuitem', { name: 'Báo cáo SLA (.csv)' }).click();
  await exportRes;
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('supportflow-sla-test.csv');

  expect(reportRequests.some((r) => r.startsWith('/api/reports/sla-performance') && r.includes('teamId=00000000-0000-0000-0000-0000000000a2'))).toBe(true);
  expect(reportRequests.some((r) => r.startsWith('/api/reports/export') && r.includes('type=sla'))).toBe(true);
});
