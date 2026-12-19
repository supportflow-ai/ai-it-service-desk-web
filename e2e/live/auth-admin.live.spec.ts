import {
  apiLogin,
  apiLoginRaw,
  apiUrl,
  authHeaders,
  e2eLabel,
  expect,
  registerTempUser,
  RUN_ID,
  test,
  uniqueCode,
  type LiveSession,
  type LiveUser,
} from './fixtures.live';

interface AdminUserRow {
  userId: string;
  fullName: string | null;
  email?: string | null;
  isActive?: boolean;
  isLockedOut?: boolean;
  roles: string[];
  version: string;
}

interface AdminUserPage {
  items: AdminUserRow[];
  page: number;
  pageSize: number;
  totalCount: number;
}

interface DepartmentDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

async function getAdminUserRow(
  request: Parameters<typeof apiLogin>[0],
  adminToken: string,
  userId: string,
): Promise<AdminUserRow> {
  const res = await request.get(apiUrl('/api/admin/users?page=1&pageSize=100'), {
    headers: authHeaders(adminToken),
  });
  expect(res.status()).toBe(200);
  const page = (await res.json()) as AdminUserPage;
  const row = page.items.find((u) => u.userId === userId);
  expect(row, `Không tìm thấy user ${userId} trong /api/admin/users`).toBeTruthy();
  return row!;
}

