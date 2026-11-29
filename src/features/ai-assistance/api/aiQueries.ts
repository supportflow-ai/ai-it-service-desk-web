export const aiQueryKeys = {
  all: ['ai-assistance'] as const,
  ticketAnalysis: (ticketId: string, sessionVersion?: number) => [...aiQueryKeys.all, 'tickets', ticketId, 'analysis', sessionVersion] as const,
};
