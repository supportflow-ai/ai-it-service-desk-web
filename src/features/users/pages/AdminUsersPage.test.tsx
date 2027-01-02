import { proof } from '../../../../tests/proof';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { AdminUsersPage } from './AdminUsersPage';

const mockAgents = [
  { userId: '11111111-1111-1111-1111-111111111111', fullName: 'Agent One' },
];
const mockAdmins = [
  { userId: '22222222-2222-2222-2222-222222222222', fullName: 'Admin Two' },
];

beforeEach(() => {
  sessionStore.clear();
});

function renderAdminUsersPage() {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () =>
      HttpResponse.json({ ...user, roles: ['Admin'] }),
    ),
  );
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter>
      <AdminUsersPage />
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

const directory = {
  items: [
    { ...mockAgents[0], roles: ['Requester', 'Agent'], version: 'v1' },
    { ...mockAdmins[0], roles: ['Admin'], version: 'v2' },
  ],
  page: 1, pageSize: 20, totalCount: 2,
};
const endpoint = 'http://localhost/api/admin/users';

function rowFor(text: string) {
  const row = screen.getByText(text).closest<HTMLElement>('tr');
  if (!row) throw new Error(`Missing table row for ${text}`);
  return row;
}

async function waitForDialog(text: string) {
  const node = await screen.findByText(text);
  const dialog = node.closest<HTMLElement>('[role="dialog"]');
  if (!dialog) throw new Error(`Missing dialog containing ${text}`);
  return dialog;
}

it('blocks editing on failure and incomplete data, then retries', async () => {
  const actor = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
  let attempts = 0;
  server.use(http.get(endpoint, () => {
    if (++attempts === 1) return new HttpResponse(null, { status: 400 });
    if (attempts === 2) return HttpResponse.json({ ...directory, items: mockAgents });
    return HttpResponse.json(directory);
  }));
  renderAdminUsersPage();
  for (let i = 0; i < 2; i++) {
    await screen.findByText('Thử lại');
    const retry = screen.getByRole('button', { name: 'Thử lại' });
    expect(screen.queryByRole('button', { name: 'Phân quyền' })).toBeNull();
    await actor.click(retry);
    await waitFor(() => expect(attempts).toBe(i + 2));
  }
  expect(await screen.findByText('Agent One')).toBeInTheDocument();
});

it.each([false, true])('preserves roles and version when changing membership: %s', async (change) => {
  const actor = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
  const writes: unknown[] = [];
  server.use(http.get(endpoint, () => HttpResponse.json(directory)),
    http.put('http://localhost/api/users/:id/roles', async ({ request }) => {
      writes.push(await request.json());
      return HttpResponse.json({ message: 'Đã lưu' });
    }));
  renderAdminUsersPage();
  await screen.findByText('Agent One');
  expect(screen.getByText('Admin Two')).toBeInTheDocument();
  await actor.click(within(rowFor('Agent One')).getByRole('button', { name: 'Phân quyền' }));
  const dialog = await waitForDialog('Chọn các vai trò áp dụng:');
  const dialogQueries = within(dialog);
  expect(dialogQueries.getByRole('checkbox', { name: /Requester/ })).toBeChecked();
  if (change) await actor.click(dialogQueries.getByRole('checkbox', { name: /Admin/ }));
  await actor.click(dialogQueries.getByRole('button', { name: 'Lưu vai trò' }));
  await waitFor(() => expect(screen.queryByText('Chọn các vai trò áp dụng:')).not.toBeInTheDocument());
  expect(writes).toHaveLength(change ? 1 : 0);
  if (change) expect(writes[0]).toEqual({ expectedVersion: 'v1', roles: ['Requester', 'Agent', 'Admin'] });
});

