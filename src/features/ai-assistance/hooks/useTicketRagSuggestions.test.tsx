import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/apiClient';
import { AppError } from '@/shared/api/httpError';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';
import type { RagSuggestionView } from '../model/rag.types';
import { shouldRetryRagQuery, toRagClientState, useTicketRagSuggestions } from './useTicketRagSuggestions';

const TICKET_A = '10000000-0000-0000-0000-000000000001';
const TICKET_B = '10000000-0000-0000-0000-000000000002';
const ARTICLE_A = '40000000-0000-0000-0000-000000000001';
const ARTICLE_B = '40000000-0000-0000-0000-000000000002';
const RAG_URL = 'http://localhost/api/tickets/:id/rag-suggestions';
const GENERATED_AT = '2026-12-23T08:00:00Z';

function makeWireAnswer(articleId: string, answer: string, title: string) {
  return {
    outcome: 'Answered' as const,
    answer,
    citations: [{
      articleId,
      title,
      section: 'Cài đặt',
      snippet: 'Hướng dẫn xử lý.',
      score: 0.85,
      version: 2,
      publishedAt: '2026-11-04T08:00:00Z',
    }],
    model: 'extractive-v1',
    confidence: 2,
    score: 0.85,
    generatedAt: GENERATED_AT,
  };
}

function makeViewAnswer(articleId: string, answer: string, title: string): RagSuggestionView {
  return {
    ...makeWireAnswer(articleId, answer, title),
    confidence: 'High',
  };
}

function createZeroDelayRetryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return { queryClient, Wrapper };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('shouldRetryRagQuery', () => {
  it('retries transient network/500/502/503 at most once and never retries timeouts, 4xx, or Retry-After', () => {
    expect(shouldRetryRagQuery(0, new AppError('offline', 'network'))).toBe(true);
    expect(shouldRetryRagQuery(1, new AppError('offline', 'network'))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('server', 'http', 500))).toBe(true);
    expect(shouldRetryRagQuery(0, new AppError('server', 'http', 503))).toBe(true);
    expect(shouldRetryRagQuery(1, new AppError('server', 'http', 503))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('busy', 'http', 503, undefined, undefined, undefined, undefined, 15))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('timeout', 'network', undefined, undefined, undefined, 'timeout'))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('gateway timeout', 'http', 504))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('unauth', 'http', 401))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('forbidden', 'http', 403))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('not found', 'http', 404))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('rate limit', 'http', 429))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('bad payload', 'invalid-response'))).toBe(false);
    expect(shouldRetryRagQuery(0, new AppError('canceled', 'canceled'))).toBe(false);
  });
});

describe('toRagClientState', () => {
  it('maps uncited Answered payloads to no-evidence without leaking answer text', () => {
    const state = toRagClientState({
      enabled: true,
      ticketId: TICKET_A,
      isFetching: false,
      data: {
        outcome: 'Answered',
        answer: 'Nội dung không nguồn',
        citations: [],
        model: 'extractive-v1',
        confidence: 'High',
        score: 0.9,
        generatedAt: GENERATED_AT,
      },
      error: null,
    });
    expect(state).toEqual({ kind: 'no-evidence', reason: 'uncited', generatedAt: GENERATED_AT });
  });
});

