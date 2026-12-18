import { proof } from '../../../../tests/proof';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { sessionStore } from '@/features/auth';
import { buildUser } from '../../../../tests/builders/userBuilder';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import { useAgentDirectory, useAssignRoles, useStaffDirectory, useUsers } from './useUserDirectory';

it('refreshes both assignment and administration directories after a role change', async () => {
  const agent = { userId: 'a', fullName: 'An' };
  let promoted = false;
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json(buildUser({ roles: ['Admin'] }))),
    http.get('http://localhost/api/users', ({ request }) => {
      const role = new URL(request.url).searchParams.get('role');
      return HttpResponse.json(role === (promoted ? 'Admin' : 'Agent') ? [agent] : []);
    }),
    http.put('http://localhost/api/users/a/roles', () => {
      promoted = true;
      return HttpResponse.json({ message: 'OK' });
    }),
  );
  const { Wrapper } = createTestWrapper();
  const { result } = renderHook(() => ({
    admins: useUsers('Admin'),
    agents: useAgentDirectory(),
    staff: useStaffDirectory(),
    assign: useAssignRoles(),
  }), { wrapper: Wrapper });
  await waitFor(() => {
    expect(result.current.agents.data).toEqual([agent]);
    expect(result.current.admins.data).toEqual([]);
  });
  await act(async () => {
    await result.current.assign.mutateAsync({ userId: agent.userId, payload: { roles: ['Admin'], expectedVersion: 'v1' } });
  });
  await waitFor(() => {
    expect(result.current.agents.data).toEqual([]);
    expect(result.current.admins.data).toEqual([agent]);
    expect(result.current.staff.data).toEqual([agent]);
  });
});
