import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { ticketA, ticketB } from '../../../../tests/fixtures';
import contract from '../../../../tests/contracts/ticket-status.json';
import { ticketCoreApi } from './ticketCoreApi';
import { TicketStatus } from '../model/ticket.types';

it('preserves every pinned numeric status', () => {
  expect(Object.fromEntries(Object.entries(TicketStatus).filter(([, value]) => typeof value === 'number'))).toEqual(contract);
  expect(TicketStatus.Resolved).toBe(4);
  expect(TicketStatus.Cancelled).toBe(6);
});
it('sends server paging, optional query and status, and preserves response metadata', async () => {
  const result = { items: [ticketA], page: 2, pageSize: 5, totalCount: 12 };
  const seen: Record<string, string>[] = [];
  server.use(http.get('http://localhost/api/tickets/me', ({ request }) => {
    seen.push(Object.fromEntries(new URL(request.url).searchParams));
    return HttpResponse.json(result);
  }));
  expect(await ticketCoreApi.getMyTickets(2, 5)).toEqual(result);
  await ticketCoreApi.getMyTickets(1, 10, undefined, { query: '  VPN lỗi  ', status: TicketStatus.InProgress });
  await ticketCoreApi.getMyTickets(1, 10, undefined, { query: '   ', status: null });
  expect(seen).toEqual([
    { page: '2', pageSize: '5' },
    { page: '1', pageSize: '10', query: 'VPN lỗi', status: '2' },
    { page: '1', pageSize: '10' },
  ]);
});
it('creates a Submitted ticket using the exact existing payload and the idempotency key', async () => {
  const payload = { title: ticketA.title, categoryId: 'NET' as const, description: ticketA.description };
  const keys: (string | null)[] = [];
  server.use(http.post('http://localhost/api/tickets', async ({ request }) => {
    expect(await request.json()).toEqual(payload);
    keys.push(request.headers.get('Idempotency-Key'));
    return HttpResponse.json(ticketA, { status: 201 });
  }));
  expect((await ticketCoreApi.createTicket(payload, 'key-1')).status).toBe(TicketStatus.Submitted);
  expect(keys).toEqual(['key-1']);
});
it('rejects malformed ticket payloads', async () => {
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, status: 99 })));
  await expect(ticketCoreApi.getTicketById(ticketA.id)).rejects.toMatchObject({ kind: 'invalid-response' });
});
it('sends agent queue filters and omits the ones that are not set', async () => {
  const seen: Record<string, string>[] = [];
  server.use(http.get('http://localhost/api/tickets/queue', ({ request }) => {
    seen.push(Object.fromEntries(new URL(request.url).searchParams));
    return HttpResponse.json({ items: [ticketA], page: 1, pageSize: 10, totalCount: 1 });
  }));
  const teamId = '00000000-0000-0000-0000-0000000000a1';
  const assigneeId = '00000000-0000-0000-0000-0000000000b1';
  await ticketCoreApi.getAgentQueue({
    scope: 'unassigned',
    status: TicketStatus.Submitted,
    category: 'NET',
    priority: 'P1',
    slaStatus: 'Breached',
    sortByPriority: true,
    query: '  máy in  ',
    teamId,
    assigneeId,
    page: 2,
    pageSize: 20,
  });
  await ticketCoreApi.getAgentQueue({
    scope: 'all',
    status: null,
    category: null,
    priority: null,
    slaStatus: null,
    sortByPriority: false,
    query: '   ',
    teamId: null,
    assigneeId: null,
    page: 1,
    pageSize: 10,
  });
  expect(seen).toEqual([
    {
      page: '2',
      pageSize: '20',
      scope: 'unassigned',
      status: '1',
      category: 'NET',
      priority: 'P1',
      slaStatus: 'Breached',
      sortByPriority: 'true',
      query: 'máy in',
      teamId,
      assigneeId,
    },
    { page: '1', pageSize: '10' },
  ]);
});

