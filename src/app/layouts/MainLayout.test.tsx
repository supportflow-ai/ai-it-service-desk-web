import { proof } from '../../../tests/proof';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment } from 'react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../tests/render';
import { server } from '../../../tests/mocks/server';
import { user } from '../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { ThemeModeProvider } from '../providers/ThemeModeProvider';
import { ProtectedRoute } from '../router/ProtectedRoute';
import { MainLayout } from './MainLayout';

function BrokenPage(): never {
  throw new Error('synthetic failure');
}

function LoginProbe() {
  const location = useLocation();
  return <p>login page, state: {JSON.stringify(location.state)}</p>;
}

function renderAt(path: string, roles: string[]) {
  renderWithin(path, roles, false);
}

function renderWithin(path: string, roles: string[], themed: boolean) {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })));
  const { Wrapper } = createTestWrapper();
  const ThemeWrapper = themed ? ThemeModeProvider : Fragment;
  return render(
    <ThemeWrapper>
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<p>home page</p>} />
            <Route path="/broken" element={<BrokenPage />} />
            <Route path="/draft" element={<><input aria-label="draft" /><Link to="?page=2">next</Link></>} />
            <Route path="/admin-panel" element={<p>admin page</p>} />
            <Route path="/agent-workspace" element={<p>queue page</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>
    </ThemeWrapper>,
    { wrapper: Wrapper },
  );
}

beforeEach(() => {
  sessionStore.clear();
  server.use(
    http.get('http://localhost/api/notifications/unread-count', () => HttpResponse.json({ count: 0 })),
  );
});

it.each([
  [['Admin'], 'Quản trị viên'],
  [['Agent'], 'Kỹ thuật viên'],
  [['Requester'], 'Người yêu cầu'],
  [['Requester', 'Agent'], 'Kỹ thuật viên · Người yêu cầu'],
])('labels %j accounts by their real roles', async (roles, label) => {
  renderAt('/agent-workspace', roles);
  expect(await screen.findByTestId('current-roles')).toHaveTextContent(label);
});

it('signs out to a clean login page, so the next account is not sent to this one\'s page', async () => {
  renderAt('/admin-panel', ['Admin']);
  await userEvent.click(await screen.findByRole('button', { name: /Đăng xuất/ }));
  expect(await screen.findByText('login page, state: null')).toBeInTheDocument();
  expect(sessionStore.getSnapshot().token).toBeNull();
});

it('keeps search locked while unlocking the notification bell', async () => {
  server.use(
    http.get('http://localhost/api/notifications/unread-count', () => HttpResponse.json({ count: 3 })),
  );
  renderAt('/agent-workspace', ['Agent']);
  expect(await screen.findByRole('textbox', { name: /Tìm kiếm/ })).toBeDisabled();
  expect(await screen.findByRole('button', { name: 'Thông báo (3 chưa đọc)' })).toBeEnabled();
  expect(screen.queryByText('Production')).not.toBeInTheDocument();
});

it('switches between light, dark and the system setting from the header', async () => {
  const actor = userEvent.setup();
  const findVisibleMenu = () => waitFor(() => {
    const menu = document.body.querySelector<HTMLElement>('.ant-dropdown:not(.ant-dropdown-hidden) [role="menu"]');
    if (!menu) throw new Error('Theme menu is not open');
    return menu;
  });
  renderWithin('/agent-workspace', ['Agent'], true);
  await screen.findByTestId('current-roles');
  const header = document.querySelector<HTMLElement>('.app-shell-header');
  if (!header) throw new Error('Layout header is missing');
  const headerQueries = within(header);

  await actor.click(headerQueries.getByRole('button', { name: 'Giao diện: Theo hệ thống' }));
  await actor.click(within(await findVisibleMenu()).getByRole('menuitem', { name: /Tối/ }));
  const darkButton = await headerQueries.findByRole('button', { name: 'Giao diện: Tối' });
  expect(darkButton).toBeInTheDocument();
  expect(document.documentElement.dataset.theme).toBe('dark');
  await waitFor(() => {
    expect(document.body.querySelector('.ant-dropdown:not(.ant-dropdown-hidden)')).toBeNull();
  });

  await actor.click(darkButton);
  await actor.click(within(await findVisibleMenu()).getByRole('menuitem', { name: /Sáng/ }));
  expect(await headerQueries.findByRole('button', { name: 'Giao diện: Sáng' })).toBeInTheDocument();
  expect(document.documentElement.dataset.theme).toBe('light');
  delete document.documentElement.dataset.theme;
});

it('recovers from a failed page using the keyboard home link', async () => {
  renderAt('/broken', ['Agent']);
  await screen.findByText('Đã xảy ra lỗi hiển thị');
  const home = screen.getByRole('link', { name: /SupportFlow/ });
  await userEvent.tab();
  expect(home).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(await screen.findByText('home page')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /SupportFlow/ })).toBe(home);
});

it('keeps form state on query-only navigation', async () => {
  renderAt('/draft', ['Agent']);
  await userEvent.type(await screen.findByLabelText('draft'), 'abc');
  await userEvent.click(screen.getByRole('link', { name: 'next' }));
  expect(screen.getByLabelText('draft')).toHaveValue('abc');
});

it('renders full SupportFlowBrand on desktop and compact brand on mobile viewport', async () => {
  const originalMatchMedia = window.matchMedia;
  const mockMatchMedia = (matchesNarrow: boolean) => vi.fn((query: string) => ({
    matches: matchesNarrow && (query.includes('575.98px') || query.includes('991.98px')),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  }));

  try {
    window.matchMedia = mockMatchMedia(false);
    const desktop = renderWithin('/agent-workspace', ['Agent'], true);
    const desktopLink = await screen.findByRole('link', { name: 'SupportFlow – Trang chủ' });
    expect(desktopLink.querySelector('.sf-brand__name--hidden')).toBeNull();
    expect(desktopLink.querySelector('.sf-brand__mark')).not.toBeNull();
    desktop.unmount();

    window.matchMedia = mockMatchMedia(true);
    renderWithin('/agent-workspace', ['Agent'], true);
    const mobileLink = await screen.findByRole('link', { name: 'SupportFlow – Trang chủ' });
    await waitFor(() => {
      expect(mobileLink.querySelector('.sf-brand__name--hidden')).not.toBeNull();
    });
    expect(mobileLink.closest('.ant-layout-sider')).toHaveStyle({ width: '56px' });
  } finally {
    window.matchMedia = originalMatchMedia;
  }
});

it('opens change password modal, closes on Escape, and restores focus to trigger', async () => {
  const keyboardUser = userEvent.setup();
  renderAt('/agent-workspace', ['Agent']);
  const trigger = await screen.findByRole('button', { name: /Đổi mật khẩu/ });
  await keyboardUser.click(trigger);
  const dialog = await screen.findByRole('dialog', { name: 'Đổi mật khẩu' });
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});

it('signs out cleanly using the keyboard', async () => {
  const keyboardUser = userEvent.setup();
  renderAt('/admin-panel', ['Admin']);
  const logoutBtn = await screen.findByRole('button', { name: /Đăng xuất/ });
  logoutBtn.focus();
  expect(logoutBtn).toHaveFocus();
  await keyboardUser.keyboard('{Enter}');
  expect(await screen.findByText('login page, state: null')).toBeInTheDocument();
  expect(sessionStore.getSnapshot().token).toBeNull();
});
