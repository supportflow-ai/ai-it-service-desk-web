import { proof } from '../../../../tests/proof';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { RegisterPage } from './RegisterPage';

function renderRegister() {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

function getAuthCard() {
  const card = screen.getByRole('heading', { level: 2, name: 'Đăng ký tài khoản' }).parentElement;
  if (!card) throw new Error('Auth card not found');
  return within(card);
}

async function fillAndSubmit(
  actor: ReturnType<typeof userEvent.setup>,
  card: ReturnType<typeof within>,
  password: string,
) {
  fireEvent.change(card.getByLabelText('Họ và tên'), { target: { value: 'Nguyễn Văn An' } });
  fireEvent.change(card.getByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(card.getByLabelText('Mật khẩu'), { target: { value: password } });
  await actor.click(card.getByRole('button', { name: 'Đăng ký' }));
}

it('rejects a password the backend would refuse before sending anything', async () => {
  // Any request here would fail the test through the unhandled-request guard.
  const actor = userEvent.setup();
  renderRegister();
  const card = getAuthCard();
  await fillAndSubmit(actor, card, 'abc12345');
  expect(await card.findByText(/ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số/)).toBeInTheDocument();
});

it('says the email is already registered instead of a generic error', async () => {
  server.use(http.post('http://localhost/api/auth/register', () => (
    HttpResponse.json({ errors: ['Email is already registered.'] }, { status: 400 })
  )));
  const actor = userEvent.setup();
  renderRegister();
  const card = getAuthCard();
  await fillAndSubmit(actor, card, 'Abcdefg1');
  expect(await card.findByText(/Email này đã được đăng ký/)).toBeInTheDocument();
  expect(screen.queryByText('login page')).not.toBeInTheDocument();
});

it('sends the registration and goes to the login page', async () => {
  const sent: unknown[] = [];
  server.use(http.post('http://localhost/api/auth/register', async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({
      token: proof(),
      user: { userId: '00000000-0000-0000-0000-000000000003', email: 'an@example.com', fullName: 'Nguyễn Văn An', roles: ['Requester'] },
    }, { status: 201 });
  }));
  const actor = userEvent.setup();
  renderRegister();
  const card = getAuthCard();
  await fillAndSubmit(actor, card, 'Abcdefg1');
  expect(await screen.findByText('login page')).toBeInTheDocument();
  await waitFor(() => expect(sent).toEqual([{ email: 'an@example.com', password: 'Abcdefg1', fullName: 'Nguyễn Văn An' }]));
});
