import { normalizeError } from '@/shared/api/httpError';

export type TriageAction = 'decision' | 'reanalyze';

/**
 * A specific message for the two failures an agent can act on: a ticket changed meanwhile (409, only
 * for a decision) and an AI service that is down (503). Any other error returns null, so the caller
 * keeps the generic error state.
 */
export function triageErrorMessage(error: unknown, action: TriageAction): string | null {
  const { status } = normalizeError(error);
  if (status === 409 && action === 'decision') return 'Ticket vừa thay đổi nên gợi ý đã được tải lại. Hãy xem lại rồi quyết định.';
  if (status === 503) return 'Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.';
  return null;
}
