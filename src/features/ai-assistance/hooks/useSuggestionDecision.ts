import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppError } from '@/shared/api/httpError';
import { aiQueryKeys } from '../api/aiQueries';
import type { SuggestionDecisionRequest } from '../model/ai.types';

export type DecisionHandler = (id: string, request: SuggestionDecisionRequest) => Promise<void>;

/** Never retried. `onDecided` lets the host refetch the ticket the decision may have changed. */
export function useSuggestionDecision(
  onDecision?: DecisionHandler,
  onDecided?: () => void,
  ticketId?: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: SuggestionDecisionRequest }) => {
      if (onDecision) return onDecision(id, request);
      throw new AppError('Chưa có thao tác duyệt riêng từng gợi ý.', 'unknown');
    },
    retry: false,
    onSuccess: () => {
      if (ticketId) {
        void queryClient.invalidateQueries({ queryKey: aiQueryKeys.ticketAnalysis(ticketId) });
      }
      onDecided?.();
    },
  });
}
