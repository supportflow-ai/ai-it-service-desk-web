import { proof } from '../../../../tests/proof';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { DepartmentsPage } from './DepartmentsPage';

beforeEach(() => {
  sessionStore.clear();
});

function renderDepartmentsPage() {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () =>
      HttpResponse.json({ ...user, roles: ['Admin'] }),
    ),
  );
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter>
      <DepartmentsPage />
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

it('lists departments, handles duplicate code 409, creates and edits a department', async () => {
  const fill = (input: HTMLElement, value: string) => {
    fireEvent.change(input, { target: { value } });
  };
  let departments: { id: string; code: string; name: string; description: string | null }[] = [
    { id: 'd-1', code: 'IT', name: 'Công nghệ thông tin', description: 'Phòng IT' },
  ];

  server.use(
    http.get('http://localhost/api/departments', () => HttpResponse.json(departments)),
    http.post('http://localhost/api/departments', async ({ request }) => {
      const body = await request.json() as { code: string; name: string; description?: string | null };
      if (body.code === 'IT') {
        return HttpResponse.json({ error: 'Duplicate code' }, { status: 409 });
      }
      const created = { id: 'd-2', code: body.code, name: body.name, description: body.description ?? null };
      departments = [...departments, created];
      return HttpResponse.json(created, { status: 201 });
    }),
    http.put('http://localhost/api/departments/:id', async ({ params, request }) => {
      const body = await request.json() as { name: string; description?: string | null };
      const updated = { id: String(params.id), code: 'IT', name: body.name, description: body.description ?? null };
      departments = departments.map((d) => (d.id === updated.id ? updated : d));
      return HttpResponse.json(updated);
    }),
  );

  renderDepartmentsPage();
  expect(await screen.findByText('Công nghệ thông tin')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Thêm phòng ban' }));
  let dialog = await screen.findByRole('dialog');
  fill(within(dialog).getByLabelText('Mã phòng ban'), 'IT');
  fill(within(dialog).getByLabelText('Tên phòng ban'), 'Trùng mã');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo phòng ban' }));
  expect(await within(dialog).findByText('Mã phòng ban đã tồn tại. Vui lòng chọn mã khác.')).toBeInTheDocument();

  fill(within(dialog).getByLabelText('Mã phòng ban'), 'HR');
  fill(within(dialog).getByLabelText('Tên phòng ban'), 'Nhân sự');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo phòng ban' }));
  expect(await screen.findByText('Nhân sự')).toBeInTheDocument();

  fireEvent.click(screen.getAllByRole('button', { name: 'Sửa' })[0]!);
  dialog = await screen.findByRole('dialog');
  fill(within(dialog).getByLabelText('Tên phòng ban'), 'CNTT');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(screen.getByText('CNTT')).toBeInTheDocument());
});
