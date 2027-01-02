import { proof } from '../../../../../tests/proof';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { AppError } from '@/shared/api/httpError';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { ticketA, user } from '../../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { TicketStatus } from '../../model/ticket.types';
import { RequesterDashboard } from './RequesterDashboard';

let requested: Record<string, string>[] = [];

function serveMine(items: (typeof ticketA)[], totalCount = items.length) {
  server.use(http.get('http://localhost/api/tickets/me', ({ request }) => {
    requested.push(Object.fromEntries(new URL(request.url).searchParams));
    return HttpResponse.json({ items, page: 1, pageSize: 100, totalCount });
  }));
}

function renderDashboard() {
  const { Wrapper, queryClient } = createTestWrapper();
  render(<MemoryRouter><RequesterDashboard knowledgePanel={<p>knowledge card</p>} /></MemoryRouter>, { wrapper: Wrapper });
  return queryClient;
}

function stat(label: string) {
  return screen.getByText(label).previousElementSibling?.textContent;
}

beforeEach(() => {
  requested = [];
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json(user)));
});

it('shows a new account an empty state, never sample tickets or invented counts', async () => {
  serveMine([]);
  renderDashboard();
  expect(await screen.findByText('Bạn chưa có yêu cầu nào.')).toBeInTheDocument();
  expect(screen.queryByText(/INC-2026-/)).not.toBeInTheDocument();
  expect(stat('Chờ tiếp nhận')).toBe('0');
  expect(stat('Đang được xử lý')).toBe('0');
  expect(stat('Đã giải quyết gần đây')).toBe('0');
});

it('lists only the account own tickets and counts them by status', async () => {
  const ticket = (n: number, status: TicketStatus) => ({ ...ticketA, id: `10000000-0000-0000-0000-00000000010${n}`, ticketNumber: `IT-2026-010${n}`, status });
  serveMine([
    ticket(1, TicketStatus.Submitted),
    ticket(2, TicketStatus.Assigned),
    ticket(3, TicketStatus.PendingUser),
    ticket(4, TicketStatus.Resolved),
    ticket(5, TicketStatus.Closed),
    ticket(6, TicketStatus.Cancelled),
  ]);
  renderDashboard();
  expect(await screen.findByText('IT-2026-0101')).toBeInTheDocument();
  expect(screen.queryByText('IT-2026-0106')).not.toBeInTheDocument();
  expect(stat('Chờ tiếp nhận')).toBe('1');
  expect(stat('Đang được xử lý')).toBe('2');
  expect(stat('Đã giải quyết gần đây')).toBe('2');
  expect(requested).toEqual([{ page: '1', pageSize: '100' }]);
});

it('says the counts cover only the most recent tickets when the account has more', async () => {
  serveMine([ticketA], 250);
  renderDashboard();
  expect(await screen.findByText('Tính trên 1 yêu cầu gần nhất trong tổng số 250.')).toBeInTheDocument();
});

it('reports a failed load instead of filling the page with sample data', async () => {
  server.use(http.get('http://localhost/api/tickets/me', () => new HttpResponse(null, { status: 500 })));
  renderDashboard();
  // The list waits for the session restore first, which leaves the error state close to the 1 s default.
  expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 5000 })).toBeInTheDocument();
  expect(screen.queryByText(/INC-2026-/)).not.toBeInTheDocument();
  expect(screen.queryByText('Chờ tiếp nhận')).not.toBeInTheDocument();
});