it('reads the priority the backend computed and rejects one it never sends', async () => {
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, priority: 'P2' })));
  expect((await ticketCoreApi.getTicketById(ticketA.id)).priority).toBe('P2');
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, priority: null })));
  expect((await ticketCoreApi.getTicketById(ticketA.id)).priority).toBeNull();
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, priority: 'Urgent' })));
  await expect(ticketCoreApi.getTicketById(ticketA.id)).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('assigns with the backend agentId payload and unassigns without a body', async () => {
  const calls: unknown[] = [];
  server.use(
    http.post(`http://localhost/api/tickets/${ticketA.id}/assign`, async ({ request }) => {
      calls.push(await request.json());
      return HttpResponse.json({ ...ticketA, status: TicketStatus.Assigned });
    }),
    http.post(`http://localhost/api/tickets/${ticketA.id}/unassign`, async ({ request }) => {
      calls.push(await request.text());
      return HttpResponse.json(ticketA);
    }),
  );
  expect((await ticketCoreApi.assignTicket(ticketA.id, 'agent-guid', 7)).status).toBe(TicketStatus.Assigned);
  expect((await ticketCoreApi.unassignTicket(ticketA.id, 7)).status).toBe(TicketStatus.Submitted);
  expect(calls).toEqual([{ agentId: 'agent-guid', expectedRevision: 7 }, '']);
});
it('transfers a ticket to a support team at /transfer with the team id, reason and revision', async () => {
  const targetTeamId = '00000000-0000-0000-0000-0000000000a2';
  const calls: unknown[] = [];
  server.use(
    http.post(`http://localhost/api/tickets/${ticketA.id}/transfer`, async ({ request }) => {
      calls.push(await request.json());
      return HttpResponse.json({ ...ticketA, supportTeamId: targetTeamId });
    }),
  );
  const result = await ticketCoreApi.transferTeam(ticketA.id, { targetTeamId, reason: 'Chuyển đội xử lý sự cố mạng', expectedRevision: 5 });
  expect(result.supportTeamId).toBe(targetTeamId);
  expect(calls).toEqual([{ targetTeamId, reason: 'Chuyển đội xử lý sự cố mạng', expectedRevision: 5 }]);
});
it('sends the revision the user acted on with every status and assignment command', async () => {
  const seen: string[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/:command`, async ({ request, params }) => {
    seen.push(`${String(params.command)}?${new URL(request.url).searchParams.toString()} ${await request.text()}`);
    return HttpResponse.json(ticketA);
  }));
  await ticketCoreApi.assignTicket(ticketA.id, 'agent-guid', 11);
  await ticketCoreApi.unassignTicket(ticketA.id, 12);
  await ticketCoreApi.claimTicket(ticketA.id, 13);
  await ticketCoreApi.resolveTicket(ticketA.id, 14);
  await ticketCoreApi.resolveTicket(ticketA.id, 14, '  Đã cấp lại chứng chỉ VPN  ');
  await ticketCoreApi.closeTicket(ticketA.id, 15);
  await ticketCoreApi.reopenTicket(ticketA.id, 16);
  await ticketCoreApi.cancelTicket(ticketA.id, 17);
  expect(seen).toEqual([
    'assign? {"agentId":"agent-guid","expectedRevision":11}',
    'unassign?expectedRevision=12 ',
    'claim?expectedRevision=13 ',
    'resolve?expectedRevision=14 ',
    'resolve?expectedRevision=14 {"resolutionNote":"Đã cấp lại chứng chỉ VPN"}',
    'close?expectedRevision=15 ',
    'reopen?expectedRevision=16 ',
    'cancel?expectedRevision=17 ',
  ]);
});
it.each([undefined, null, -1, 1.5, '7'])('rejects a ticket whose revision is %j', async (revision) => {
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, revision })));
  await expect(ticketCoreApi.getTicketById(ticketA.id)).rejects.toMatchObject({ kind: 'invalid-response' });
});
it('updates a ticket with its three fields and the revision on screen', async () => {
  const sent: unknown[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/update`, async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({ ...ticketA, title: 'Tiêu đề mới' });
  }));
  const payload = { title: 'Tiêu đề mới', categoryId: 'NET' as const, description: ticketA.description };
  expect((await ticketCoreApi.updateTicket(ticketA.id, payload, ticketA.revision)).title).toBe('Tiêu đề mới');
  expect(sent).toEqual([{ ...payload, expectedRevision: ticketA.revision }]);
});

const slaClock = { targetMinutes: 240, elapsedMinutes: 200, remainingMinutes: 40, deadline: '2026-10-19T04:00:00Z', isBreached: false, state: 'RunningAtRisk' };
const sla = { isApplicable: true, evaluatedAt: '2026-10-19T03:20:00Z', overallStatus: 'AtRisk', firstResponse: slaClock, resolution: slaClock };

