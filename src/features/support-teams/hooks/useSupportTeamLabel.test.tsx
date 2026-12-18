import { proof } from '../../../../tests/proof';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { TRIAGE_TEAM_NAME } from '../model/supportTeams';
import { useSupportTeamLabel } from './useSupportTeamLabel';

const L1 = '00000000-0000-0000-0000-0000000000a1';
const OLD = '00000000-0000-0000-0000-0000000000b9';
const listedTeams = [
  { id: L1, code: 'L1', name: 'IT Helpdesk Cấp 1', isTriageQueue: false, isActive: true, members: [] },
];
const deactivated = { id: OLD, code: 'OLD', name: 'Đội Cũ', isTriageQueue: false, isActive: false, members: [] };

function renderLabel(teamId: string | null | undefined, fallbackStatus = 200) {
  sessionStore.setToken(proof('C'));
  const calls: string[] = [];
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Agent'] })),
    http.get('http://localhost/api/support-teams', () => HttpResponse.json(listedTeams)),
    http.get('http://localhost/api/support-teams/:id', ({ params }) => {
      calls.push(String(params.id));
      return fallbackStatus === 200
        ? HttpResponse.json(deactivated)
        : HttpResponse.json({ error: 'Không tìm thấy' }, { status: fallbackStatus });
    }),
  );
  const { Wrapper } = createTestWrapper();
  const view = renderHook(() => useSupportTeamLabel(teamId), { wrapper: Wrapper });
  return { ...view, calls };
}

describe('useSupportTeamLabel', () => {
  it('returns the triage queue name when the ticket has no team', async () => {
    const { result, calls } = renderLabel(null);
    expect(result.current).toBe(TRIAGE_TEAM_NAME);
    expect(calls).toEqual([]);
  });

  it('uses the active team list and does not call the by-id endpoint', async () => {
    const { result, calls } = renderLabel(L1);
    await waitFor(() => expect(result.current).toBe('IT Helpdesk Cấp 1'));
    expect(calls).toEqual([]);
  });

  it('falls back to GET /support-teams/{id} for a deactivated team and marks it', async () => {
    const { result, calls } = renderLabel(OLD);
    await waitFor(() => expect(result.current).toBe('Đội Cũ (đã vô hiệu hóa)'));
    expect(calls).toEqual([OLD]);
  });

  it('says the team is unknown when the fallback fails', async () => {
    const { result } = renderLabel(OLD, 404);
    await waitFor(() => expect(result.current).toBe('Không xác định'), { timeout: 5000 });
  });
});
