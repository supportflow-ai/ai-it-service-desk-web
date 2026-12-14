import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionStore, useAuth } from '@/features/auth';
import { AppError } from '@/shared/api/httpError';
import { supportTeamApi } from '../api/supportTeamApi';
import { teamKeys } from '../api/supportTeamQueries';
import type { AddTeamMemberPayload, CreateSupportTeamPayload, UpdateSupportTeamPayload } from '../model/team.types';

/**
 * The one write path for support teams: never retried, a response from an ended session is
 * discarded, and the team list is refreshed afterwards (also after a failure) so it shows what
 * the server holds.
 */
function useSupportTeamWrite<TResult, TVariables>(action: string, write: (variables: TVariables) => Promise<TResult>) {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...teamKeys.supportTeams(sessionVersion), 'write', action],
    mutationFn: async (variables: TVariables) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      const result = await write(variables);
      if (sessionStore.getSnapshot().version !== sessionVersion) throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      return result;
    },
    retry: false,
    onSettled: () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      return queryClient.invalidateQueries({ queryKey: teamKeys.supportTeams(sessionVersion) });
    },
  });
}

export function useCreateSupportTeam() {
  return useSupportTeamWrite('create', (payload: CreateSupportTeamPayload) => supportTeamApi.createSupportTeam(payload));
}

export function useUpdateSupportTeam() {
  return useSupportTeamWrite('update', ({ teamId, payload }: { teamId: string; payload: UpdateSupportTeamPayload }) =>
    supportTeamApi.updateSupportTeam(teamId, payload));
}

export function useAddTeamMember() {
  return useSupportTeamWrite('add-member', ({ teamId, payload }: { teamId: string; payload: AddTeamMemberPayload }) =>
    supportTeamApi.addTeamMember(teamId, payload));
}

export function useRemoveTeamMember() {
  return useSupportTeamWrite('remove-member', ({ teamId, userId }: { teamId: string; userId: string }) =>
    supportTeamApi.removeTeamMember(teamId, userId));
}
