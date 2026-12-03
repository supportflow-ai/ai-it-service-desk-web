import { useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';
import type { TriageDecisionRequest, TriageDecisionResult } from '../model/ai.types';

/** Never retried. The ticket may have changed, so the host refetches it through `onDecided`. */
export function useTriageDecision(ticketId: string, onDecided?: () => void) {
  const queryClient = useQueryClient();

  return useMutation<TriageDecisionResult, Error, TriageDecisionRequest>({
    mutationFn: (request) => aiApi.submitTriageDecision(ticketId, request),
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: aiQueryKeys.ticketAnalysis(ticketId) });
      onDecided?.();
    },
  });
}
