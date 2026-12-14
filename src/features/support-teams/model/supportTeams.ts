import type { SupportTeamDto } from './team.types';

export const TRIAGE_TEAM_NAME = 'Hàng đợi phân loại chung (Triage)';

export function findSupportTeam(teams: readonly SupportTeamDto[] | undefined, teamId: string | null | undefined) {
  if (!teams || !teamId) return undefined;
  return teams.find((team) => team.id === teamId);
}

/** The name of the team holding a ticket. No team means the default triage queue; the backend sends the id only. */
export function supportTeamLabel(teams: readonly SupportTeamDto[] | undefined, teamId: string | null | undefined, loading: boolean) {
  if (!teamId) return TRIAGE_TEAM_NAME;
  return findSupportTeam(teams, teamId)?.name ?? (loading ? 'Đang tải…' : 'Không xác định');
}
