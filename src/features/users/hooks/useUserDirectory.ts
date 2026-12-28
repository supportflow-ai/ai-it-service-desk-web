import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../api/userApi';
import { userKeys } from '../api/userQueries';
import type { Role } from '@/features/auth';
import { useAuth, isStaff, sessionStore } from '@/features/auth';
import { AppError, visibleData } from '@/shared/api/httpError';
import type {
  AssignRolesPayload,
  CreateAdminUserPayload,
  CreateDepartmentPayload,
  UpdateDepartmentPayload,
  UpdateUserDepartmentPayload,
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

export function useAdminUsers(page: number, role?: Role, query?: string, departmentId?: string) {
  const { sessionVersion, status, user } = useAuth();
  const normalizedQuery = query?.trim() || '';
  const normalizedDepartmentId = departmentId?.trim() || '';
  return useQuery({
    queryKey: ['auth', 'users', sessionVersion, 'admin-page', page, role ?? 'all', normalizedQuery, normalizedDepartmentId],
    queryFn: ({ signal }) => userApi.getAdminUsers(
      page,
      role,
      signal,
      normalizedQuery || undefined,
      normalizedDepartmentId || undefined,
    ),
    enabled: status === 'authenticated' && !!user?.roles.includes('Admin'),
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async (payload: CreateAdminUserPayload) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.createAdminUser(payload);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users', sessionVersion] });
    },
  });
}

export function useUpdateUserDepartment() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async ({ userId, payload }: { userId: string; payload: UpdateUserDepartmentPayload }) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.updateUserDepartment(userId, payload);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users', sessionVersion] });
    },
  });
}

export function useAssignRoles() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async ({ userId, payload }: { userId: string; payload: AssignRolesPayload }) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.assignRoles(userId, payload);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users', sessionVersion] });
    },
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async ({ userId, payload }: { userId: string; payload: UpdateUserStatusPayload }) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.updateUserStatus(userId, payload);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users', sessionVersion] });
    },
  });
}

export function useUnlockUser() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async (userId: string) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.unlockUser(userId);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'users', sessionVersion] });
    },
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async (payload: CreateDepartmentPayload) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.createDepartment(payload);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'departments', sessionVersion] });
    },
  });
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient();
  const { sessionVersion } = useAuth();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateDepartmentPayload }) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await userApi.updateDepartment(id, payload);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      await queryClient.invalidateQueries({ queryKey: ['auth', 'departments', sessionVersion] });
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
    const agentsData = visibleData(agents.data, agents.error);
    if (!agentsData) return undefined;
    const adminsData = visibleData(admins.data, admins.error);
    // Someone with both roles is listed twice but is one person.
    return [...new Map([...agentsData, ...(adminsData ?? [])].map((entry) => [entry.userId, entry])).values()];
  }, [agents.data, agents.error, admins.data, admins.error]);
  return { data, isPending: agents.isPending, error: agents.error };
}
