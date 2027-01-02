import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { supportTeamApi } from './supportTeamApi';

it('reads the support teams, and rejects a list with a malformed team', async () => {
  const team = { id: '00000000-0000-0000-0000-0000000000a1', code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] };
  server.use(http.get('http://localhost/api/support-teams', () => HttpResponse.json([team, { ...team, id: '00000000-0000-0000-0000-0000000000a2', code: null }])));
  expect(await supportTeamApi.getSupportTeams()).toEqual([
    { id: team.id, code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] },
    { id: '00000000-0000-0000-0000-0000000000a2', code: '', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] },
  ]);
  server.use(http.get('http://localhost/api/support-teams', () => HttpResponse.json([{ ...team, name: 1 }])));
  await expect(supportTeamApi.getSupportTeams()).rejects.toMatchObject({ kind: 'invalid-response' });
});
it('reads the members of a team, naming none whose directory name is missing, and rejects a malformed member', async () => {
  const team = { id: '00000000-0000-0000-0000-0000000000a1', code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true };
  server.use(http.get('http://localhost/api/support-teams', () => HttpResponse.json([
    { ...team, members: [{ userId: 'u-1', displayName: 'Trần Thị Bình', isLead: true }, { userId: 'u-2', displayName: null, isLead: false }, { userId: 'u-3', isLead: false }] },
    { ...team, id: '00000000-0000-0000-0000-0000000000a2', members: null },
  ])));
  const [first, second] = await supportTeamApi.getSupportTeams();
  expect(first?.members).toEqual([
    { userId: 'u-1', displayName: 'Trần Thị Bình', isLead: true },
    { userId: 'u-2', displayName: null, isLead: false },
    { userId: 'u-3', displayName: null, isLead: false },
  ]);
  expect(second?.members).toEqual([]);
  server.use(http.get('http://localhost/api/support-teams', () => HttpResponse.json([{ ...team, members: [{ userId: 'u-1', isLead: 'yes' }] }])));
  await expect(supportTeamApi.getSupportTeams()).rejects.toMatchObject({ kind: 'invalid-response' });
});
it('creates, renames and deactivates a team, and adds and removes a member, at the support-team endpoints', async () => {
  const id = '00000000-0000-0000-0000-0000000000a1';
  const team = { id, code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] };
  const calls: string[] = [];
  server.use(
    http.post('http://localhost/api/support-teams', async ({ request }) => {
      calls.push(`POST ${JSON.stringify(await request.json())}`);
      return HttpResponse.json(team, { status: 201 });
    }),
    http.put(`http://localhost/api/support-teams/${id}`, async ({ request }) => {
      calls.push(`PUT ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ ...team, name: 'Đội Mạng mới', isActive: false });
    }),
    http.post(`http://localhost/api/support-teams/${id}/members`, async ({ request }) => {
      calls.push(`ADD ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ userId: 'u-1', displayName: 'Trần Thị Bình', isLead: true }, { status: 201 });
    }),
    http.delete(`http://localhost/api/support-teams/${id}/members/u-1`, () => {
      calls.push('DELETE');
      return new HttpResponse(null, { status: 204 });
    }),
  );
  expect((await supportTeamApi.createSupportTeam({ code: 'NET', name: 'Đội Mạng' })).code).toBe('NET');
  const updated = await supportTeamApi.updateSupportTeam(id, { name: 'Đội Mạng mới', isActive: false });
  expect([updated.name, updated.isActive]).toEqual(['Đội Mạng mới', false]);
  expect(await supportTeamApi.addTeamMember(id, { userId: 'u-1', isLead: true })).toEqual({ userId: 'u-1', displayName: 'Trần Thị Bình', isLead: true });
  await supportTeamApi.removeTeamMember(id, 'u-1');
  expect(calls).toEqual([
    'POST {"code":"NET","name":"Đội Mạng"}',
    'PUT {"name":"Đội Mạng mới","isActive":false}',
    'ADD {"userId":"u-1","isLead":true}',
    'DELETE',
  ]);
});

it('reads, upserts, and deletes category routing rules and reads ticket categories', async () => {
  const teamId = '00000000-0000-0000-0000-0000000000a2';
  const rule = {
    categoryId: 'NET',
    supportTeamId: teamId,
    supportTeamName: 'Đội Mạng',
    supportTeamCode: 'NET',
    isActive: true,
    updatedAt: '2026-12-23T10:00:00Z',
  };
  const calls: string[] = [];
  server.use(
    http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([rule])),
    http.put('http://localhost/api/support-teams/routing-rules/NET', async ({ request }) => {
      calls.push(`PUT ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ ...rule, isActive: false });
    }),
    http.delete('http://localhost/api/support-teams/routing-rules/NET', () => {
      calls.push('DELETE NET');
      return new HttpResponse(null, { status: 204 });
    }),
    http.get('http://localhost/api/categories', () => HttpResponse.json([
      { code: 'NET', name: 'Mạng nội bộ', description: 'Wi-Fi, LAN', defaultPriority: 'Medium' },
    ])),
  );

  expect(await supportTeamApi.getRoutingRules()).toEqual([rule]);
  expect((await supportTeamApi.upsertRoutingRule('NET', { supportTeamId: teamId, isActive: false })).isActive).toBe(false);
  await supportTeamApi.deleteRoutingRule('NET');
  expect(await supportTeamApi.getTicketCategories()).toEqual([
    { code: 'NET', name: 'Mạng nội bộ', description: 'Wi-Fi, LAN', defaultPriority: 'Medium' },
  ]);
  expect(calls).toEqual([`PUT {"supportTeamId":"${teamId}","isActive":false}`, 'DELETE NET']);

  server.use(http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([{ categoryId: 'NET' }])));
  await expect(supportTeamApi.getRoutingRules()).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('preserves optional revision on teams and routing rules, rejects malformed revision, and sends expectedRevision', async () => {
  const id = '00000000-0000-0000-0000-0000000000a1';
  const team = { id, code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [], revision: 3 };
  const rule = {
    categoryId: 'NET',
    supportTeamId: id,
    supportTeamName: 'Đội Mạng',
    supportTeamCode: 'NET',
    isActive: true,
    updatedAt: '2026-12-23T10:00:00Z',
    revision: 5,
  };
  const calls: string[] = [];
  server.use(
    http.get('http://localhost/api/support-teams', () => HttpResponse.json([team])),
    http.put(`http://localhost/api/support-teams/${id}`, async ({ request }) => {
      calls.push(`PUT team ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ ...team, name: 'Đội Mạng 2', revision: 4 });
    }),
    http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([rule])),
    http.put('http://localhost/api/support-teams/routing-rules/NET', async ({ request }) => {
      calls.push(`PUT rule ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ ...rule, isActive: false, revision: 6 });
    }),
  );

  expect((await supportTeamApi.getSupportTeams())[0]?.revision).toBe(3);
  expect((await supportTeamApi.updateSupportTeam(id, { name: 'Đội Mạng 2', isActive: true, expectedRevision: 3 })).revision).toBe(4);
  expect((await supportTeamApi.getRoutingRules())[0]?.revision).toBe(5);
  expect((await supportTeamApi.upsertRoutingRule('NET', { supportTeamId: id, isActive: false, expectedRevision: 5 })).revision).toBe(6);
  expect(calls).toEqual([
    'PUT team {"name":"Đội Mạng 2","isActive":true,"expectedRevision":3}',
    `PUT rule {"supportTeamId":"${id}","isActive":false,"expectedRevision":5}`,
  ]);

  server.use(http.get('http://localhost/api/support-teams', () => HttpResponse.json([{ ...team, revision: 'bad' }])));
  await expect(supportTeamApi.getSupportTeams()).rejects.toMatchObject({ kind: 'invalid-response' });
  server.use(http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([{ ...rule, revision: 1.5 }])));
  await expect(supportTeamApi.getRoutingRules()).rejects.toMatchObject({ kind: 'invalid-response' });
});
