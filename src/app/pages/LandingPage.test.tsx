import { proof } from '../../../tests/proof';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../tests/render';
import { server } from '../../../tests/mocks/server';
import { user } from '../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { RootRoute } from '../router/RootRoute';
import { Route, Routes } from 'react-router-dom';
import { LandingPage } from './LandingPage';

function renderLanding() {
  const { Wrapper } = createTestWrapper();
  render(<MemoryRouter><LandingPage /></MemoryRouter>, { wrapper: Wrapper });
}

beforeEach(() => sessionStore.clear());

it('has one main heading and lets a visitor sign in or register', () => {
  renderLanding();
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Gửi yêu cầu IT một lần, theo dõi đến khi xong');
  const main = screen.getByRole('main');
  expect(within(main).getAllByRole('link', { name: 'Đăng nhập' })[0]).toHaveAttribute('href', '/login');
  expect(within(main).getAllByRole('link', { name: /Tạo tài khoản/ })[0]).toHaveAttribute('href', '/register');
  expect(screen.getByRole('link', { name: 'Bỏ qua tới nội dung' })).toHaveAttribute('href', '#noi-dung');
});

it('offers the section links and each target exists', () => {
  renderLanding();
  const nav = screen.getByRole('navigation', { name: 'Các phần của trang' });
  for (const link of within(nav).getAllByRole('link')) {
    const id = link.getAttribute('href')?.slice(1) ?? '';
    expect(document.getElementById(id)).not.toBeNull();
  }
});

it('marks AI suggestions and the knowledge base as coming soon, and shows no figures or customer claims', () => {
  renderLanding();
  const soon = screen.getAllByText('Sắp có');
  expect(soon).toHaveLength(2);
  expect(screen.getByRole('heading', { name: 'Gợi ý phân loại bằng AI' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Kho tri thức' })).toBeInTheDocument();
  // No invented proof: percentages, customer counts or uptime.
  expect(screen.queryByText(/\d+\s*%/)).not.toBeInTheDocument();
  expect(screen.queryByText(/khách hàng|uptime|SLA/i)).not.toBeInTheDocument();
});

it('hides the decorative queue preview from assistive technology and avoids fabricated ticket records', () => {
  renderLanding();
  expect(screen.getByText('Đang xử lý').closest('[aria-hidden="true"]')).not.toBeNull();
  expect(screen.queryByText(/\bIT-\d+\b/)).not.toBeInTheDocument();
  expect(screen.queryByText(/phút trước|giờ trước/i)).not.toBeInTheDocument();
});

it('directs visitors to create a ticket and look up tickets from the primary and secondary CTAs', () => {
  renderLanding();
  const main = screen.getByRole('main');
  expect(within(main).getAllByRole('link', { name: /Tạo yêu cầu hỗ trợ/i })[0]).toHaveAttribute('href', '/tickets/new');
  expect(within(main).getAllByRole('link', { name: /Tra cứu phiếu của tôi/i })[0]).toHaveAttribute('href', '/requester-dashboard/tickets');
});

it('renders "Vào ứng dụng" in the header when the user is signed in', async () => {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Requester'] })));
  renderLanding();
  const header = screen.getByRole('banner');
  expect(await within(header).findByRole('link', { name: /Vào ứng dụng/i })).toHaveAttribute('href', '/requester-dashboard/tickets');
});

function renderRoot() {
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<RootRoute />}>
          <Route index element={<p>overview page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

it('shows the landing page at / to someone who is not signed in', async () => {
  renderRoot();
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Gửi yêu cầu IT');
  expect(screen.queryByText('overview page')).not.toBeInTheDocument();
});

it('continues into the app at / once signed in', async () => {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Requester'] })));
  renderRoot();
  expect(await screen.findByText('overview page')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
});

it('switches role perspectives with keyboard and updates illustrative scenario state without fabricated ticket IDs', () => {
  renderLanding();
  const tablist = screen.getByRole('tablist', { name: 'Góc nhìn theo vai trò' });
  const tabs = within(tablist).getAllByRole('tab');
  expect(tabs).toHaveLength(3);
  const [requesterTab, agentTab, adminTab] = tabs;
  if (!requesterTab || !agentTab || !adminTab) throw new Error('Expected 3 role tabs');
  expect(requesterTab).toHaveAttribute('aria-selected', 'true');

  // ArrowRight moves to Agent and keeps focus on the active tab.
  requesterTab.focus();
  fireEvent.keyDown(requesterTab, { key: 'ArrowRight' });
  expect(agentTab).toHaveAttribute('aria-selected', 'true');
  expect(agentTab).toHaveFocus();
  expect(screen.getByText(/Gợi ý phân loại minh họa/)).toBeInTheDocument();

  // Team selection updates local simulation cleanly.
  const teamSelect = screen.getByLabelText('Chọn nhóm tiếp nhận');
  fireEvent.change(teamSelect, { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: /Duyệt và chuyển nhóm/ }));
  expect(screen.getByText(/Ghi chú xử lý · Tài khoản & quyền/)).toBeInTheDocument();

  // End jumps to Admin overview with scenario counts (no percentages/SLA).
  fireEvent.keyDown(agentTab, { key: 'End' });
  expect(adminTab).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('heading', { name: 'Tổng quan kịch bản minh họa' })).toBeInTheDocument();

  // Reset restores initial illustrative state.
  fireEvent.click(screen.getByRole('button', { name: 'Đặt lại mô phỏng' }));
  expect(requesterTab).toHaveAttribute('aria-selected', 'true');

  // Still strictly free of fabricated ticket IDs or invented metrics.
  expect(screen.queryByText(/\bIT-\d+\b/)).not.toBeInTheDocument();
  expect(screen.queryByText(/\d+\s*%/)).not.toBeInTheDocument();
});

it('renders decorative workflow illustrations hidden from assistive technology', () => {
  renderLanding();
  const workflow = document.getElementById('quy-trinh');
  expect(workflow).not.toBeNull();
  const svgs = workflow?.querySelectorAll('svg') ?? [];
  expect(svgs).toHaveLength(3);
  for (const svg of svgs) {
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  }
});
