import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { userApi } from './userApi';

it('reads the agent directory by id and name, without requiring an email', async () => {
  const seen: string[] = [];
  server.use(http.get('http://localhost/api/users', ({ request }) => {
    seen.push(new URL(request.url).search);
    return HttpResponse.json([{ userId: 'agent-1', fullName: 'Trần Thị Bình' }, { userId: 'agent-2', fullName: null }, { userId: 'agent-3', fullName: '  ' }]);
  }));
  expect(await userApi.getUsers('Agent')).toEqual([
    { userId: 'agent-1', fullName: 'Trần Thị Bình' },
    { userId: 'agent-2', fullName: null },
    { userId: 'agent-3', fullName: null },
  ]);
  expect(seen).toEqual(['?role=Agent']);

  server.use(http.get('http://localhost/api/users', () => HttpResponse.json([{ fullName: 'Không có id' }])));
  await expect(userApi.getUsers('Agent')).rejects.toMatchObject({ kind: 'invalid-response' });
});
it('reads the Admin directory with role=Admin', async () => {
  const seen: string[] = [];
  server.use(http.get('http://localhost/api/users', ({ request }) => {
    seen.push(new URL(request.url).search);
    return HttpResponse.json([{ userId: 'admin-1', fullName: 'Lê Văn Quản Trị' }]);
  }));
  expect(await userApi.getUsers('Admin')).toEqual([{ userId: 'admin-1', fullName: 'Lê Văn Quản Trị' }]);
  expect(seen).toEqual(['?role=Admin']);
});
it('fetches departments and validates items', async () => {
  server.use(
    http.get('http://localhost/api/departments', () => HttpResponse.json([
      { id: 'dept-1', code: 'IT', name: 'Công nghệ thông tin', description: 'Phòng IT' },
      { id: 'dept-2', code: 'HR', name: 'Nhân sự', description: null },
    ])),
  );

  const depts = await userApi.getDepartments();
  expect(depts).toEqual([
    { id: 'dept-1', code: 'IT', name: 'Công nghệ thông tin', description: 'Phòng IT' },
    { id: 'dept-2', code: 'HR', name: 'Nhân sự', description: null },
  ]);
});

it('assigns user roles', async () => {
  server.use(
    http.put('http://localhost/api/users/user-1/roles', () => HttpResponse.json({ message: 'Cập nhật vai trò thành công.' })),
  );
  expect(await userApi.assignRoles('user-1', { expectedVersion: 'v1', roles: ['Agent', 'Admin'] })).toEqual({ message: 'Cập nhật vai trò thành công.' });
});

it('fetches admin users with optional email/status fields and query param', async () => {
  const seen: string[] = [];
  server.use(
    http.get('http://localhost/api/admin/users', ({ request }) => {
      seen.push(new URL(request.url).search);
      return HttpResponse.json({
        items: [{
          userId: 'u-1',
          email: 'an@test.com',
          fullName: 'Nguyễn An',
          roles: ['Agent'],
          isActive: true,
          isLockedOut: false,
          version: 'v1',
        }],
        page: 1,
        pageSize: 20,
        totalCount: 1,
      });
    }),
  );

  const result = await userApi.getAdminUsers(1, 'Agent', new AbortController().signal, '  an@test  ');
  expect(seen).toEqual(['?page=1&pageSize=20&role=Agent&query=an%40test']);
  expect(result.items[0]).toMatchObject({ email: 'an@test.com', isActive: true, isLockedOut: false });
});

it('accepts optional profile and security fields on AdminUserRow and rejects wrong types', async () => {
  server.use(
    http.get('http://localhost/api/admin/users', () => HttpResponse.json({
      items: [{
        userId: 'u-2',
        email: 'binh@test.com',
        fullName: 'Trần Bình',
        roles: ['Requester'],
        isActive: true,
        isLockedOut: false,
        departmentId: '00000000-0000-0000-0000-000000000010',
        departmentName: 'CNTT',
        avatarUrl: 'https://cdn.example.invalid/a.png',
        emailConfirmed: true,
        mfaEnabled: true,
        mustChangePassword: false,
        version: 'v2',
      }],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    })),
  );

  const result = await userApi.getAdminUsers(1, undefined, new AbortController().signal);
  expect(result.items[0]).toMatchObject({
    departmentId: '00000000-0000-0000-0000-000000000010',
    departmentName: 'CNTT',
    avatarUrl: 'https://cdn.example.invalid/a.png',
    emailConfirmed: true,
    mfaEnabled: true,
    mustChangePassword: false,
  });

  server.use(
    http.get('http://localhost/api/admin/users', () => HttpResponse.json({
      items: [{ userId: 'u-3', fullName: null, roles: ['Requester'], mfaEnabled: 'true', version: 'v1' }],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    })),
  );
  await expect(userApi.getAdminUsers(1, undefined, new AbortController().signal))
    .rejects.toMatchObject({ kind: 'invalid-response' });
});

