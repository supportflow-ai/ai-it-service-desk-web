import { proof } from '../../../../tests/proof';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { sessionStore } from '@/features/auth';
import { buildUser } from '../../../../tests/builders/userBuilder';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import {
  useAgentDirectory,
  useAssignRoles,
  useCreateAdminUser,
  useStaffDirectory,
  useUpdateUserDepartment,
  useUsers,
} from './useUserDirectory';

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

function createDeferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

it('ignores useCreateAdminUser completion and skips invalidation when sessionVersion changes mid-flight', async () => {
  const gate = createDeferred();
  let requestStarted = false;
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json(buildUser({ roles: ['Admin'] }))),
    http.post('http://localhost/api/admin/users', async () => {
      requestStarted = true;
      await gate.promise;
      return HttpResponse.json({
        userId: 'u-new',
        email: 'new@example.com',
        fullName: 'New User',
        roles: ['Requester'],
        departmentId: null,
        inviteQueued: true,
      });
    }),
  );

  const { Wrapper, queryClient } = createTestWrapper();
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const { result } = renderHook(() => useCreateAdminUser(), { wrapper: Wrapper });

  let settledError: unknown;
  let pending!: Promise<unknown>;
  act(() => {
    pending = result.current.mutateAsync({
      email: 'new@example.com',
      fullName: 'New User',
      roles: ['Requester'],
      sendInvite: true,
    }).catch((err: unknown) => {
      settledError = err;
    });
  });

  await waitFor(() => expect(requestStarted).toBe(true));

  act(() => {
    sessionStore.setToken(proof('D'));
  });
  gate.resolve();
  await act(async () => {
    await pending;
  });

  expect(settledError).toMatchObject({ kind: 'canceled' });
  expect(invalidateSpy).not.toHaveBeenCalled();
});

it('ignores useUpdateUserDepartment completion and skips invalidation when sessionVersion changes mid-flight', async () => {
  const gate = createDeferred();
  let requestStarted = false;
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json(buildUser({ roles: ['Admin'] }))),
    http.put('http://localhost/api/users/u-1/department', async () => {
      requestStarted = true;
      await gate.promise;
      return new HttpResponse(null, { status: 204 });
    }),
  );

  const { Wrapper, queryClient } = createTestWrapper();
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const { result } = renderHook(() => useUpdateUserDepartment(), { wrapper: Wrapper });

  let settledError: unknown;
  let pending!: Promise<unknown>;
  act(() => {
    pending = result.current.mutateAsync({
      userId: 'u-1',
      payload: { departmentId: 'dept-1' },
    }).catch((err: unknown) => {
      settledError = err;
    });
  });

  await waitFor(() => expect(requestStarted).toBe(true));

  act(() => {
    sessionStore.setToken(proof('D'));
  });
  gate.resolve();
  await act(async () => {
    await pending;
  });

  expect(settledError).toMatchObject({ kind: 'canceled' });
  expect(invalidateSpy).not.toHaveBeenCalled();
});
