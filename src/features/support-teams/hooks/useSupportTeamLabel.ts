import { useQuery } from '@tanstack/react-query';
import { isStaff, useAuth } from '@/features/auth';
import { supportTeamApi } from '../api/supportTeamApi';
import { teamKeys } from '../api/supportTeamQueries';
import { findSupportTeam, TRIAGE_TEAM_NAME } from '../model/supportTeams';
import { useSupportTeams } from './useSupportTeams';

/**
 * The name of the team holding a ticket. The active-teams list is tried first; a team missing from it
 * (deactivated) is read with GET /support-teams/{id}. No team means the triage queue.
 */
export function useSupportTeamLabel(teamId: string | null | undefined) {
  const { sessionVersion, status, user } = useAuth();
  const teams = useSupportTeams();
  const listed = findSupportTeam(teams.data, teamId);
  const fallback = useQuery({
    queryKey: teamKeys.supportTeam(sessionVersion, teamId ?? ''),
    queryFn: ({ signal }) => supportTeamApi.getSupportTeam(teamId as string, signal),
    enabled: status === 'authenticated' && isStaff(user) && !!teamId && teams.isSuccess && !listed,
  });
  if (!teamId) return TRIAGE_TEAM_NAME;
  if (listed) return listed.name;
  if (fallback.data) return fallback.data.isActive ? fallback.data.name : `${fallback.data.name} (đã vô hiệu hóa)`;
  return teams.isLoading || fallback.isLoading ? 'Đang tải…' : 'Không xác định';
}
