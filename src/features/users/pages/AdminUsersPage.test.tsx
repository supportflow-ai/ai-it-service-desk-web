import { proof } from '../../../../tests/proof';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

it('blocks editing on failure and incomplete data, then retries', async () => {
  let attempts = 0;
  server.use(http.get(endpoint, () => {
    if (++attempts === 1) return new HttpResponse(null, { status: 400 });
    if (attempts === 2) return HttpResponse.json({ ...directory, items: mockAgents });
    return HttpResponse.json(directory);
  }));
  renderAdminUsersPage();
  for (let i = 0; i < 2; i++) {
    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    expect(screen.queryByRole('button', { name: 'Phân quyền' })).toBeNull();
    await userEvent.click(retry);
    await waitFor(() => expect(attempts).toBe(i + 2));
  }
  expect(await screen.findByText('Agent One')).toBeInTheDocument();
});

it.each([false, true])('preserves roles and version when changing membership: %s', async (change) => {
  const writes: unknown[] = [];
  server.use(http.get(endpoint, () => HttpResponse.json(directory)),
    http.put('http://localhost/api/users/:id/roles', async ({ request }) => {
      writes.push(await request.json());
      return HttpResponse.json({ message: 'Đã lưu' });
    }));
  renderAdminUsersPage();
  await screen.findByText('Agent One');
  expect(screen.getByText('Admin Two')).toBeInTheDocument();
  await userEvent.click(screen.getAllByRole('button', { name: 'Phân quyền' })[0]!);
  await screen.findByText('Chọn các vai trò áp dụng:');
  expect(screen.getByRole('checkbox', { name: /Requester/ })).toBeChecked();
  if (change) await userEvent.click(screen.getByRole('checkbox', { name: /Admin/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Lưu vai trò' }));
  await waitFor(() => expect(screen.queryByText('Chọn các vai trò áp dụng:')).not.toBeInTheDocument());
  expect(writes).toHaveLength(change ? 1 : 0);
  if (change) expect(writes[0]).toEqual({ expectedVersion: 'v1', roles: ['Requester', 'Agent', 'Admin'] });
});
