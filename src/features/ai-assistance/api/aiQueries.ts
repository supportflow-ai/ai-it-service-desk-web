/** Normalizes role names into a deterministic, PII-free, token-free cache partition string. */
export function normalizeRoleScope(roles?: readonly string[] | null): string | null {
  if (!roles || roles.length === 0) return null;
  const normalized = [...new Set(roles.map((role) => role.trim()).filter(Boolean))].sort();
  return normalized.length > 0 ? normalized.join(',') : null;
}

export const aiQueryKeys = {
  all: ['ai-assistance'] as const,
  ticketAnalysis: (ticketId: string, sessionVersion?: number, revision?: number | null) => [...aiQueryKeys.all, 'tickets', ticketId, 'analysis', sessionVersion, revision] as const,
  ticketRagSuggestions: (
    ticketId: string,
    sessionVersion?: number,
    revision?: number | null,
    roleScope?: string | null,
  ) => [...aiQueryKeys.all, 'tickets', ticketId, 'rag-suggestions', sessionVersion, revision ?? null, roleScope ?? null] as const,
  classifyDraft: (session: number, form: string, version: number) => [...aiQueryKeys.all, 'draft', session, form, version] as const,
};