it('hosts the knowledge base card it is given, and invents no articles of its own', async () => {
  serveMine([]);
  renderDashboard();
  expect(await screen.findByText('knowledge card')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Kho tri thức' })).toBeInTheDocument();
  expect(screen.queryByText(/VPN trên Windows 11/)).not.toBeInTheDocument();
});

it('lets a keyboard user open a recent ticket through its number, not only by clicking the row', async () => {
  serveMine([ticketA]);
  renderDashboard();
  const link = await screen.findByRole('link', { name: `Mở ticket ${ticketA.ticketNumber}` });
  expect(link).toHaveAttribute('href', `/requester-dashboard/tickets/${ticketA.id}`);
});

it.each([
  [403, 'Bạn không có quyền thực hiện thao tác này.'],
  [404, 'Không tìm thấy dữ liệu yêu cầu.'],
])('hides stale tickets, counts and notes when refetch returns %i', async (status, expectedMessage) => {
  let failing = false;
  server.use(http.get('http://localhost/api/tickets/me', () => {
    if (failing) {
      return HttpResponse.json(
        { message: 'RAW_PROVIDER_STACK_SECRET', errors: ['internal db trace'] },
        { status },
      );
    }
    return HttpResponse.json({ items: [ticketA], page: 1, pageSize: 100, totalCount: 250 });
  }));
  const queryClient = renderDashboard();
  expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();
  expect(screen.getByText('Chờ tiếp nhận')).toBeInTheDocument();
  expect(screen.getByText('Tính trên 1 yêu cầu gần nhất trong tổng số 250.')).toBeInTheDocument();

  failing = true;
  await act(() => queryClient.invalidateQueries({ queryKey: ['tickets'] }));

  expect(await screen.findByText(expectedMessage)).toBeInTheDocument();
  expect(screen.queryByText(ticketA.ticketNumber)).not.toBeInTheDocument();
  expect(screen.queryByText(ticketA.title)).not.toBeInTheDocument();
  expect(screen.queryByText('Chờ tiếp nhận')).not.toBeInTheDocument();
  expect(screen.queryByText('Đang được xử lý')).not.toBeInTheDocument();
  expect(screen.queryByText('Đã giải quyết gần đây')).not.toBeInTheDocument();
  expect(screen.queryByText(/Tính trên 1 yêu cầu gần nhất/)).not.toBeInTheDocument();
  expect(screen.queryByText('Bạn chưa có yêu cầu nào.')).not.toBeInTheDocument();
  expect(screen.queryByText(/RAW_PROVIDER_STACK_SECRET|internal db trace/)).not.toBeInTheDocument();
  expect(sessionStore.getSnapshot().token).toBe(proof('C'));

  failing = false;
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();
  expect(screen.queryByText(expectedMessage)).not.toBeInTheDocument();
});

it('hides stale tickets and counts when query holds a 401 error', async () => {
  serveMine([ticketA]);
  const queryClient = renderDashboard();
  expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();

  const listQuery = queryClient.getQueryCache().getAll()
    .find((query) => Array.isArray(query.queryKey) && query.queryKey[2] === 'mine');
  if (!listQuery) throw new Error('Tickets list query not found');

  await act(async () => {
    listQuery.setState({
      status: 'error',
      error: new AppError('Thông tin đăng nhập hoặc phiên đăng nhập không hợp lệ.', 'http', 401),
    });
  });

  expect(await screen.findByText('Thông tin đăng nhập hoặc phiên đăng nhập không hợp lệ.')).toBeInTheDocument();
  expect(screen.queryByText(ticketA.ticketNumber)).not.toBeInTheDocument();
  expect(screen.queryByText('Chờ tiếp nhận')).not.toBeInTheDocument();
  expect(screen.queryByText('Bạn chưa có yêu cầu nào.')).not.toBeInTheDocument();
});

it('hides empty state when an empty 200 refetch turns into 403', async () => {
  let failing = false;
  server.use(http.get('http://localhost/api/tickets/me', () => (
    failing
      ? new HttpResponse(null, { status: 403 })
      : HttpResponse.json({ items: [], page: 1, pageSize: 100, totalCount: 0 })
  )));
  const queryClient = renderDashboard();
  expect(await screen.findByText('Bạn chưa có yêu cầu nào.')).toBeInTheDocument();

  failing = true;
  await act(() => queryClient.invalidateQueries({ queryKey: ['tickets'] }));

  expect(await screen.findByText('Bạn không có quyền thực hiện thao tác này.')).toBeInTheDocument();
  expect(screen.queryByText('Bạn chưa có yêu cầu nào.')).not.toBeInTheDocument();
  expect(screen.queryByText('Chờ tiếp nhận')).not.toBeInTheDocument();
});

it('keeps stale tickets and counts with retry when refetch returns 500', async () => {
  let failing = false;
  server.use(http.get('http://localhost/api/tickets/me', () => (
    failing
      ? new HttpResponse(null, { status: 500 })
      : HttpResponse.json({ items: [ticketA], page: 1, pageSize: 100, totalCount: 1 })
  )));
  const queryClient = renderDashboard();
  expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();

  failing = true;
  await act(() => queryClient.invalidateQueries({ queryKey: ['tickets'] }));

  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  expect(screen.getByText(ticketA.ticketNumber)).toBeInTheDocument();
  expect(screen.getByText('Chờ tiếp nhận')).toBeInTheDocument();
});
