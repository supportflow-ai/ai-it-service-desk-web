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