describe('useTicketRagSuggestions', () => {
  it('stays disabled by default without issuing HTTP requests', () => {
    const spy = vi.spyOn(apiClient, 'get');
    const { Wrapper } = createTestWrapper();
    const { result } = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: Wrapper },
    );
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.state).toEqual({ kind: 'disabled' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('rejects non-UUID ticketId without calling the API', () => {
    const spy = vi.spyOn(apiClient, 'get');
    const { Wrapper } = createTestWrapper();
    const { result } = renderHook(
      () => useTicketRagSuggestions({ ticketId: 'bad-id', enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: Wrapper },
    );
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.state).toMatchObject({ kind: 'error', errorKind: 'invalid-ticket-id', canRetry: false });
    expect(spy).not.toHaveBeenCalled();
  });

  it('maps documented NoEvidence and Answered-with-empty-citations into explicit states', async () => {
    let payload: Record<string, unknown> = {
      outcome: 'NoEvidence',
      answer: null,
      citations: [],
      model: null,
      confidence: null,
      score: null,
      generatedAt: GENERATED_AT,
    };
    server.use(http.get(RAG_URL, () => HttpResponse.json(payload)));
    const { Wrapper } = createTestWrapper();
    const { result } = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, revision: 2, roles: ['Agent'] }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.state.kind).toBe('no-evidence'));
    expect(result.current.state).toEqual({ kind: 'no-evidence', reason: 'abstained', generatedAt: GENERATED_AT });

    payload = {
      outcome: 'Answered',
      answer: 'Câu trả lời thiếu trích dẫn',
      citations: [],
      model: 'm-1',
      confidence: 2,
      score: 0.9,
      generatedAt: GENERATED_AT,
    };
    await act(async () => {
      await result.current.retryRequest();
    });
    await waitFor(() => expect(result.current.state).toEqual({ kind: 'no-evidence', reason: 'uncited', generatedAt: GENERATED_AT }));
  });

  it('maps unknown outcomes and missing fields to invalid-response without retrying', async () => {
    let calls = 0;
    server.use(http.get(RAG_URL, () => {
      calls += 1;
      return HttpResponse.json({ outcome: 'WeirdOutcome', citations: [] });
    }));
    const { Wrapper } = createZeroDelayRetryWrapper();
    const { result } = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.state.kind).toBe('error'));
    expect(result.current.state).toMatchObject({ kind: 'error', errorKind: 'invalid-response', canRetry: false });
    expect(result.current.data).toBeNull();
    expect(calls).toBe(1);
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not-found'],
  ] as const)('maps HTTP %i to %s, clears previously cached data, and does not retry', async (status, expectedKind) => {
    let calls = 0;
    let fail = false;
    server.use(http.get(RAG_URL, () => {
      calls += 1;
      if (fail) return HttpResponse.json({ error: 'provider secret' }, { status });
      return HttpResponse.json(makeWireAnswer(ARTICLE_A, 'Đáp án ban đầu', 'Bài A'));
    }));

    const { Wrapper, queryClient } = createZeroDelayRetryWrapper();
    const { result } = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.state.kind).toBe('answer'));
    expect(calls).toBe(1);

    fail = true;
    await act(async () => {
      await result.current.retryRequest();
    });
    await waitFor(() => expect(result.current.state.kind).toBe(expectedKind));
    expect(result.current.state).toMatchObject({ kind: expectedKind, canRetry: false });
    expect(result.current.data).toBeNull();
    expect(queryClient.getQueryData(result.current.queryKey)).toBeNull();
    expect(calls).toBe(2);
  });

  it('retries network and 500 finitely (at most once) and never auto-retries timeout or Retry-After', async () => {
    let networkCalls = 0;
    server.use(http.get(RAG_URL, () => {
      networkCalls += 1;
      return HttpResponse.error();
    }));
    const netCtx = createZeroDelayRetryWrapper();
    const netHook = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: netCtx.Wrapper },
    );
    await waitFor(() => expect(netHook.result.current.state).toMatchObject({ kind: 'error', errorKind: 'network', canRetry: true }));
    expect(networkCalls).toBe(2);
    netHook.unmount();

    let serverCalls = 0;
    server.use(http.get(RAG_URL, () => {
      serverCalls += 1;
      return HttpResponse.json({ error: 'boom' }, { status: 500 });
    }));
    const srvCtx = createZeroDelayRetryWrapper();
    const srvHook = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: srvCtx.Wrapper },
    );
    await waitFor(() => expect(srvHook.result.current.state).toMatchObject({ kind: 'error', errorKind: 'unavailable', canRetry: true }));
    expect(serverCalls).toBe(2);
    srvHook.unmount();

    const timeoutSpy = vi.spyOn(apiClient, 'get').mockRejectedValue(
      new AxiosError('timeout exceeded', 'ECONNABORTED', { headers: new AxiosHeaders() }),
    );
    const timeoutCtx = createZeroDelayRetryWrapper();
    const timeoutHook = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: timeoutCtx.Wrapper },
    );
    await waitFor(() => expect(timeoutHook.result.current.state).toMatchObject({ kind: 'error', errorKind: 'timeout', canRetry: true }));
    expect(timeoutSpy).toHaveBeenCalledTimes(1);
    timeoutHook.unmount();
    timeoutSpy.mockRestore();

    let retryAfterCalls = 0;
    server.use(http.get(RAG_URL, () => {
      retryAfterCalls += 1;
      return new HttpResponse(null, { status: 503, headers: { 'Retry-After': '30' } });
    }));
    const raCtx = createZeroDelayRetryWrapper();
    const raHook = renderHook(
      () => useTicketRagSuggestions({ ticketId: TICKET_A, enabled: true, sessionVersion: 1, roles: ['Agent'] }),
      { wrapper: raCtx.Wrapper },
    );
    await waitFor(() => expect(raHook.result.current.state).toMatchObject({ kind: 'error', errorKind: 'unavailable', canRetry: false }));
    expect(retryAfterCalls).toBe(1);
  });

  it('ignores a late response for ticket A after switching to ticket B', async () => {
    const reqA = deferred<RagSuggestionView>();
    const reqB = deferred<RagSuggestionView>();
    // Simulate a transport that ignores AbortSignal and resolves A after B has already started.
    vi.spyOn(aiApi, 'getTicketRagSuggestions').mockImplementation((ticketId) => {
      if (ticketId === TICKET_A) return reqA.promise;
      return reqB.promise;
    });

    const { Wrapper, queryClient } = createTestWrapper();
    const { result, rerender } = renderHook(
      ({ ticketId }: { ticketId: string }) => useTicketRagSuggestions({
        ticketId,
        enabled: true,
        sessionVersion: 1,
        revision: 1,
        roles: ['Agent'],
      }),
      { wrapper: Wrapper, initialProps: { ticketId: TICKET_A } },
    );
    expect(result.current.state).toEqual({ kind: 'loading' });

    rerender({ ticketId: TICKET_B });
    expect(result.current.state).toEqual({ kind: 'loading' });

    await act(async () => {
      reqA.resolve(makeViewAnswer(ARTICLE_A, 'Đáp án cũ của phiếu A', 'Bài A'));
      await reqA.promise;
    });

    // Late A must neither show on B nor populate A's cache entry.
    expect(result.current.state).toEqual({ kind: 'loading' });
    expect(result.current.data).toBeNull();
    expect(queryClient.getQueryData(aiQueryKeys.ticketRagSuggestions(TICKET_A, 1, 1, 'Agent'))).toBeUndefined();

    await act(async () => {
      reqB.resolve(makeViewAnswer(ARTICLE_B, 'Đáp án của phiếu B', 'Bài B'));
      await reqB.promise;
    });
    await waitFor(() => expect(result.current.state.kind).toBe('answer'));
    expect(result.current.state).toMatchObject({ kind: 'answer', answer: 'Đáp án của phiếu B' });
  });

  it('isolates cache on role change, session version change, revision change, and logout', async () => {
    server.use(http.get(RAG_URL, () => HttpResponse.json(makeWireAnswer(ARTICLE_A, 'Gợi ý Agent', 'Bài A'))));
    const { Wrapper, queryClient } = createTestWrapper();

    let currentVersion = 1;
    const { result, rerender } = renderHook(
      (props: { enabled: boolean; sessionVersion: number; roles: string[]; revision: number }) => useTicketRagSuggestions({
        ticketId: TICKET_A,
        enabled: props.enabled,
        sessionVersion: props.sessionVersion,
        revision: props.revision,
        roles: props.roles,
        isCurrentSession: () => props.sessionVersion === currentVersion,
      }),
      {
        wrapper: Wrapper,
        initialProps: { enabled: true, sessionVersion: 1, roles: ['Agent'], revision: 1 },
      },
    );
    await waitFor(() => expect(result.current.state.kind).toBe('answer'));
    const agentKey = aiQueryKeys.ticketRagSuggestions(TICKET_A, 1, 1, 'Agent');
    expect(queryClient.getQueryData(agentKey)).toBeDefined();

    // Role change within same session removes old entry and moves to a new key.
    rerender({ enabled: true, sessionVersion: 1, roles: ['Admin'], revision: 1 });
    await waitFor(() => expect(queryClient.getQueryData(agentKey)).toBeUndefined());
    await waitFor(() => expect(result.current.state.kind).toBe('answer'));
    const adminKey = aiQueryKeys.ticketRagSuggestions(TICKET_A, 1, 1, 'Admin');
    expect(result.current.queryKey).toEqual(adminKey);

    // Role downgrade disables fetching and wipes cached Admin entry.
    rerender({ enabled: false, sessionVersion: 1, roles: ['Requester'], revision: 1 });
    await waitFor(() => expect(queryClient.getQueryData(adminKey)).toBeUndefined());
    expect(result.current.state).toEqual({ kind: 'disabled' });
    expect(result.current.data).toBeNull();

    // Session version bump (logout / account switch) isolates key and rejects stale session.
    currentVersion = 2;
    rerender({ enabled: true, sessionVersion: 2, roles: ['Agent'], revision: 1 });
    await waitFor(() => expect(result.current.state.kind).toBe('answer'));
    expect(result.current.queryKey).toEqual(aiQueryKeys.ticketRagSuggestions(TICKET_A, 2, 1, 'Agent'));

    // Revision bump moves to a new cache key.
    rerender({ enabled: true, sessionVersion: 2, roles: ['Agent'], revision: 2 });
    await waitFor(() => expect(result.current.queryKey).toEqual(aiQueryKeys.ticketRagSuggestions(TICKET_A, 2, 2, 'Agent')));
    expect(queryClient.getQueryData(aiQueryKeys.ticketRagSuggestions(TICKET_A, 2, 1, 'Agent'))).toBeUndefined();
  });
});
