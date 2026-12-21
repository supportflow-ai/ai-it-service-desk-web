import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';
import type { TriageDecisionRequest, TriageDecisionResult } from '../model/ai.types';

/** Never retried. The ticket may have changed, so the host refetches it through `onDecided`. */
export function useTriageDecision(
  ticketId: string,
  onDecided?: () => void,
  sessionVersion?: number,
  isCurrentSession?: () => boolean,
  revision?: number | null,
) {
  const queryClient = useQueryClient();
  const queryKey = aiQueryKeys.ticketAnalysis(ticketId, sessionVersion, revision);
  const isActive = () => isCurrentSession?.() ?? true;

  return useMutation<TriageDecisionResult, Error, TriageDecisionRequest>({
    mutationFn: (request) => {
      if (!isActive()) throw new AppError('Đã hủy yêu cầu.', 'canceled');
      return aiApi.submitTriageDecision(ticketId, request);
    },
    retry: false,
    onSuccess: (result) => {
      if (!isActive()) return;
      if (result.appliedToTicket && onDecided) {
        void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
        onDecided();
        return;
      }
      void queryClient.invalidateQueries({ queryKey });
      onDecided?.();
    },
    onError: async (error) => {
      if (!isActive()) return;
      const normalized = normalizeError(error);
      // The ticket changed meanwhile: reload the analysis and the ticket so the next try uses the new revision.
      if (normalized.status === 409) {
        void queryClient.invalidateQueries({ queryKey });
        onDecided?.();
        return;
      }
      if (normalized.status === 403 || normalized.status === 404 || normalized.kind === 'invalid-response') {
        await queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData(queryKey, null);
      }
    },
  });
}
