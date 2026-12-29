import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth';
import { accountApi } from '../api/accountApi';
import { accountKeys } from '../api/accountQueries';
import type {
  AvatarConfirmRequest,
  MfaCodePayload,
  MfaDisablePayload,
  SecurityAuditQuery,
  UpdateProfilePayload,
} from '../model/account.types';

export function useUpdateProfile() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => accountApi.updateProfile(payload),
    onSuccess: (nextUser) => updateUser(nextUser),
    retry: false,
  });
}

export function useUploadAvatar() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: async (file: File) => {
      const contentType = file.type.trim().toLowerCase();
      const grant = await accountApi.createAvatarUploadUrl({
        fileName: file.name,
        contentType,
        sizeBytes: file.size,
      });
      await accountApi.uploadAvatarToStorage(grant.uploadUrl, file, grant.requiredHeaders);
      const confirmPayload: AvatarConfirmRequest = {
        storageKey: grant.storageKey,
        contentType,
        sizeBytes: file.size,
      };
      return { grant, confirmPayload, user: await accountApi.confirmAvatarUpload(confirmPayload) };
    },
    onSuccess: ({ user }) => updateUser(user),
    retry: false,
  });
}

export function useDeleteAvatar() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: () => accountApi.deleteAvatar(),
    onSuccess: (nextUser) => updateUser(nextUser),
    retry: false,
  });
}

export function useMfaActions() {
  const { user, updateUser, sessionVersion } = useAuth();
  const queryClient = useQueryClient();

  // MFA responses carry secrets and recovery codes: keep them out of the mutation cache (gcTime 0)
  // and let the caller reset each mutation as soon as the result has been consumed.
  const setup = useMutation({
    mutationFn: () => accountApi.setupMfa(),
    retry: false,
    gcTime: 0,
  });

  const enable = useMutation({
    mutationFn: (payload: MfaCodePayload) => accountApi.enableMfa(payload),
    onSuccess: () => {
      if (user) updateUser({ ...user, mfaEnabled: true });
      void queryClient.invalidateQueries({ queryKey: accountKeys.all(sessionVersion) });
    },
    retry: false,
    gcTime: 0,
  });

  const disable = useMutation({
    mutationFn: (payload: MfaDisablePayload) => accountApi.disableMfa(payload),
    onSuccess: () => {
      if (user) updateUser({ ...user, mfaEnabled: false });
      void queryClient.invalidateQueries({ queryKey: accountKeys.all(sessionVersion) });
    },
    retry: false,
    gcTime: 0,
  });

  const regenerate = useMutation({
    mutationFn: (payload: MfaCodePayload) => accountApi.regenerateRecoveryCodes(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accountKeys.all(sessionVersion) });
    },
    retry: false,
    gcTime: 0,
  });

  return { setup, enable, disable, regenerate };
}

export function useSessions(enabled = true) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: accountKeys.sessions(sessionVersion),
    queryFn: ({ signal }) => accountApi.listSessions(signal),
    enabled: status === 'authenticated' && enabled,
    retry: false,
  });
}

export function useRevokeSession() {
  const { sessionVersion, logout } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId }: { sessionId: string; isCurrent: boolean }) => {
      await accountApi.revokeSession(sessionId);
    },
    onSuccess: (_data, variables) => {
      if (variables.isCurrent) {
        void logout();
      } else {
        void queryClient.invalidateQueries({ queryKey: accountKeys.sessions(sessionVersion) });
      }
    },
    retry: false,
  });
}

export function useRevokeOtherSessions() {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => accountApi.revokeOtherSessions(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accountKeys.sessions(sessionVersion) });
    },
    retry: false,
  });
}

export function useOwnSecurityEvents(query: SecurityAuditQuery, enabled = true) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: accountKeys.securityEvents(sessionVersion, query),
    queryFn: ({ signal }) => accountApi.getOwnSecurityEvents(query, signal),
    enabled: status === 'authenticated' && enabled,
    retry: false,
  });
}
