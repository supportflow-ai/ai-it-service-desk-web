import { proof } from '../../../../tests/proof';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { sessionStore } from '../lib/sessionStore';
import { LoginPage } from './LoginPage';

function renderLogin() {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

function getAuthCard() {
  const card = screen.getByRole('heading', { level: 2, name: 'Đăng nhập' }).parentElement;
  if (!card) throw new Error('Auth card not found');
  return within(card);
}

async function signIn(actor: ReturnType<typeof userEvent.setup>, card: ReturnType<typeof within>) {
  fireEvent.change(card.getByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(card.getByLabelText('Mật khẩu'), { target: { value: 'Abcdefg1' } });
  await actor.click(card.getByRole('button', { name: 'Đăng nhập' }));
}

it('says the email or password is wrong, and that repeated failures lock the account', async () => {
  // The backend answers a bare 401 for a wrong password and for a locked account alike.
  server.use(http.post('http://localhost/api/auth/login', () => new HttpResponse(null, { status: 401 })));
  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  await signIn(actor, card);
  expect(await card.findByText(/Email hoặc mật khẩu không đúng\. Nếu nhập sai 5 lần liên tiếp/)).toBeInTheDocument();
  expect(card.queryByText(/phiên đăng nhập/)).not.toBeInTheDocument();
  expect(screen.queryByText('home page')).not.toBeInTheDocument();
});

it('asks the person to wait when the backend rate limits sign-in, without blaming the password', async () => {
  server.use(http.post('http://localhost/api/auth/login', () => new HttpResponse(null, { status: 429, headers: { 'Retry-After': '30' } })));
  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  await signIn(actor, card);
  expect(await card.findByText('Bạn thao tác quá nhanh. Thử lại sau 30 giây.')).toBeInTheDocument();
  expect(card.queryByText(/Email hoặc mật khẩu không đúng/)).not.toBeInTheDocument();
});

it('keeps the generic message for a server failure', async () => {
  server.use(http.post('http://localhost/api/auth/login', () => new HttpResponse(null, { status: 500 })));
  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  await signIn(actor, card);
  expect(await card.findByText('Máy chủ chưa thể xử lý yêu cầu. Vui lòng thử lại.')).toBeInTheDocument();
});

it('moves focus to the first field that failed validation, so a keyboard user can fix it at once', async () => {
  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  await actor.click(card.getByRole('button', { name: 'Đăng nhập' }));
  expect(await card.findByText('Vui lòng nhập Email.')).toBeInTheDocument();
  await waitFor(() => expect(card.getByLabelText('Email')).toHaveFocus());
});

it('labels the sign-in fields for password managers: username and current-password', () => {
  renderLogin();
  const card = getAuthCard();
  expect(card.getByLabelText('Email')).toHaveAttribute('autocomplete', 'username');
  expect(card.getByLabelText('Mật khẩu')).toHaveAttribute('autocomplete', 'current-password');
});

it('says why the person is back at sign-in when their session expired, and not on a first visit', async () => {
  renderLogin();
  const card = getAuthCard();
  expect(card.queryByText(/Phiên đăng nhập đã hết hạn/)).not.toBeInTheDocument();
});

it('shows the expiry notice after the server ended the session, and drops it once signed in again', async () => {
  server.use(http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), user: { userId: 'u', email: 'an@example.com', fullName: null, roles: ['Requester'] } })));
  sessionStore.setTokens(proof('C'), proof('D'));
  const { token, version } = sessionStore.getSnapshot();
  if (!token) throw new Error('token missing');
  sessionStore.expire(token, version);
  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  expect(await card.findByText('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.')).toBeInTheDocument();
  await signIn(actor, card);
  expect(await screen.findByText('home page')).toBeInTheDocument();
});

it.each([
  ['403 email not verified', () => HttpResponse.json({ error: 'EmailNotVerified' }, { status: 403 }), /chưa xác minh email/],
  ['200 requiresEmailVerification', () => HttpResponse.json({ token: null, user: null, requiresEmailVerification: true }), /chưa xác minh email/],
])('shows a friendly Vietnamese notice with resend action on %s', async (_label, handler, pattern) => {
  server.use(
    http.post('http://localhost/api/auth/login', handler),
    http.post('http://localhost/api/auth/resend-verification', () =>
      HttpResponse.json({ message: 'Accepted' }, { status: 202 }),
    ),
  );
  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  await signIn(actor, card);
  expect(await card.findByText(pattern)).toBeInTheDocument();
  await actor.click(card.getByRole('button', { name: 'Gửi lại mã xác minh' }));
  expect(await card.findByText(/mã xác minh mới đã được gửi/i)).toBeInTheDocument();
  expect(screen.queryByText('home page')).not.toBeInTheDocument();
  expect(sessionStore.getSnapshot().token).toBeNull();
});

