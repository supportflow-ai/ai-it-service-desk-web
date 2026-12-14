export const teamKeys = {
  supportTeams: (version: number) => ['tickets', version, 'support-teams'] as const,
  supportTeam: (version: number, id: string) => ['tickets', version, 'support-teams', id] as const,
};
