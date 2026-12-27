import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { ForgotPasswordPage } from './ForgotPasswordPage';

function renderForgotPassword(initialEntry = '/forgot-password') {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ForgotPasswordPage />} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

function getAuthCard() {
  const card = screen.getByRole('heading', { level: 2, name: 'Quên mật khẩu' }).parentElement;
  if (!card) throw new Error('Auth card not found');
  return within(card);
}

it('requests OTP and resets password successfully', async () => {
  server.use(
    http.post('http://localhost/api/auth/forgot-password', () =>
      HttpResponse.json({ message: 'Mã OTP đã được gửi.' }),
    ),
    http.post('http://localhost/api/auth/reset-password', () =>
      HttpResponse.json({ message: 'Đặt lại mật khẩu thành công.' }),
    ),
  );

  const actor = userEvent.setup();
  renderForgotPassword();
  const card = getAuthCard();

  // Step 1: Request OTP
  fireEvent.change(card.getByLabelText('Email'), { target: { value: 'test@example.com' } });
  await actor.click(card.getByRole('button', { name: 'Gửi mã OTP' }));

  // Step 2: Enter OTP and new password
  const otpInput = await card.findByLabelText('Mã OTP');
  expect(otpInput).toBeInTheDocument();
  fireEvent.change(otpInput, { target: { value: '123456' } });
  fireEvent.change(card.getByLabelText('Mật khẩu mới'), { target: { value: 'NewPassword123' } });
  fireEvent.change(card.getByLabelText('Xác nhận mật khẩu mới'), { target: { value: 'NewPassword123' } });
  await actor.click(card.getByRole('button', { name: 'Đặt lại mật khẩu' }));

  // Step 3: Success state
  expect(await card.findByText('Đặt lại mật khẩu thành công')).toBeInTheDocument();
});

it('shows an error when confirmation password does not match', async () => {
  server.use(
    http.post('http://localhost/api/auth/forgot-password', () =>
      HttpResponse.json({ message: 'Mã OTP đã được gửi.' }),
    ),
  );

  const actor = userEvent.setup();
  renderForgotPassword();
  const card = getAuthCard();

  fireEvent.change(card.getByLabelText('Email'), { target: { value: 'test@example.com' } });
  await actor.click(card.getByRole('button', { name: 'Gửi mã OTP' }));

  const otpInput = await card.findByLabelText('Mã OTP');
  expect(otpInput).toBeInTheDocument();
  fireEvent.change(otpInput, { target: { value: '123456' } });
  fireEvent.change(card.getByLabelText('Mật khẩu mới'), { target: { value: 'NewPassword123' } });
  fireEvent.change(card.getByLabelText('Xác nhận mật khẩu mới'), { target: { value: 'DifferentPassword123' } });
  await actor.click(card.getByRole('button', { name: 'Đặt lại mật khẩu' }));

  expect(await card.findByText('Mật khẩu xác nhận không khớp.')).toBeInTheDocument();
});

it('opens straight to the reset step when email and otpCode arrive via URL', async () => {
  server.use(
    http.post('http://localhost/api/auth/reset-password', () =>
      HttpResponse.json({ message: 'Đặt lại mật khẩu thành công.' }),
    ),
  );

  renderForgotPassword('/reset-password?email=test%40example.com&otpCode=654321');

  expect(await screen.findByLabelText('Mã OTP')).toBeInTheDocument();
  expect(screen.getByLabelText('Mã OTP')).toHaveValue('654321');
  expect(screen.getByText('test@example.com')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText('Mật khẩu mới'), 'NewPassword123');
  await userEvent.type(screen.getByLabelText('Xác nhận mật khẩu mới'), 'NewPassword123');
  await userEvent.click(screen.getByRole('button', { name: 'Đặt lại mật khẩu' }));

  expect(await screen.findByText('Đặt lại mật khẩu thành công')).toBeInTheDocument();
});

it('syncs email, otpCode, and step when navigating from /forgot-password to /reset-password without remounting', async () => {
  function NavTrigger() {
    const navigate = useNavigate();
    return (
      <>
        <button type="button" onClick={() => navigate('/reset-password?email=link%40example.com&otpCode=987654')}>
          open-reset-link
        </button>
        <button type="button" onClick={() => navigate('/reset-password?email=other%40example.com&otpCode=112233')}>
          open-other-link
        </button>
      </>
    );
  }

  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={['/forgot-password']}>
      <NavTrigger />
      <Routes>
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ForgotPasswordPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );

  expect(screen.getByLabelText('Email')).toBeInTheDocument();

  const actor = userEvent.setup();
  await actor.click(screen.getByRole('button', { name: 'open-reset-link' }));

  expect(await screen.findByLabelText('Mã OTP')).toHaveValue('987654');
  expect(screen.getByText('link@example.com')).toBeInTheDocument();

  await actor.click(screen.getByRole('button', { name: 'open-other-link' }));

  expect(await screen.findByLabelText('Mã OTP')).toHaveValue('112233');
  expect(screen.getByText('other@example.com')).toBeInTheDocument();
});

it('removes email and otpCode from the address bar and keeps a literal + in the email', async () => {
  function LocationProbe() {
    const location = useLocation();
    return <output data-testid="location">{location.pathname + location.search}</output>;
  }

  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={['/reset-password?email=test+tag@example.com&otpCode=654321']}>
      <LocationProbe />
      <Routes>
        <Route path="/reset-password" element={<ForgotPasswordPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );

  expect(await screen.findByLabelText('Mã OTP')).toHaveValue('654321');
  expect(screen.getByText('test+tag@example.com')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/reset-password'));
  expect(screen.getByTestId('location').textContent).not.toContain('otpCode');
});
