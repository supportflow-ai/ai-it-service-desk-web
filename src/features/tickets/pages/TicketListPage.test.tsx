import { proof } from '../../../../tests/proof';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppError } from '@/shared/api/httpError';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { ticketA, ticketB, user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { TicketListPage } from './TicketListPage';

let requests: Record<string, string>[] = [];
let listStatus = 200;
let listItems: (typeof ticketA)[] = [];
let listTotal = 0;

function serveList() {
  server.use(http.get('http://localhost/api/tickets/me', ({ request }) => {
    requests.push(Object.fromEntries(new URL(request.url).searchParams));
    if (listStatus !== 200) {
      return HttpResponse.json(
        { message: 'RAW_PROVIDER_STACK_SECRET', errors: ['internal db trace'] },
        { status: listStatus },
      );
    }
    return HttpResponse.json({
      items: listItems,
      page: Number(new URL(request.url).searchParams.get('page') ?? '1'),
      pageSize: Number(new URL(request.url).searchParams.get('pageSize') ?? '10'),
      totalCount: listTotal,
    });
  }));
}

function renderListPage() {
  const { Wrapper, queryClient } = createTestWrapper();
  render(<MemoryRouter><TicketListPage /></MemoryRouter>, { wrapper: Wrapper });
  return queryClient;
}

beforeEach(() => {
  requests = [];
  listStatus = 200;
  listItems = [ticketA, ticketB];
  listTotal = 2;
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json(user)));
  serveList();
});

describe('TicketListPage', () => {
  it('loads and renders the account tickets on 200', async () => {
    renderListPage();
    expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();
    expect(screen.getByText(ticketB.ticketNumber)).toBeInTheDocument();
    expect(screen.getByText(ticketA.title)).toBeInTheDocument();
    expect(requests).toEqual([{ page: '1', pageSize: '10' }]);
  });

  it('shows empty wording when 200 returns no tickets', async () => {
    listItems = [];
    listTotal = 0;
    renderListPage();
    expect(await screen.findByText('Bạn chưa có ticket nào')).toBeInTheDocument();
  });

  it.each([
    [403, 'Bạn không có quyền thực hiện thao tác này.'],
    [404, 'Không tìm thấy dữ liệu yêu cầu.'],
  ])('hides stale rows and shows a safe message when refetch returns %i', async (status, expectedMessage) => {
    const queryClient = renderListPage();
    expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();
    expect(screen.getByText(ticketB.ticketNumber)).toBeInTheDocument();

    listStatus = status;
    await act(() => queryClient.invalidateQueries({ queryKey: ['tickets'] }));

    expect(await screen.findByText(expectedMessage)).toBeInTheDocument();
    expect(screen.queryByText(ticketA.ticketNumber)).not.toBeInTheDocument();
    expect(screen.queryByText(ticketB.ticketNumber)).not.toBeInTheDocument();
    expect(screen.queryByText(ticketA.title)).not.toBeInTheDocument();
    expect(screen.queryByText('Bạn chưa có ticket nào')).not.toBeInTheDocument();
    expect(screen.queryByText(/RAW_PROVIDER_STACK_SECRET|internal db trace/)).not.toBeInTheDocument();
    expect(sessionStore.getSnapshot().token).toBe(proof('C'));
    expect(requests).toHaveLength(2);

    listStatus = 200;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();
    expect(screen.queryByText(expectedMessage)).not.toBeInTheDocument();
  });

  it('hides stale rows when query holds a 401 error', async () => {
    const queryClient = renderListPage();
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
    expect(screen.queryByText(ticketB.ticketNumber)).not.toBeInTheDocument();
    expect(screen.queryByText('Bạn chưa có ticket nào')).not.toBeInTheDocument();
  });

  it('keeps stale rows with a retry button when refetch returns 500', async () => {
    const queryClient = renderListPage();
    expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();

    listStatus = 500;
    await act(() => queryClient.invalidateQueries({ queryKey: ['tickets'] }));

    expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    expect(screen.getByText(ticketA.ticketNumber)).toBeInTheDocument();
    expect(screen.queryByText(/RAW_PROVIDER_STACK_SECRET|internal db trace/)).not.toBeInTheDocument();
    expect(requests).toHaveLength(2);
  });

  it('shows retry without empty wording when initial load fails with 500', async () => {
    listStatus = 500;
    renderListPage();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.queryByText('Bạn chưa có ticket nào')).not.toBeInTheDocument();
    expect(screen.queryByText(ticketA.ticketNumber)).not.toBeInTheDocument();
    expect(screen.queryByText(/RAW_PROVIDER_STACK_SECRET|internal db trace/)).not.toBeInTheDocument();
  });

  it('filters by query and status, shows filtered empty state and clears filters', async () => {
    renderListPage();
    await screen.findByText(ticketA.ticketNumber);

    const search = screen.getByRole('searchbox', { name: 'Tìm yêu cầu của tôi' });
    await userEvent.type(search, 'VPN{Enter}');
    await waitFor(() => expect(requests.at(-1)).toEqual({ page: '1', pageSize: '10', query: 'VPN' }));

    listItems = [];
    listTotal = 0;
    await userEvent.click(screen.getByRole('combobox', { name: 'Lọc trạng thái yêu cầu' }));
    await userEvent.click(await screen.findByTitle('Đang xử lý'));
    await waitFor(() => expect(requests.at(-1)).toEqual({ page: '1', pageSize: '10', query: 'VPN', status: '2' }));
    expect(await screen.findByText('Không có ticket nào phù hợp với bộ lọc.')).toBeInTheDocument();

    listItems = [ticketA];
    listTotal = 1;
    await userEvent.click(screen.getAllByRole('button', { name: 'Xóa bộ lọc' })[0]!);
    await waitFor(() => expect(requests.at(-1)).toEqual({ page: '1', pageSize: '10' }));
    expect(await screen.findByText(ticketA.ticketNumber)).toBeInTheDocument();
  });
});
