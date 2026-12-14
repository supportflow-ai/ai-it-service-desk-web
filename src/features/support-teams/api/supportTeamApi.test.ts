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