it('completes MFA login with TOTP or recovery code and shows safe message on wrong code', async () => {
  let receivedBody: unknown = null;
  server.use(
    http.post('http://localhost/api/auth/login', () =>
      HttpResponse.json({
        token: null,
        refreshToken: null,
        user: null,
        requiresEmailVerification: false,
        requiresMfa: true,
        mfaChallengeToken: 'mfa-chal-test-1',
        mfaChallengeExpiresInSeconds: 300,
      }),
    ),
    http.post('http://localhost/api/auth/login/mfa', async ({ request }) => {
      receivedBody = await request.json();
      const body = receivedBody as { code?: string; useRecoveryCode?: boolean };
      if (body.code === '000000') {
        return HttpResponse.json({ error: 'InvalidMfaChallengeOrCode' }, { status: 401 });
      }
      return HttpResponse.json({
        token: proof(),
        refreshToken: proof('B'),
        user: { userId: 'u', email: 'an@example.com', fullName: 'An', roles: ['Requester'], mfaEnabled: true },
      });
    }),
    http.get('http://localhost/api/auth/me', () =>
      HttpResponse.json({ userId: 'u', email: 'an@example.com', fullName: 'An', roles: ['Requester'], mfaEnabled: true }),
    ),
  );

  const actor = userEvent.setup();
  renderLogin();
  const card = getAuthCard();
  await signIn(actor, card);

  expect(await card.findByTestId('mfa-challenge-step')).toBeInTheDocument();
  expect(card.queryByText(/mfa-chal-test-1/)).not.toBeInTheDocument();

  // Wrong TOTP code
  fireEvent.change(card.getByLabelText('Mã xác thực (6 chữ số)'), { target: { value: '000000' } });
  await actor.click(card.getByRole('button', { name: 'Xác nhận đăng nhập' }));
  expect(await card.findByText(/Mã xác thực hoặc phiên MFA không hợp lệ/i)).toBeInTheDocument();
  expect(screen.queryByText('home page')).not.toBeInTheDocument();

  // Switch to recovery code and succeed
  await actor.click(card.getByRole('button', { name: 'Sử dụng mã khôi phục' }));
  fireEvent.change(card.getByLabelText('Mã khôi phục'), { target: { value: 'RECOV-1234' } });
  await actor.click(card.getByRole('button', { name: 'Xác nhận đăng nhập' }));

  expect(await screen.findByText('home page')).toBeInTheDocument();
  expect(receivedBody).toEqual({
    mfaChallengeToken: 'mfa-chal-test-1',
    code: 'RECOV-1234',
    useRecoveryCode: true,
  });
});

it.each([
  { label: 'protocol-relative', pathname: '//evil.com' },
  { label: 'backslash after slash', pathname: '/\\evil.com' },
  { label: 'parent traversal', pathname: '/tickets/../admin' },
  { label: 'external URL', pathname: 'https://evil.com' },
])('ignores unsafe redirect target ($label) and lands on home after sign-in', async ({ pathname }) => {
  const signedInUser = { userId: 'u', email: 'an@example.com', fullName: null, roles: ['Requester'] };
  server.use(
    http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), user: signedInUser })),
    http.get('http://localhost/api/auth/me', () => HttpResponse.json(signedInUser)),
  );
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname, search: '?tab=1', hash: '#top' } } }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>home page</p>} />
        <Route path="*" element={<p>other page</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );

  const actor = userEvent.setup();
  await signIn(actor, getAuthCard());
  expect(await screen.findByText('home page')).toBeInTheDocument();
  expect(screen.queryByText('other page')).not.toBeInTheDocument();
});

it('redirects to a safe internal path with search and hash after sign-in', async () => {
  const signedInUser = { userId: 'u', email: 'an@example.com', fullName: null, roles: ['Requester'] };
  server.use(
    http.post('http://localhost/api/auth/login', () => HttpResponse.json({ token: proof(), user: signedInUser })),
    http.get('http://localhost/api/auth/me', () => HttpResponse.json(signedInUser)),
  );
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: '/tickets', search: '?page=2', hash: '#list' } } }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>home page</p>} />
        <Route path="/tickets" element={<p>tickets page</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );

  const actor = userEvent.setup();
  await signIn(actor, getAuthCard());
  expect(await screen.findByText('tickets page')).toBeInTheDocument();
});

