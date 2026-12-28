import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { VerifyEmailPage } from './VerifyEmailPage';

function renderVerify(initialEntry = '/verify-email') {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

describe('VerifyEmailPage', () => {
  it('prefills email/code from query string and submits verify-email successfully', async () => {
    let body: unknown = null;
    server.use(
      http.post('http://localhost/api/auth/verify-email', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ message: 'Email verified.' });
      }),
    );
    const actor = userEvent.setup();
    renderVerify('/verify-email?email=an%40example.com&code=123456');

    expect(await screen.findByDisplayValue('an@example.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('123456')).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Xác minh email' }));
    expect(await screen.findByText('Xác minh email thành công')).toBeInTheDocument();
    expect(body).toEqual({ email: 'an@example.com', code: '123456' });
  });

  it('shows safe message on 400 invalid code and supports resend verification', async () => {
    let resentEmail: string | null = null;
    server.use(
      http.post('http://localhost/api/auth/verify-email', () =>
        HttpResponse.json({ error: 'InvalidVerificationCode' }, { status: 400 }),
      ),
      http.post('http://localhost/api/auth/resend-verification', async ({ request }) => {
        const json = (await request.json()) as { email: string };
        resentEmail = json.email;
        return HttpResponse.json({ message: 'Accepted' }, { status: 202 });
      }),
    );
    const actor = userEvent.setup();
    renderVerify();

    await actor.type(screen.getByLabelText('Email'), 'user@example.com');
    await actor.type(screen.getByLabelText('Mã xác minh'), '000000');
    await actor.click(screen.getByRole('button', { name: 'Xác minh email' }));
    expect(await screen.findByText(/Mã xác minh không hợp lệ hoặc đã hết hạn/i)).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Gửi lại mã xác minh' }));
    expect(await screen.findByText(/mã xác minh mới đã được gửi/i)).toBeInTheDocument();
    await waitFor(() => expect(resentEmail).toBe('user@example.com'));
  });
});
