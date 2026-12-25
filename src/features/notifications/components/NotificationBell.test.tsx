import { proof } from '../../../../tests/proof';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { NotificationBell } from './NotificationBell';

const TICKET_ID = '00000000-0000-0000-0000-0000000000c1';
const N1_ID = '00000000-0000-0000-0000-0000000000b1';
const N2_ID = '00000000-0000-0000-0000-0000000000b2';

beforeEach(() => sessionStore.clear());

function renderBell(roles: string[] = ['Agent']) {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })),
  );
  const { Wrapper } = createTestWrapper();
  return render(
    <MemoryRouter initialEntries={['/agent-workspace']}>
      <Routes>
        <Route path="/agent-workspace" element={<NotificationBell />} />
        <Route path="/agent-workspace/tickets/:id" element={<p>staff-ticket-view</p>} />
        <Route path="/requester-dashboard/tickets/:id" element={<p>requester-ticket-view</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

describe('NotificationBell', () => {
  it('shows unread badge, filters unread, marks one read and navigates to ticket', async () => {
    const actor = userEvent.setup();
    let n1Read = false;
    const seenUnreadOnly: string[] = [];

    server.use(
      http.get('http://localhost/api/notifications/unread-count', () =>
        HttpResponse.json({ count: n1Read ? 0 : 1 }),
      ),
      http.get('http://localhost/api/notifications', ({ request }) => {
        const unreadOnly = new URL(request.url).searchParams.get('unreadOnly') === 'true';
        seenUnreadOnly.push(String(unreadOnly));
        const all = [
          {
            id: N1_ID,
            eventType: 'TicketAssigned',
            title: 'Phân công SD-101',
            body: 'Mất kết nối VPN',
            entityType: 'Ticket',
            entityId: TICKET_ID,
            isRead: n1Read,
            readAt: n1Read ? '2026-12-23T10:05:00Z' : null,
            createdAt: '2026-12-23T10:00:00Z',
          },
          {
            id: N2_ID,
            eventType: 'TicketCommentAdded',
            title: 'Bình luận cũ SD-099',
            body: 'Cảm ơn đội IT',
            entityType: 'Ticket',
            entityId: null,
            isRead: true,
            readAt: '2026-12-22T10:00:00Z',
            createdAt: '2026-12-22T09:00:00Z',
          },
        ];
        const items = unreadOnly ? all.filter((item) => !item.isRead) : all;
        return HttpResponse.json({
          items,
          page: 1,
          pageSize: 20,
          totalCount: items.length,
          unreadCount: n1Read ? 0 : 1,
        });
      }),
      http.post(`http://localhost/api/notifications/${N1_ID}/read`, () => {
        n1Read = true;
        return HttpResponse.json({ id: N1_ID, isRead: true });
      }),
    );

    renderBell(['Agent']);
    const bell = await screen.findByRole('button', { name: 'Thông báo (1 chưa đọc)' });
    await actor.click(bell);

    expect(await screen.findByText('Phân công SD-101')).toBeInTheDocument();
    expect(screen.getByText('Bình luận cũ SD-099')).toBeInTheDocument();

    await actor.click(screen.getByText('Chưa đọc'));
    await waitFor(() => expect(seenUnreadOnly).toContain('true'));
    expect(screen.queryByText('Bình luận cũ SD-099')).not.toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: /Phân công SD-101/ }));
    expect(await screen.findByText('staff-ticket-view')).toBeInTheDocument();
    expect(n1Read).toBe(true);
  });

  it('marks all notifications read and navigates requester to requester ticket route', async () => {
    const actor = userEvent.setup();
    let markedAll = false;
    server.use(
      http.get('http://localhost/api/notifications/unread-count', () =>
        HttpResponse.json({ count: markedAll ? 0 : 2 }),
      ),
      http.get('http://localhost/api/notifications', () => HttpResponse.json({
        items: [
          {
            id: N1_ID,
            eventType: 'TicketResolved',
            title: 'Đã giải quyết SD-200',
            body: 'Vui lòng kiểm tra',
            entityType: 'Ticket',
            entityId: TICKET_ID,
            isRead: true,
            readAt: '2026-12-23T10:00:00Z',
            createdAt: '2026-12-23T09:00:00Z',
          },
        ],
        page: 1,
        pageSize: 20,
        totalCount: 1,
        unreadCount: markedAll ? 0 : 2,
      })),
      http.post('http://localhost/api/notifications/read-all', () => {
        markedAll = true;
        return HttpResponse.json({ updatedCount: 2 });
      }),
    );

    renderBell(['Requester']);
    await actor.click(await screen.findByRole('button', { name: 'Thông báo (2 chưa đọc)' }));
    await actor.click(await screen.findByRole('button', { name: /Đánh dấu tất cả đã đọc/ }));
    await waitFor(() => expect(markedAll).toBe(true));

    await actor.click(screen.getByRole('button', { name: /Đã giải quyết SD-200/ }));
    expect(await screen.findByText('requester-ticket-view')).toBeInTheDocument();
  });

  it('shows retry state when notification list fails to load', async () => {
    const actor = userEvent.setup();
    let attempts = 0;
    server.use(
      http.get('http://localhost/api/notifications/unread-count', () => HttpResponse.json({ count: 0 })),
      http.get('http://localhost/api/notifications', () => {
        attempts += 1;
        if (attempts === 1) return HttpResponse.json({ error: 'Boom' }, { status: 500 });
        return HttpResponse.json({ items: [], page: 1, pageSize: 20, totalCount: 0, unreadCount: 0 });
      }),
    );

    renderBell();
    await actor.click(await screen.findByRole('button', { name: 'Thông báo' }));
    const retry = await screen.findByRole('button', { name: 'Thử lại' });
    await actor.click(retry);
    expect(await screen.findByText('Chưa có thông báo nào.')).toBeInTheDocument();
    expect(attempts).toBe(2);
  });
});
