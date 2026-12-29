import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppError, normalizeError, shouldRetryQuery } from '@/shared/api/httpError';
import { aiApi } from '../api/aiApi';
import { isUuid } from '../api/aiContract';
import { aiQueryKeys, normalizeRoleScope } from '../api/aiQueries';
import type { RagClientState, RagSuggestionView } from '../model/rag.types';

export interface UseTicketRagSuggestionsOptions {
  ticketId: string;
  /** Caller-side authorization/feature gate (Agent/Admin only). Defaults to false. */
  enabled?: boolean;
  /** Monotonic session version from auth context (never a token or secret). */
  sessionVersion: number;
  /** Optional ticket revision from the workspace read so stale revisions do not reuse old suggestions. */
  revision?: number | null;
  /** Optional role names used only to isolate cache entries when roles change within the same session version. */
  roles?: readonly string[] | null;
  /** Returns false once the caller's session has changed, expired, or logged out. */
  isCurrentSession?: () => boolean;
}

const ragClientMessages = {
  unauthorized: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
  forbidden: 'Bạn không có quyền xem gợi ý tri thức cho ticket này.',
  notFound: 'Không tìm thấy ticket để tải gợi ý tri thức.',
  invalidTicketId: 'Mã ticket không hợp lệ.',
  invalidResponse: 'Phản hồi gợi ý tri thức không đúng định dạng.',
  timeout: 'AI phản hồi quá thời gian cho phép.',
  network: 'Không thể kết nối tới dịch vụ gợi ý tri thức.',
  unavailable: 'Dịch vụ AI tạm thời không khả dụng.',
  rateLimited: 'Bạn thao tác quá nhanh. Vui lòng đợi một lúc rồi thử lại.',
} as const;

/** Finite retry policy: at most 1 retry on transient network/500/502/503 without Retry-After. */
export function shouldRetryRagQuery(failureCount: number, error: unknown): boolean {
  const normalized = normalizeError(error);
  if (normalized.code === 'timeout' || normalized.status === 504) return false;
  return shouldRetryQuery(failureCount, normalized);
}

/** Pure mapping from query status/data/error into explicit, provider-error-free client state. */
export function toRagClientState(params: {
  enabled: boolean;
  ticketId: string;
  isFetching: boolean;
  data: RagSuggestionView | null | undefined;
  error: unknown;
}): RagClientState {
  if (!params.enabled || !params.ticketId) return { kind: 'disabled' };
  if (!isUuid(params.ticketId)) {
    return {
      kind: 'error',
      errorKind: 'invalid-ticket-id',
      canRetry: false,
      message: ragClientMessages.invalidTicketId,
    };
  }
  if (params.isFetching) return { kind: 'loading' };
  if (params.error) {
    const normalized = normalizeError(params.error);
    if (normalized.kind === 'canceled') return { kind: 'disabled' };
    if (normalized.code === 'invalid-ticket-id') {
      return { kind: 'error', errorKind: 'invalid-ticket-id', canRetry: false, message: ragClientMessages.invalidTicketId };
    }
    if (normalized.kind === 'invalid-response') {
      return { kind: 'error', errorKind: 'invalid-response', canRetry: false, message: ragClientMessages.invalidResponse };
    }
    if (normalized.code === 'timeout' || normalized.status === 504) {
      return { kind: 'error', errorKind: 'timeout', canRetry: true, message: ragClientMessages.timeout };
    }
    if (normalized.kind === 'network') {
      return { kind: 'error', errorKind: 'network', canRetry: true, message: ragClientMessages.network };
    }
    if (normalized.status === 401) {
      return { kind: 'unauthorized', canRetry: false, message: ragClientMessages.unauthorized };
    }
    if (normalized.status === 403) {
      return { kind: 'forbidden', canRetry: false, message: ragClientMessages.forbidden };
    }
    if (normalized.status === 404) {
      return { kind: 'not-found', canRetry: false, message: ragClientMessages.notFound };
    }
    if (normalized.status === 429) {
      return {
        kind: 'error',
        errorKind: 'unavailable',
        canRetry: normalized.retryAfterSeconds === undefined,
        message: ragClientMessages.rateLimited,
      };
    }
    return {
      kind: 'error',
      errorKind: 'unavailable',
      canRetry: normalized.retryAfterSeconds === undefined,
      message: ragClientMessages.unavailable,
    };
  }

  const view = params.data ?? null;
  if (!view) return { kind: 'disabled' };
  if (view.outcome === 'NoEvidence') {
    return { kind: 'no-evidence', reason: 'abstained', generatedAt: view.generatedAt };
  }
  if (view.outcome === 'Timeout') {
    return { kind: 'error', errorKind: 'timeout', canRetry: true, message: ragClientMessages.timeout };
  }
  if (view.outcome === 'Unavailable') {
    return { kind: 'error', errorKind: 'unavailable', canRetry: true, message: ragClientMessages.unavailable };
  }
  const answer = view.answer?.trim() ?? '';
  if (answer === '' || view.citations.length === 0) {
    return { kind: 'no-evidence', reason: 'uncited', generatedAt: view.generatedAt };
  }
  return { kind: 'answer', view, answer, citations: view.citations };
}

