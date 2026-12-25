export const teamKeys = {
  supportTeams: (version: number) => ['tickets', version, 'support-teams'] as const,
  supportTeam: (version: number, id: string) => ['tickets', version, 'support-teams', id] as const,
  routingRules: (version: number) => ['tickets', version, 'support-teams', 'routing-rules'] as const,
  categories: (version: number) => ['tickets', version, 'categories'] as const,
};
