import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../api/userApi';
import { userKeys } from '../api/userQueries';
import type { Role } from '@/features/auth';
import { useAuth, isStaff } from '@/features/auth';
import type {
  AssignRolesPayload,
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
  UpdateUserStatusPayload,
} from '../model/user.types';
import { useMemo } from 'react';

export function useUsers(role?: Role) {
  const { sessionVersion, status, user } = useAuth();
  return useQuery({
    queryKey: userKeys.users(sessionVersion, role),
    queryFn: ({ signal }) => userApi.getUsers(role, signal),
    enabled: status === 'authenticated' && isStaff(user),
  });
}

export function useDepartments() {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: userKeys.departments(sessionVersion),
    queryFn: ({ signal }) => userApi.getDepartments(signal),
    enabled: status === 'authenticated',
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminUsers(page: number, role?: Role, query?: string) {
  const { sessionVersion, status, user } = useAuth();
  const normalizedQuery = query?.trim() || '';
  return useQuery({
    queryKey: ['auth', 'users', sessionVersion, 'admin-page', page, role ?? 'all', normalizedQuery],
    queryFn: ({ signal }) => userApi.getAdminUsers(page, role, signal, normalizedQuery || undefined),
    enabled: status === 'authenticated' && !!user?.roles.includes('Admin'),
  });
}

export function useAssignRoles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: AssignRolesPayload }) =>
      userApi.assignRoles(userId, payload),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users'] });
    },
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdateUserStatusPayload }) =>
      userApi.updateUserStatus(userId, payload),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users'] });
    },
  });
}

export function useUnlockUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => userApi.unlockUser(userId),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users'] });
    },
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateDepartmentPayload) => userApi.createDepartment(payload),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth', 'departments'] });
    },
  });
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDepartmentPayload }) =>
      userApi.updateDepartment(id, payload),
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['auth', 'departments'] });
    },
  });
}

/** Agents a ticket can be assigned to. Only fetched for staff: a requester would get 403. */
export function useAgentDirectory() {
  return useUsers('Agent');
}

/**
 * Agents and Admins, to put a name to whoever holds a ticket: an Admin can take one too (claim).
 * Only fetched for staff, since a requester would get 403. Not the list to assign from: that is
 * `useAgentDirectory`. The agents are shared with it; a failed Admin lookup leaves the agents usable.
 */
export function useStaffDirectory() {
  const agents = useAgentDirectory();
  const admins = useUsers('Admin');
  const data = useMemo(() => {
    if (!agents.data) return undefined;
    // Someone with both roles is listed twice but is one person.
    return [...new Map([...agents.data, ...(admins.data ?? [])].map((entry) => [entry.userId, entry])).values()];
  }, [agents.data, admins.data]);
  return { data, isPending: agents.isPending, error: agents.error };
}