it('updates user status and unlocks user', async () => {
  const bodies: unknown[] = [];
  server.use(
    http.put('http://localhost/api/users/user-1/status', async ({ request }) => {
      bodies.push(await request.json());
      return HttpResponse.json({ message: 'Vô hiệu hóa tài khoản thành công.' });
    }),
    http.post('http://localhost/api/users/user-1/unlock', () =>
      HttpResponse.json({ message: 'Mở khóa tài khoản thành công.' }),
    ),
  );

  expect(await userApi.updateUserStatus('user-1', { isActive: false, reason: 'Nghỉ việc' }))
    .toEqual({ message: 'Vô hiệu hóa tài khoản thành công.' });
  expect(bodies).toEqual([{ isActive: false, reason: 'Nghỉ việc' }]);
  expect(await userApi.unlockUser('user-1')).toEqual({ message: 'Mở khóa tài khoản thành công.' });
});

it('creates and updates departments', async () => {
  server.use(
    http.post('http://localhost/api/departments', async ({ request }) => {
      const body = await request.json() as { code: string; name: string; description?: string | null };
      return HttpResponse.json({ id: 'dept-new', ...body, description: body.description ?? null }, { status: 201 });
    }),
    http.put('http://localhost/api/departments/dept-new', async ({ request }) => {
      const body = await request.json() as { name: string; description?: string | null };
      return HttpResponse.json({ id: 'dept-new', code: 'OPS', name: body.name, description: body.description ?? null });
    }),
  );

  expect(await userApi.createDepartment({ code: 'OPS', name: 'Vận hành', description: 'Đội ops' }))
    .toEqual({ id: 'dept-new', code: 'OPS', name: 'Vận hành', description: 'Đội ops' });
  expect(await userApi.updateDepartment('dept-new', { name: 'Vận hành IT', description: null }))
    .toEqual({ id: 'dept-new', code: 'OPS', name: 'Vận hành IT', description: null });
});

it('filters admin users by departmentId', async () => {
  const seen: string[] = [];
  server.use(
    http.get('http://localhost/api/admin/users', ({ request }) => {
      seen.push(new URL(request.url).search);
      return HttpResponse.json({ items: [], page: 1, pageSize: 20, totalCount: 0 });
    }),
  );

  await userApi.getAdminUsers(1, undefined, new AbortController().signal, undefined, 'dept-it-1');
  expect(seen).toEqual(['?page=1&pageSize=20&departmentId=dept-it-1']);
});

it('creates admin user and validates malformed response', async () => {
  const bodies: unknown[] = [];
  server.use(
    http.post('http://localhost/api/admin/users', async ({ request }) => {
      bodies.push(await request.json());
      return HttpResponse.json({
        userId: 'new-user-1',
        email: 'new@test.com',
        fullName: 'Nguyễn Mới',
        roles: ['Agent'],
        departmentId: 'dept-1',
        inviteQueued: true,
      }, { status: 201 });
    }),
  );

  const created = await userApi.createAdminUser({
    email: 'new@test.com',
    fullName: 'Nguyễn Mới',
    phoneNumber: '0901234567',
    departmentId: 'dept-1',
    roles: ['Agent'],
    sendInvite: true,
    initialPassword: null,
  });
  expect(created).toEqual({
    userId: 'new-user-1',
    email: 'new@test.com',
    fullName: 'Nguyễn Mới',
    roles: ['Agent'],
    departmentId: 'dept-1',
    inviteQueued: true,
  });
  expect(bodies).toHaveLength(1);

  server.use(
    http.post('http://localhost/api/admin/users', () =>
      HttpResponse.json({ userId: '', roles: [], inviteQueued: 'yes' }, { status: 201 }),
    ),
  );
  await expect(userApi.createAdminUser({ email: 'a@b.com', roles: ['Requester'], sendInvite: true }))
    .rejects.toMatchObject({ kind: 'invalid-response' });
});

it('updates user department with PUT /users/{id}/department', async () => {
  const bodies: unknown[] = [];
  server.use(
    http.put('http://localhost/api/users/user-1/department', async ({ request }) => {
      bodies.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await userApi.updateUserDepartment('user-1', { departmentId: 'dept-1' });
  await userApi.updateUserDepartment('user-1', { departmentId: null });
  expect(bodies).toEqual([{ departmentId: 'dept-1' }, { departmentId: null }]);
});
