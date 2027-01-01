export const aiQueryKeys = {
  all: ['ai-assistance'] as const,
  ticketAnalysis: (ticketId: string, sessionVersion?: number, revision?: number | null) => [...aiQueryKeys.all, 'tickets', ticketId, 'analysis', sessionVersion, revision] as const,
  classifyDraft: (session: number, form: string, version: number, profile: string) => [...aiQueryKeys.all, 'draft', session, form, version, profile] as const,
};
