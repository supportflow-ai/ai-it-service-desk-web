import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';

export function useTicketAIAnalysis(ticketId: string, enabled = true) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: aiQueryKeys.ticketAnalysis(ticketId),
    queryFn: ({ signal }) => aiApi.getTicketTriage(ticketId, signal),
    enabled: enabled && !!ticketId,
    retry: false,
  });

  const reanalyze = useMutation({
    mutationFn: () => aiApi.triggerTicketAnalysis(ticketId),
    retry: false,
    onSuccess: (analysis) => {
      // The analyze response is the new analysis itself, so it replaces the cached one.
      queryClient.setQueryData(aiQueryKeys.ticketAnalysis(ticketId), analysis);
    },
  });

  return {
    ...query,
    reanalyze: reanalyze.mutate,
    isReanalyzing: reanalyze.isPending,
    reanalyzeError: reanalyze.error,
  };
}
