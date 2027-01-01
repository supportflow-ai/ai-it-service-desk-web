import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';
import type { AiClassifierProfile } from '../model/ai.types';

export function useTicketAIAnalysis(
  ticketId: string,
  enabled = true,
  sessionVersion?: number,
  isCurrentSession?: () => boolean,
  revision?: number | null,
  classifierProfile: AiClassifierProfile = 'rule',
) {
  const queryClient = useQueryClient();
  const queryKey = aiQueryKeys.ticketAnalysis(ticketId, sessionVersion, revision);
  const active = useRef(true);
  const accessEpoch = useRef(0);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const isActive = () => active.current && (isCurrentSession?.() ?? true);

  const clearRestricted = (error: unknown) => {
    if (!isActive()) return;
    const normalized = normalizeError(error);
    if (normalized.status === 403 || normalized.status === 404 || normalized.kind === 'invalid-response') {
      accessEpoch.current++;
      queryClient.setQueryData(queryKey, null);
    }
  };

  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!isActive()) throw new AppError('Đã hủy yêu cầu.', 'canceled');
      try {
        return await aiApi.getTicketTriage(ticketId, signal);
      } catch (error) {
        clearRestricted(error);
        throw error;
      }
    },
    enabled: enabled && !!ticketId && (isCurrentSession?.() ?? true),
    retry: false,
  });

  const reanalyze = useMutation({
    onMutate: () => accessEpoch.current,
    mutationFn: () => {
      if (!isActive() || !enabled) throw new AppError('Đã hủy yêu cầu.', 'canceled');
      return aiApi.triggerTicketAnalysis(ticketId, undefined, classifierProfile);
    },
    retry: false,
    onSuccess: async (analysis, _variables, epoch) => {
      if (!isActive() || epoch !== accessEpoch.current) return;
      await queryClient.cancelQueries({ queryKey });
      if (isActive() && epoch === accessEpoch.current) {
        queryClient.setQueryData(queryKey, analysis);
      }
    },
    onError: async (error) => {
      if (!isActive()) return;
      await queryClient.cancelQueries({ queryKey });
      clearRestricted(error);
    },
  });

  return {
    ...query,
    reanalyze: reanalyze.mutate,
    isReanalyzing: reanalyze.isPending,
    reanalyzeError: reanalyze.error,
  };
}