test.describe('GĐ 2 — Live Full-Stack: Identity & Admin', () => {
  test('01. live-auth-register-login-me: đăng ký user mới chỉ được gán Requester', async ({ request }) => {
    const { session, email, password } = await registerTempUser(request, 'reg', {
      roleHint: 'Admin', // Server phải bỏ qua role client gửi lên
    });
    expect(session.user.email).toBe(email);
    expect(session.user.roles).toEqual(['Requester']);

    const loginRes = await apiLoginRaw(request, { email, password });
    expect(loginRes.status()).toBe(200);
    const loginBody = (await loginRes.json()) as LiveSession;

    const meRes = await request.get(apiUrl('/api/auth/me'), {
      headers: authHeaders(loginBody.token),
    });
    expect(meRes.status()).toBe(200);
    const me = (await meRes.json()) as LiveUser;
    expect(me.email).toBe(email);
    expect(me.roles).toEqual(['Requester']);
  });

  test('02. live-auth-profile-update: PUT /api/auth/me lưu bền vững họ tên & số điện thoại', async ({ request }) => {
    const { session } = await registerTempUser(request, 'prof');
    const newName = e2eLabel('Người Dùng Đã Cập Nhật');
    const newPhone = '0901234567';

    const updateRes = await request.put(apiUrl('/api/auth/me'), {
      headers: authHeaders(session.token),
      data: { fullName: newName, phoneNumber: newPhone },
    });
    expect(updateRes.status()).toBe(200);

    const meRes = await request.get(apiUrl('/api/auth/me'), {
      headers: authHeaders(session.token),
    });
    expect(meRes.status()).toBe(200);
    const me = (await meRes.json()) as LiveUser & { phoneNumber?: string | null };
    expect(me.fullName).toBe(newName);
    expect(me.phoneNumber).toBe(newPhone);
  });

  test('03. live-auth-change-password: đổi mật khẩu thật, mật khẩu cũ 401 và mật khẩu mới 200', async ({ request }) => {
    const { session, email, password } = await registerTempUser(request, 'pwd');
    const newPassword = 'NewTempPass@5678!';

    const badChange = await request.post(apiUrl('/api/auth/change-password'), {
      headers: authHeaders(session.token),
      data: { currentPassword: 'WrongCurrent@123', newPassword },
    });
    expect(badChange.status()).toBe(400);

    const changeRes = await request.post(apiUrl('/api/auth/change-password'), {
      headers: authHeaders(session.token),
      data: { currentPassword: password, newPassword },
    });
    expect(changeRes.status()).toBe(200);

    const oldLogin = await apiLoginRaw(request, { email, password });
    expect(oldLogin.status()).toBe(401);

    const newLogin = await apiLoginRaw(request, { email, password: newPassword });
    expect(newLogin.status()).toBe(200);
  });

  test('04. live-auth-refresh-revoke: xoay vòng refresh token, token cũ bị 401 và revoke vô hiệu hóa phiên', async ({ request }) => {
    const { email, password } = await registerTempUser(request, 'rfr');
    const loginRes = await apiLoginRaw(request, { email, password });
    expect(loginRes.status()).toBe(200);
    const initial = (await loginRes.json()) as LiveSession;
    expect(initial.refreshToken, 'Backend phải trả refreshToken khi đăng nhập API').toBeTruthy();

    // Xoay vòng refresh token
    const refreshRes = await request.post(apiUrl('/api/auth/refresh'), {
      data: { refreshToken: initial.refreshToken },
    });
    expect(refreshRes.status()).toBe(200);
    const rotated = (await refreshRes.json()) as LiveSession;
    expect(rotated.refreshToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);

    // Token cũ đã dùng -> phải bị từ chối 401
    const replayOld = await request.post(apiUrl('/api/auth/refresh'), {
      data: { refreshToken: initial.refreshToken },
    });
    expect(replayOld.status()).toBe(401);

    // Thu hồi token hiện tại (logout)
    const revokeRes = await request.post(apiUrl('/api/auth/revoke'), {
      data: { refreshToken: rotated.refreshToken },
    });
    expect(revokeRes.status()).toBe(204);

    // Sau revoke -> không refresh được nữa
    const afterRevoke = await request.post(apiUrl('/api/auth/refresh'), {
      data: { refreshToken: rotated.refreshToken },
    });
    expect(afterRevoke.status()).toBe(401);
  });

  test('05. live-auth-rate-limit: sai mật khẩu liên tiếp trên email giả kích hoạt 429 kèm Retry-After', async ({ request }) => {
    const syntheticEmail = `ratelimit-${RUN_ID}@example.invalid`;
    let got429 = false;
    let retryAfter: string | undefined;

    for (let i = 0; i < 15; i += 1) {
      const res = await apiLoginRaw(request, {
        email: syntheticEmail,
        password: 'WrongPassword!123',
      });
      if (res.status() === 429) {
        got429 = true;
        retryAfter = res.headers()['retry-after'];
        break;
      }
      expect(res.status()).toBe(401);
    }

    expect(got429, 'Phải kích hoạt HTTP 429 sau khi vượt EmailPermitLimit = 10').toBe(true);
    expect(Number(retryAfter)).toBeGreaterThan(0);
  });

  test('06. live-auth-rbac-negative-matrix: kiểm ma trận 401/403 cho Guest, Requester và Agent', async ({ request }) => {
    const fakeId = '00000000-0000-0000-0000-000000000099';
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    // Khách chưa đăng nhập -> 401
    expect((await request.get(apiUrl('/api/admin/users'))).status()).toBe(401);
    expect((await request.get(apiUrl('/api/departments'))).status()).toBe(401);
    expect((await request.get(apiUrl('/api/support-teams'))).status()).toBe(401);
    expect((await request.get(apiUrl('/api/knowledge/articles'))).status()).toBe(401);

    // Requester gọi API Agent / Admin -> 403
    expect((await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(requester.token),
      data: { title: 'Blocked', content: 'Blocked', tags: [] },
    })).status()).toBe(403);
    expect((await request.post(apiUrl('/api/support-teams'), {
      headers: authHeaders(requester.token),
      data: { code: 'BLK', name: 'Blocked' },
    })).status()).toBe(403);
    expect((await request.post(apiUrl('/api/departments'), {
      headers: authHeaders(requester.token),
      data: { code: 'BLK', name: 'Blocked' },
    })).status()).toBe(403);
    expect((await request.get(apiUrl('/api/admin/users'), {
      headers: authHeaders(requester.token),
    })).status()).toBe(403);
    expect((await request.post(apiUrl(`/api/users/${fakeId}/unlock`), {
      headers: authHeaders(requester.token),
    })).status()).toBe(403);

    // Agent gọi API Admin -> 403
    expect((await request.get(apiUrl('/api/admin/users'), {
      headers: authHeaders(agent.token),
    })).status()).toBe(403);
    expect((await request.post(apiUrl('/api/departments'), {
      headers: authHeaders(agent.token),
      data: { code: 'BLK2', name: 'Blocked' },
    })).status()).toBe(403);
    expect((await request.post(apiUrl('/api/support-teams'), {
      headers: authHeaders(agent.token),
      data: { code: 'BLK2', name: 'Blocked' },
    })).status()).toBe(403);
    expect((await request.put(apiUrl(`/api/users/${fakeId}/status`), {
      headers: authHeaders(agent.token),
      data: { isActive: false },
    })).status()).toBe(403);
  });

  test('07. live-admin-users-list: GET /api/admin/users và /api/users lọc đúng vai trò', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');

    const adminUsersRes = await request.get(apiUrl('/api/admin/users?page=1&pageSize=20&role=Agent'), {
      headers: authHeaders(admin.token),
    });
    expect(adminUsersRes.status()).toBe(200);
    const adminPage = (await adminUsersRes.json()) as AdminUserPage;
    expect(adminPage.totalCount).toBeGreaterThan(0);
    expect(adminPage.items.every((u) => u.roles.includes('Agent'))).toBe(true);
    for (const row of adminPage.items) {
      expect(typeof row.email).toBe('string');
      expect(row.email).toBeTruthy();
      expect(typeof row.isActive).toBe('boolean');
      expect(typeof row.isLockedOut).toBe('boolean');
    }

    const queryRes = await request.get(apiUrl('/api/admin/users?page=1&pageSize=20&query=agent'), {
      headers: authHeaders(admin.token),
    });
    expect(queryRes.status()).toBe(200);
    const queryPage = (await queryRes.json()) as AdminUserPage;
    expect(queryPage.totalCount).toBeGreaterThan(0);
    expect(queryPage.items.every((u) =>
      `${u.email ?? ''} ${u.fullName ?? ''}`.toLowerCase().includes('agent'),
    )).toBe(true);

    const dirRes = await request.get(apiUrl('/api/users?role=Agent'), {
      headers: authHeaders(admin.token),
    });
    expect(dirRes.status()).toBe(200);
    const dir = (await dirRes.json()) as Array<{ userId: string; fullName: string | null }>;
    expect(dir.length).toBeGreaterThan(0);
  });

  test('08. live-admin-assign-roles: gán vai trò Agent với optimistic concurrency và từ chối version cũ 409', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const { session, email, password } = await registerTempUser(request, 'role');
    const userId = session.user.userId;

    const beforeRow = await getAdminUserRow(request, admin.token, userId);
    expect(beforeRow.roles).toEqual(['Requester']);

    // Cấp thêm vai trò Agent
    const assignRes = await request.put(apiUrl(`/api/users/${userId}/roles`), {
      headers: authHeaders(admin.token),
      data: { roles: ['Requester', 'Agent'], expectedVersion: beforeRow.version },
    });
    expect(assignRes.status()).toBe(200);

    // Dùng lại version cũ -> 409 Conflict
    const staleRes = await request.put(apiUrl(`/api/users/${userId}/roles`), {
      headers: authHeaders(admin.token),
      data: { roles: ['Requester'], expectedVersion: beforeRow.version },
    });
    expect(staleRes.status()).toBe(409);

    // User đăng nhập lại thấy quyền Agent và gọi được /api/tickets/queue
    const loginRes = await apiLoginRaw(request, { email, password });
    expect(loginRes.status()).toBe(200);
    const relogged = (await loginRes.json()) as LiveSession;
    expect(relogged.user.roles).toContain('Agent');

    const queueRes = await request.get(apiUrl('/api/tickets/queue?page=1&pageSize=5'), {
      headers: authHeaders(relogged.token),
    });
    expect(queueRes.status()).toBe(200);
  });

  test('09. live-admin-lock-unlock: vô hiệu hóa user chặn login, kích hoạt lại và unlock thành công', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const { session, email, password } = await registerTempUser(request, 'lock');
    const userId = session.user.userId;

    // Vô hiệu hóa tài khoản
    const deactivateRes = await request.put(apiUrl(`/api/users/${userId}/status`), {
      headers: authHeaders(admin.token),
      data: { isActive: false, reason: 'Kiểm thử khóa tài khoản E2E' },
    });
    expect(deactivateRes.status()).toBe(200);

    const blockedLogin = await apiLoginRaw(request, { email, password });
    expect(blockedLogin.status()).toBe(401);

    // Kích hoạt lại tài khoản
    const activateRes = await request.put(apiUrl(`/api/users/${userId}/status`), {
      headers: authHeaders(admin.token),
      data: { isActive: true, reason: 'Kiểm thử mở lại tài khoản E2E' },
    });
    expect(activateRes.status()).toBe(200);

    // Gọi unlock idempotent
    const unlockRes = await request.post(apiUrl(`/api/users/${userId}/unlock`), {
      headers: authHeaders(admin.token),
    });
    expect(unlockRes.status()).toBe(200);

    const relogin = await apiLoginRaw(request, { email, password });
    expect(relogin.status()).toBe(200);
  });

  test('10. live-admin-last-admin-guard: chặn Admin tự khóa chính mình và tự gỡ quyền Admin', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const adminId = admin.user.userId;

    // Tự vô hiệu hóa chính mình -> 400
    const selfDisable = await request.put(apiUrl(`/api/users/${adminId}/status`), {
      headers: authHeaders(admin.token),
      data: { isActive: false, reason: 'Self disable guard check' },
    });
    expect(selfDisable.status()).toBe(400);

    // Tự gỡ quyền Admin -> 400 hoặc 409
    const adminRow = await getAdminUserRow(request, admin.token, adminId);
    const selfDemote = await request.put(apiUrl(`/api/users/${adminId}/roles`), {
      headers: authHeaders(admin.token),
      data: { roles: ['Requester', 'Agent'], expectedVersion: adminRow.version },
    });
    expect([400, 409]).toContain(selfDemote.status());
  });

  test('11. live-admin-departments-crud: tạo, liệt kê, sửa phòng ban và chặn trùng mã 409', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const code = uniqueCode('DEP');
    const name = e2eLabel('Phòng Kỹ thuật E2E');
    const updatedName = e2eLabel('Phòng Kỹ thuật Đã Sửa');

    const createRes = await request.post(apiUrl('/api/departments'), {
      headers: authHeaders(admin.token),
      data: { code, name, description: 'Phòng ban kiểm thử tự động' },
    });
    expect(createRes.status()).toBe(201);
    const created = (await createRes.json()) as DepartmentDto;
    expect(created.code).toBe(code);
    expect(created.name).toBe(name);

    // Chặn trùng mã -> 409
    const dupRes = await request.post(apiUrl('/api/departments'), {
      headers: authHeaders(admin.token),
      data: { code, name: 'Trùng mã' },
    });
    expect(dupRes.status()).toBe(409);

    // GET danh sách thấy phòng ban mới
    const listRes = await request.get(apiUrl('/api/departments'), {
      headers: authHeaders(admin.token),
    });
    expect(listRes.status()).toBe(200);
    const list = (await listRes.json()) as DepartmentDto[];
    expect(list.some((d) => d.id === created.id)).toBe(true);

    // PUT cập nhật
    const putRes = await request.put(apiUrl(`/api/departments/${created.id}`), {
      headers: authHeaders(admin.token),
      data: { name: updatedName, description: 'Mô tả mới' },
    });
    expect(putRes.status()).toBe(200);
    const updated = (await putRes.json()) as DepartmentDto;
    expect(updated.name).toBe(updatedName);
    expect(updated.description).toBe('Mô tả mới');
  });
});