it('reads the SLA summary the backend evaluated, in the detail and in the queue', async () => {
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, sla })),
    http.get('http://localhost/api/tickets/queue', () => HttpResponse.json({ items: [{ ...ticketA, sla }, ticketB], page: 1, pageSize: 10, totalCount: 2 })),
  );
  expect((await ticketCoreApi.getTicketById(ticketA.id)).sla).toEqual(sla);
  const queue = await ticketCoreApi.getAgentQueue({
    scope: 'all',
    status: null,
    category: null,
    priority: null,
    slaStatus: null,
    sortByPriority: false,
    query: '',
    teamId: null,
    assigneeId: null,
    page: 1,
    pageSize: 10,
  });
  expect(queue.items[0]?.sla?.overallStatus).toBe('AtRisk');
  // No SLA from the backend stays absent: the client never invents one.
  expect(queue.items[1]?.sla).toBeUndefined();
});

it('keeps nullable SLA clock values null when the backend leaves them out', async () => {
  const paused = { targetMinutes: 480, elapsedMinutes: 100, state: 'PausedOnTrack', isBreached: false };
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({
    ...ticketA, sla: { isApplicable: true, evaluatedAt: '2026-10-19T03:20:00Z', overallStatus: 'OnTrack', resolution: paused },
  })));
  expect((await ticketCoreApi.getTicketById(ticketA.id)).sla).toEqual({
    isApplicable: true,
    evaluatedAt: '2026-10-19T03:20:00Z',
    overallStatus: 'OnTrack',
    firstResponse: undefined,
    resolution: { ...paused, remainingMinutes: null, deadline: null },
  });
});

it('rejects a malformed SLA instead of showing a guess', async () => {
  for (const bad of [{ ...sla, isApplicable: 'yes' }, { ...sla, overallStatus: 3 }, { ...sla, resolution: { ...slaClock, state: null } }, 'AtRisk']) {
    server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json({ ...ticketA, sla: bad })));
    await expect(ticketCoreApi.getTicketById(ticketA.id)).rejects.toMatchObject({ kind: 'invalid-response' });
  }
});
it('pauses a ticket with the status and revision in the body, and resumes it with the revision in the query', async () => {
  const seen: string[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/:command`, async ({ request, params }) => {
    seen.push(`${String(params.command)}?${new URL(request.url).searchParams.toString()} ${await request.text()}`);
    return HttpResponse.json(ticketA);
  }));
  await ticketCoreApi.pendTicket(ticketA.id, 3, 21);
  await ticketCoreApi.pendTicket(ticketA.id, 9, 22);
  await ticketCoreApi.resumeTicket(ticketA.id, 23);
  expect(seen).toEqual([
    'pending? {"status":3,"expectedRevision":21}',
    'pending? {"status":9,"expectedRevision":22}',
    'resume?expectedRevision=23 ',
  ]);
});

it('reads similar tickets, sends manual triage codes, and reads SLA policies', async () => {
  const triageBodies: unknown[] = [];
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}/similar`, ({ request }) => {
      expect(new URL(request.url).searchParams.get('limit')).toBe('5');
      return HttpResponse.json([ticketB]);
    }),
    http.post(`http://localhost/api/tickets/${ticketA.id}/triage`, async ({ request }) => {
      triageBodies.push(await request.json());
      return HttpResponse.json({ ...ticketA, impact: 'High', urgency: 'Medium', priority: 'P2' });
    }),
    http.get('http://localhost/api/sla-policies', () => HttpResponse.json([
      { priority: 'P1', firstResponseMinutes: 60, resolutionMinutes: 240 },
    ])),
  );

  expect(await ticketCoreApi.getSimilarTickets(ticketA.id, 5)).toEqual([ticketB]);
  const triaged = await ticketCoreApi.triageTicket(ticketA.id, { impact: 'High', urgency: 'Medium', expectedRevision: 3 });
  expect(triaged.priority).toBe('P2');
  expect(triageBodies).toEqual([{ impact: 2, urgency: 1, expectedRevision: 3 }]);
  expect(await ticketCoreApi.getSlaPolicies()).toEqual([
    { priority: 'P1', firstResponseMinutes: 60, resolutionMinutes: 240 },
  ]);
});
