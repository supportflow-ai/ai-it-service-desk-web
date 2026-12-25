import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { notificationApi } from './notificationApi';

const SAMPLE = {
  id: '00000000-0000-0000-0000-0000000000b1',
  eventType: 'TicketAssigned',
  title: 'Bạn được phân công SD-101',
  body: 'Yêu cầu mất mạng tầng 3',
  entityType: 'Ticket',
  entityId: '00000000-0000-0000-0000-0000000000c1',
  isRead: false,
  readAt: null,
  createdAt: '2026-12-23T10:00:00Z',
};

describe('notificationApi', () => {
  it('fetches paged notifications with unreadOnly/page/pageSize params and handles null items', async () => {
    const seen: string[] = [];
    server.use(
      http.get('http://localhost/api/notifications', ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json({
          items: [SAMPLE],
          page: 2,
          pageSize: 10,
          totalCount: 15,
          unreadCount: 3,
        });
      }),
    );

    const result = await notificationApi.getNotifications({ unreadOnly: true, page: 2, pageSize: 10 });
    expect(seen).toEqual(['?unreadOnly=true&page=2&pageSize=10']);
    expect(result.items).toEqual([SAMPLE]);
    expect(result.unreadCount).toBe(3);

    server.use(
      http.get('http://localhost/api/notifications', () =>
        HttpResponse.json({ items: null, page: 1, pageSize: 20, totalCount: 0, unreadCount: 0 }),
      ),
    );
    expect((await notificationApi.getNotifications()).items).toEqual([]);
  });

  it('rejects malformed notification payloads', async () => {
    server.use(
      http.get('http://localhost/api/notifications', () =>
        HttpResponse.json({ items: [{ id: 'bad' }], page: 1, pageSize: 20, totalCount: 1, unreadCount: 1 }),
      ),
    );
    await expect(notificationApi.getNotifications()).rejects.toMatchObject({ kind: 'invalid-response' });

    server.use(
      http.get('http://localhost/api/notifications/unread-count', () => HttpResponse.json({ count: '3' })),
    );
    await expect(notificationApi.getUnreadCount()).rejects.toMatchObject({ kind: 'invalid-response' });
  });

  it('fetches unread count and marks one or all notifications read', async () => {
    server.use(
      http.get('http://localhost/api/notifications/unread-count', () => HttpResponse.json({ count: 5 })),
      http.post(`http://localhost/api/notifications/${SAMPLE.id}/read`, () =>
        HttpResponse.json({ id: SAMPLE.id, isRead: true }),
      ),
      http.post('http://localhost/api/notifications/read-all', () => HttpResponse.json({ updatedCount: 5 })),
    );

    expect(await notificationApi.getUnreadCount()).toEqual({ count: 5 });
    expect(await notificationApi.markRead(SAMPLE.id)).toEqual({ id: SAMPLE.id, isRead: true });
    expect(await notificationApi.markAllRead()).toEqual({ updatedCount: 5 });
  });
});
