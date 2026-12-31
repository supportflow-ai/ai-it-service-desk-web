import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { ticketA, timelineItemA } from '../../../../tests/fixtures';
import { ticketCommentApi } from './ticketCommentApi';

const url = `http://localhost/api/tickets/${ticketA.id}/timeline`;

it('reads timeline without pagination params by default', async () => {
  let search = 'unset';
  server.use(http.get(url, ({ request }) => {
    search = new URL(request.url).search;
    return HttpResponse.json([timelineItemA]);
  }));
  const items = await ticketCommentApi.getTicketTimeline(ticketA.id);
  expect(items).toEqual([timelineItemA]);
  expect(search).toBe('');
});

it('forwards optional cursor pagination params and surfaces 400 errors', async () => {
  let seen: Record<string, string> = {};
  server.use(http.get(url, ({ request }) => {
    seen = Object.fromEntries(new URL(request.url).searchParams);
    return HttpResponse.json([timelineItemA]);
  }));
  await ticketCommentApi.getTicketTimeline(ticketA.id, undefined, {
    beforeCreatedAt: '2026-12-30T10:00:00Z',
    beforeId: '10000000-0000-0000-0000-000000000009',
    limit: 20,
  });
  expect(seen).toEqual({
    beforeCreatedAt: '2026-12-30T10:00:00Z',
    beforeId: '10000000-0000-0000-0000-000000000009',
    limit: '20',
  });

  server.use(http.get(url, () => HttpResponse.json({ title: 'Bad Request', status: 400 }, { status: 400 })));
  await expect(ticketCommentApi.getTicketTimeline(ticketA.id, undefined, { limit: -1 })).rejects.toMatchObject({ status: 400 });
});