function isRestrictedOrMalformed(error: unknown): boolean {
  const normalized = normalizeError(error);
  return (
    normalized.status === 401
    || normalized.status === 403
    || normalized.status === 404
    || normalized.kind === 'invalid-response'
  );
}

/**
 * Typed query hook for GET /api/tickets/{id}/rag-suggestions (`GetTicketRagSuggestions`).
 * Enforces UUID check, safe session/revision/role query-key scoping, AbortSignal forwarding,
 * late-result rejection on ticket/session/role change, cache clearing on 401/403/404/invalid-response,
 * and finite retry behavior.
 */
export function useTicketRagSuggestions({
  ticketId,
  enabled = false,
  sessionVersion,
  revision = null,
  roles = null,
  isCurrentSession,
}: UseTicketRagSuggestionsOptions) {
  const queryClient = useQueryClient();
  const roleScope = useMemo(() => normalizeRoleScope(roles), [roles]);
  const queryKey = useMemo(
    () => aiQueryKeys.ticketRagSuggestions(ticketId, sessionVersion, revision, roleScope),
    [ticketId, sessionVersion, revision, roleScope],
  );
  const keySignature = `${ticketId}|${sessionVersion}|${revision ?? ''}|${roleScope ?? ''}`;
  const validTicketId = isUuid(ticketId);
  const sessionActive = isCurrentSession?.() ?? true;
  const canFetch = enabled && validTicketId && sessionActive;

  const activeRef = useRef(true);
  const latestKeySignatureRef = useRef(keySignature);
  const previousRef = useRef<{ signature: string; queryKey: readonly unknown[] } | null>(null);
  latestKeySignatureRef.current = keySignature;

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { signature: keySignature, queryKey };
    if (previous && previous.signature !== keySignature) {
      void queryClient.cancelQueries({ queryKey: previous.queryKey, exact: true });
      queryClient.removeQueries({ queryKey: previous.queryKey, exact: true });
    }
    if (!canFetch) {
      void queryClient.cancelQueries({ queryKey, exact: true });
      queryClient.removeQueries({ queryKey, exact: true });
    }
  }, [canFetch, keySignature, queryClient, queryKey]);

  const query = useQuery({
    queryKey,
    enabled: canFetch,
    retry: shouldRetryRagQuery,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const requestSignature = keySignature;
      const requestKey = queryKey;
      const isCurrent = () =>
        activeRef.current
        && !signal.aborted
        && latestKeySignatureRef.current === requestSignature
        && (isCurrentSession?.() ?? true);

      if (!isCurrent()) throw new AppError('Đã hủy yêu cầu.', 'canceled');

      try {
        const result = await aiApi.getTicketRagSuggestions(ticketId, signal);
        if (!isCurrent()) throw new AppError('Đã hủy yêu cầu.', 'canceled');
        return result;
      } catch (error) {
        if (!isCurrent()) throw new AppError('Đã hủy yêu cầu.', 'canceled');
        const normalized = normalizeError(error);
        if (isRestrictedOrMalformed(normalized)) {
          queryClient.setQueryData(requestKey, null);
        }
        throw normalized;
      }
    },
  });

  const state = useMemo(
    () => toRagClientState({
      enabled: enabled && sessionActive,
      ticketId,
      isFetching: canFetch && query.isFetching,
      data: query.data,
      error: query.error,
    }),
    [canFetch, enabled, query.data, query.error, query.isFetching, sessionActive, ticketId],
  );

  const safeData = state.kind === 'answer' || state.kind === 'no-evidence' ? query.data ?? null : null;

  return {
    ...query,
    data: safeData,
    state,
    queryKey,
    retryRequest: () => {
      if (!canFetch) return Promise.resolve();
      return query.refetch();
    },
  };
}
