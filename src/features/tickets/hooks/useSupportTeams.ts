import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth';
import { ticketApi } from '../api/ticketApi';
import { ticketKeys } from '../api/ticketQueries';
import { canOpenWorkspace } from '../model/ticketPermissions';

/** The active support teams, with the names a ticket's `supportTeamId` stands for. Only fetched for staff: a requester would get 403. */
export function useSupportTeams() {
  const { sessionVersion, status, user } = useAuth();
  return useQuery({
    queryKey: ticketKeys.supportTeams(sessionVersion),
    queryFn: ({ signal }) => ticketApi.getSupportTeams(signal),
    enabled: status === 'authenticated' && canOpenWorkspace(user),
  });
}
