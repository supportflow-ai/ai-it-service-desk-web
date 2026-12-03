import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionStore, useAuth } from '@/features/auth';
import { AppError } from '@/shared/api/httpError';
import { ticketApi } from '../api/ticketApi';
import { ticketKeys } from '../api/ticketQueries';
import type { AddTeamMemberPayload, CreateSupportTeamPayload, UpdateSupportTeamPayload } from '../model/ticket.types';

/**
 * The one write path for support teams: never retried, a response from an ended session is
 * discarded, and the team list is refreshed afterwards (also after a failure) so it shows what
 * the server holds.
 */
function useSupportTeamWrite<TResult, TVariables>(action: string, write: (variables: TVariables) => Promise<TResult>) {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...ticketKeys.supportTeams(sessionVersion), 'write', action],
    mutationFn: async (variables: TVariables) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      const result = await write(variables);
      if (sessionStore.getSnapshot().version !== sessionVersion) throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      return result;
    },
    retry: false,
    onSettled: () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return;
      return queryClient.invalidateQueries({ queryKey: ticketKeys.supportTeams(sessionVersion) });
    },
  });
}

export function useCreateSupportTeam() {
  return useSupportTeamWrite('create', (payload: CreateSupportTeamPayload) => ticketApi.createSupportTeam(payload));
}

export function useUpdateSupportTeam() {
  return useSupportTeamWrite('update', ({ teamId, payload }: { teamId: string; payload: UpdateSupportTeamPayload }) =>
    ticketApi.updateSupportTeam(teamId, payload));
}

export function useAddTeamMember() {
  return useSupportTeamWrite('add-member', ({ teamId, payload }: { teamId: string; payload: AddTeamMemberPayload }) =>
    ticketApi.addTeamMember(teamId, payload));
}

export function useRemoveTeamMember() {
  return useSupportTeamWrite('remove-member', ({ teamId, userId }: { teamId: string; userId: string }) =>
    ticketApi.removeTeamMember(teamId, userId));
}
