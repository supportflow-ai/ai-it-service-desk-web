import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';
import type { TicketTriageAnalysis, TriageDecisionRequest } from '../model/ai.types';

export function useTicketAIAnalysis(ticketId: string, enabled: boolean, sessionVersion: number | undefined,
  onTicketChanged: () => void, isCurrentSession?: () => boolean) {
  const queryClient = useQueryClient();
  const queryKey = aiQueryKeys.ticketAnalysis(ticketId, sessionVersion);
  const active = useRef(true);
  const accessEpoch = useRef(0);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const isActive = () => active.current && (isCurrentSession?.() ?? true);
  const clearRestricted = (error: unknown) => {
    if (!isActive()) return;
    const normalized = normalizeError(error);
    // A 200 requester projection or malformed payload cannot keep an older staff projection visible.
    if (normalized.status === 403 || normalized.status === 404 || normalized.kind === 'invalid-response') {
      accessEpoch.current++;
      queryClient.setQueryData(queryKey, null);
    }
  };
  const mutationFailed = async (error: unknown) => {
    if (!isActive()) return;
    await queryClient.cancelQueries({ queryKey });
    clearRestricted(error);
  };

  const query = useQuery<TicketTriageAnalysis | null>({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!isActive()) throw new AppError('Đã hủy yêu cầu.', 'canceled');
      try { return await aiApi.getTicketAIAnalysis(ticketId, signal); }
      catch (error) { clearRestricted(error); throw error; }
    },
    enabled: enabled && !!ticketId && sessionVersion !== undefined && (isCurrentSession?.() ?? true),
    retry: false,
  });

  const reanalyze = useMutation({
    onMutate: () => accessEpoch.current,
    mutationFn: () => {
      if (!isActive() || !enabled || sessionVersion === undefined) throw new AppError('Đã hủy yêu cầu.', 'canceled');
      return aiApi.triggerTicketAnalysis(ticketId);
    },
    retry: false,
    onSuccess: async (result, _variables, epoch) => {
      if (!isActive() || epoch !== accessEpoch.current) return;
      await queryClient.cancelQueries({ queryKey });
      if (isActive() && epoch === accessEpoch.current) queryClient.setQueryData(queryKey, result);
    },
    onError: mutationFailed,
  });

  const decision = useMutation({
    onMutate: () => accessEpoch.current,
    mutationFn: (request: TriageDecisionRequest) => {
      if (!isActive() || !enabled || sessionVersion === undefined) throw new AppError('Đã hủy yêu cầu.', 'canceled');
      return aiApi.submitTriageDecision(ticketId, request);
    },
    retry: false,
    onSuccess: (_result, _variables, epoch) => {
      if (!isActive() || epoch !== accessEpoch.current) return;
      void queryClient.invalidateQueries({ queryKey });
      onTicketChanged();
    },
    onError: mutationFailed,
  });

  return { ...query, reanalyze, decision };
}