it('shows email, Vietnamese role badges, status tags, lock modal and unlock action', async () => {
  const actor = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
  const statusWrites: unknown[] = [];
  let unlocked = false;
  server.use(
    http.get(endpoint, () => HttpResponse.json({
      items: [
        {
          userId: '33333333-3333-3333-3333-333333333333',
          email: 'locked@test.com',
          fullName: 'Trần Bị Khóa',
          roles: ['Requester'],
          isActive: true,
          isLockedOut: true,
          version: 'v1',
        },
        {
          userId: '44444444-4444-4444-4444-444444444444',
          email: 'disabled@test.com',
          fullName: 'Lê Vô Hiệu',
          roles: ['Agent'],
          isActive: false,
          isLockedOut: false,
          version: 'v2',
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 2,
    })),
    http.put('http://localhost/api/users/:id/status', async ({ request }) => {
      statusWrites.push(await request.json());
      return HttpResponse.json({ message: 'Đã cập nhật trạng thái.' });
    }),
    http.post('http://localhost/api/users/:id/unlock', () => {
      unlocked = true;
      return HttpResponse.json({ message: 'Đã mở khóa.' });
    }),
  );

  renderAdminUsersPage();
  expect(await screen.findByText('locked@test.com')).toBeInTheDocument();
  expect(screen.getByText('Tạm khóa đăng nhập')).toBeInTheDocument();
  expect(screen.getByText('Đã khóa')).toBeInTheDocument();
  expect(screen.getAllByText('Người yêu cầu').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Kỹ thuật viên').length).toBeGreaterThan(0);

  const lockedRowQueries = within(rowFor('locked@test.com'));
  await actor.click(lockedRowQueries.getByRole('button', { name: 'Mở khóa' }));
  await waitFor(() => expect(unlocked).toBe(true));

  await actor.click(lockedRowQueries.getByRole('button', { name: 'Khóa' }));
  const lockDialog = await waitForDialog('Xác nhận khóa');
  await actor.click(within(lockDialog).getByRole('button', { name: 'Xác nhận khóa' }));
  await waitFor(() => expect(statusWrites).toEqual([{ isActive: false }]));
});

it('creates a new user and handles 409 duplicate email', async () => {
  const actor = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
  const creates: unknown[] = [];
  server.use(
    http.get('http://localhost/api/departments', () => HttpResponse.json([
      { id: '00000000-0000-0000-0000-0000000000d1', code: 'IT', name: 'Phòng CNTT', description: null },
    ])),
    http.get(endpoint, () => HttpResponse.json(directory)),
    http.post(endpoint, async ({ request }) => {
      const body = await request.json() as { email?: string };
      creates.push(body);
      if (body.email === 'dup@test.com') {
        return HttpResponse.json({ error: 'Email exists' }, { status: 409 });
      }
      return HttpResponse.json({
        userId: '55555555-5555-5555-5555-555555555555',
        email: body.email ?? null,
        fullName: 'Phạm Mới',
        roles: ['Requester'],
        departmentId: null,
        inviteQueued: true,
      }, { status: 201 });
    }),
  );

  renderAdminUsersPage();
  await screen.findByText('Agent One');
  await actor.click(screen.getByRole('button', { name: /Tạo người dùng/ }));
  const dialog = await waitForDialog('Tạo người dùng mới');
  const d = within(dialog);

  await actor.type(d.getByLabelText('Email'), 'dup@test.com');
  await actor.type(d.getByLabelText(/Họ tên/), 'Phạm Mới');
  await actor.click(d.getByRole('button', { name: 'Tạo người dùng' }));
  expect(await d.findByText('Email này đã tồn tại trong hệ thống.')).toBeInTheDocument();

  await actor.clear(d.getByLabelText('Email'));
  await actor.type(d.getByLabelText('Email'), 'fresh@test.com');
  await actor.click(d.getByRole('button', { name: 'Tạo người dùng' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(creates).toHaveLength(2);
  expect(creates[1]).toMatchObject({ email: 'fresh@test.com', fullName: 'Phạm Mới', roles: ['Requester'], sendInvite: true });
});

it('filters by department and assigns a user department', async () => {
  const actor = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
  const seenDept: (string | null)[] = [];
  const deptWrites: unknown[] = [];
  server.use(
    http.get('http://localhost/api/departments', () => HttpResponse.json([
      { id: '00000000-0000-0000-0000-0000000000d1', code: 'IT', name: 'Phòng CNTT', description: null },
    ])),
    http.get(endpoint, ({ request }) => {
      seenDept.push(new URL(request.url).searchParams.get('departmentId'));
      return HttpResponse.json({
        items: [{
          ...mockAgents[0],
          roles: ['Agent'],
          departmentId: null,
          departmentName: null,
          version: 'v1',
        }],
        page: 1,
        pageSize: 20,
        totalCount: 1,
      });
    }),
    http.put('http://localhost/api/users/:id/department', async ({ request }) => {
      deptWrites.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );

  renderAdminUsersPage();
  await screen.findByText('Agent One');

  await actor.click(within(rowFor('Agent One')).getByRole('button', { name: 'Phòng ban' }));
  const dialog = await waitForDialog('Gán phòng ban');
  await actor.click(within(dialog).getByRole('combobox', { name: 'Chọn phòng ban cho người dùng' }));
  await actor.click(await screen.findByText('Phòng CNTT (IT)'));
  await actor.click(within(dialog).getByRole('button', { name: 'Lưu phòng ban' }));
  await waitFor(() => expect(deptWrites).toEqual([{ departmentId: '00000000-0000-0000-0000-0000000000d1' }]));

  await actor.click(screen.getByRole('combobox', { name: 'Lọc theo phòng ban' }));
  await actor.click(await screen.findByText('Phòng CNTT (IT)'));
  await waitFor(() => expect(seenDept).toContain('00000000-0000-0000-0000-0000000000d1'));
});
