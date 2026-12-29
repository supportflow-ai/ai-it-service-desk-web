import { useQuery } from '@tanstack/react-query';
import { isStaff, useAuth } from '@/features/auth';
import { supportTeamApi } from '../api/supportTeamApi';
import { teamKeys } from '../api/supportTeamQueries';

/** The active support teams, with the names a ticket's `supportTeamId` stands for. Only fetched for staff: a requester would get 403. */
export function useSupportTeams() {
  const { sessionVersion, status, user } = useAuth();
  return useQuery({
    queryKey: teamKeys.supportTeams(sessionVersion),
    queryFn: ({ signal }) => supportTeamApi.getSupportTeams(signal),
    enabled: status === 'authenticated' && isStaff(user),
  });
}

export function useCategoryRoutingRules() {
  const { sessionVersion, status, user } = useAuth();
  return useQuery({
    queryKey: teamKeys.routingRules(sessionVersion),
    queryFn: ({ signal }) => supportTeamApi.getRoutingRules(signal),
    enabled: status === 'authenticated' && isStaff(user),
  });
}

export function useTicketCategories() {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: teamKeys.categories(sessionVersion),
    queryFn: ({ signal }) => supportTeamApi.getTicketCategories(signal),
    enabled: status === 'authenticated',
    staleTime: 5 * 60 * 1000,
  });
}
