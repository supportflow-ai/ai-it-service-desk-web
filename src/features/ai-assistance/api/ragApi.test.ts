import { AxiosError, AxiosHeaders } from 'axios';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/apiClient';
import { server } from '../../../../tests/mocks/server';
import { aiApi } from './aiApi';
import { isUuid, readRagSuggestion } from './aiContract';
import { aiQueryKeys, normalizeRoleScope } from './aiQueries';

const TICKET_ID = '10000000-0000-0000-0000-000000000001';
const ARTICLE_ID = '40000000-0000-0000-0000-000000000001';
const PUBLISHED_AT = '2026-11-04T08:00:00Z';
const GENERATED_AT = '2026-12-23T08:00:00Z';
const RAG_URL = 'http://localhost/api/tickets/:id/rag-suggestions';

const validCitation = {
  articleId: ARTICLE_ID,
  title: 'Cấu hình VPN',
  section: 'Cài đặt',
  snippet: 'Mở ứng dụng VPN rồi chọn máy chủ.',
  score: 0.82,
  version: 3,
  publishedAt: PUBLISHED_AT,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('isUuid and aiQueryKeys.ticketRagSuggestions', () => {
  it('validates UUID format including nil/uppercase GUIDs and rejects non-UUID values', () => {
    expect(isUuid(TICKET_ID)).toBe(true);
    expect(isUuid('00000000-0000-0000-0000-000000000000')).toBe(true);
    expect(isUuid('10000000-0000-0000-0000-00000000ABCD')).toBe(true);
    expect(isUuid('ticket-123')).toBe(false);
    expect(isUuid('../secret')).toBe(false);
    expect(isUuid('')).toBe(false);
    expect(isUuid(null)).toBe(false);
  });

  it('normalizes role scope deterministically and builds safe, token-free query keys', () => {
    expect(normalizeRoleScope(undefined)).toBeNull();
    expect(normalizeRoleScope([])).toBeNull();
    expect(normalizeRoleScope(['Agent', 'Admin', 'Agent'])).toBe('Admin,Agent');
    expect(normalizeRoleScope([' Admin ', 'Agent'])).toBe('Admin,Agent');

    const key = aiQueryKeys.ticketRagSuggestions(TICKET_ID, 7, 3, 'Admin,Agent');
    expect(key).toEqual(['ai-assistance', 'tickets', TICKET_ID, 'rag-suggestions', 7, 3, 'Admin,Agent']);
    expect(JSON.stringify(key)).not.toMatch(/bearer|token|cookie|web-/i);
  });
});

describe('readRagSuggestion', () => {
  it('accepts the documented NoEvidence response and strips unexpected fields', () => {
    const result = readRagSuggestion({
      outcome: 'NoEvidence',
      answer: null,
      citations: [],
      model: null,
      confidence: null,
      score: null,
      generatedAt: GENERATED_AT,
      error: 'provider secret',
      failureReason: 'upstream stack trace',
    });
    expect(result).toEqual({
      outcome: 'NoEvidence',
      answer: null,
      citations: [],
      model: null,
      confidence: null,
      score: null,
      generatedAt: GENERATED_AT,
    });
    expect(JSON.stringify(result)).not.toMatch(/provider secret|stack trace/);
  });

  it('accepts valid null or omitted citations and clears answer/citations/score on NoEvidence', () => {
    expect(readRagSuggestion({ outcome: 'NoEvidence', answer: null, citations: null })).toEqual({
      outcome: 'NoEvidence',
      answer: null,
      citations: [],
      model: null,
      confidence: null,
      score: null,
      generatedAt: null,
    });
    expect(readRagSuggestion({
      outcome: 'NoEvidence',
      answer: 'should never appear',
      citations: [validCitation],
      confidence: 2,
      score: 0.9,
    })).toEqual({
      outcome: 'NoEvidence',
      answer: null,
      citations: [],
      model: null,
      confidence: null,
      score: null,
      generatedAt: null,
    });
  });

  it('accepts Answered with numeric or string confidence and drops unknown provider fields', () => {
    const numeric = readRagSuggestion({
      outcome: 'Answered',
      answer: 'Hãy khởi động lại VPN.',
      citations: [{ ...validCitation, section: '   ' }],
      model: 'extractive-v1',
      confidence: 2,
      score: 0.82,
      generatedAt: GENERATED_AT,
      rawPayload: 'debug',
    });
    expect(numeric).toEqual({
      outcome: 'Answered',
      answer: 'Hãy khởi động lại VPN.',
      citations: [{ ...validCitation, section: null }],
      model: 'extractive-v1',
      confidence: 'High',
      score: 0.82,
      generatedAt: GENERATED_AT,
    });
    expect('rawPayload' in numeric).toBe(false);

    const named = readRagSuggestion({
      outcome: 'Answered',
      answer: 'Trả lời',
      citations: [validCitation],
      confidence: 'Medium',
    });
    expect(named.confidence).toBe('Medium');
  });

  it('keeps Answered with empty or null citations structurally valid so callers treat it as uncited', () => {
    expect(readRagSuggestion({ outcome: 'Answered', answer: 'Không nguồn', citations: [] }).citations).toEqual([]);
    expect(readRagSuggestion({ outcome: 'Answered', answer: 'Không nguồn', citations: null }).citations).toEqual([]);
  });

  it.each([
    ['null body', null],
    ['array body', []],
    ['empty object (missing outcome)', {}],
    ['missing outcome', { answer: null, citations: [] }],
    ['null outcome', { outcome: null, answer: null, citations: [] }],
    ['numeric outcome', { outcome: 0, answer: null, citations: [] }],
    ['unknown outcome', { outcome: 'SomethingElse', answer: null, citations: [] }],
    ['undocumented wire outcome Unavailable', { outcome: 'Unavailable', answer: null, citations: [] }],
    ['undocumented wire outcome Timeout', { outcome: 'Timeout', answer: null, citations: [] }],
    ['non-string answer', { outcome: 'Answered', answer: 123, citations: [validCitation] }],
    ['non-array citations', { outcome: 'NoEvidence', answer: null, citations: 'bad' }],
    ['invalid confidence band', { outcome: 'Answered', answer: 'A', citations: [validCitation], confidence: 9 }],
    ['score above 1', { outcome: 'Answered', answer: 'A', citations: [validCitation], score: 1.5 }],
    ['score below 0', { outcome: 'Answered', answer: 'A', citations: [validCitation], score: -0.1 }],
    ['NaN score', { outcome: 'Answered', answer: 'A', citations: [validCitation], score: Number.NaN }],
    ['invalid generatedAt', { outcome: 'NoEvidence', generatedAt: 'not-a-date' }],
    ['citation missing articleId', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, articleId: undefined }] }],
    ['citation invalid UUID', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, articleId: 'bad-id' }] }],
    ['citation blank title', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, title: '  ' }] }],
    ['citation missing snippet', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, snippet: null }] }],
    ['citation invalid version', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, version: 0 }] }],
    ['citation float version', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, version: 1.5 }] }],
    ['citation out-of-range score', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, score: 2 }] }],
    ['citation invalid publishedAt', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, publishedAt: 'invalid' }] }],
    ['citation non-string section', { outcome: 'Answered', answer: 'A', citations: [{ ...validCitation, section: 42 }] }],
  ])('rejects malformed payload: %s', (_label, payload) => {
    expect(() => readRagSuggestion(payload)).toThrowError(expect.objectContaining({ kind: 'invalid-response' }));
  });
});

describe('aiApi.getTicketRagSuggestions', () => {
  it('calls the exact GET /api/tickets/{id}/rag-suggestions path with a valid UUID and returns NoEvidence', async () => {
    let requestedPath = '';
    server.use(
      http.get(RAG_URL, ({ request, params }) => {
        requestedPath = new URL(request.url).pathname;
        expect(params.id).toBe(TICKET_ID);
        return HttpResponse.json({
          outcome: 'NoEvidence',
          answer: null,
          citations: [],
          model: null,
          confidence: null,
          score: null,
          generatedAt: GENERATED_AT,
        });
      }),
    );

    const result = await aiApi.getTicketRagSuggestions(TICKET_ID);
    expect(requestedPath).toBe(`/api/tickets/${TICKET_ID}/rag-suggestions`);
    expect(result).toEqual({
      outcome: 'NoEvidence',
      answer: null,
      citations: [],
      model: null,
      confidence: null,
      score: null,
      generatedAt: GENERATED_AT,
    });
  });

  it('rejects a non-UUID ticketId client-side without calling the backend', async () => {
    const spy = vi.spyOn(apiClient, 'get');
    await expect(aiApi.getTicketRagSuggestions('not-a-uuid')).rejects.toMatchObject({
      kind: 'invalid-response',
      code: 'invalid-ticket-id',
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it('treats an empty 204 body as invalid-response', async () => {
    server.use(http.get(RAG_URL, () => new HttpResponse(null, { status: 204 })));
    await expect(aiApi.getTicketRagSuggestions(TICKET_ID)).rejects.toMatchObject({ kind: 'invalid-response' });
  });

  it.each([401, 403, 404, 500, 501, 503, 504])('preserves HTTP %i without converting it into null or leaking server details', async (status) => {
    server.use(http.get(RAG_URL, () => HttpResponse.json({ error: 'secret db exception', title: 'raw provider detail' }, { status })));
    await expect(aiApi.getTicketRagSuggestions(TICKET_ID)).rejects.toSatisfy((error: unknown) => {
      const err = error as { kind?: string; status?: number; message?: string };
      return err.kind === 'http'
        && err.status === status
        && !err.message?.includes('secret db exception')
        && !err.message?.includes('raw provider detail');
    });
  });

  it.each(['ECONNABORTED', 'ETIMEDOUT'])('maps Axios %s timeout to network/timeout AppError without exposing raw error text', async (code) => {
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(
      new AxiosError('raw axios timeout 30000ms exceeded', code, { headers: new AxiosHeaders() }),
    );
    await expect(aiApi.getTicketRagSuggestions(TICKET_ID)).rejects.toSatisfy((error: unknown) => {
      const err = error as { kind?: string; code?: string; message?: string };
      return err.kind === 'network' && err.code === 'timeout' && !err.message?.includes('30000ms');
    });
  });

  it('maps network failure separately from timeout', async () => {
    server.use(http.get(RAG_URL, () => HttpResponse.error()));
    await expect(aiApi.getTicketRagSuggestions(TICKET_ID)).rejects.toSatisfy((error: unknown) => {
      const err = error as { kind?: string; code?: string };
      return err.kind === 'network' && err.code !== 'timeout';
    });
  });

  it('forwards AbortSignal and surfaces cancellation', async () => {
    const controller = new AbortController();
    server.use(http.get(RAG_URL, async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return HttpResponse.json({ outcome: 'NoEvidence', answer: null, citations: [] });
    }));
    const promise = aiApi.getTicketRagSuggestions(TICKET_ID, controller.signal);
    controller.abort();
    await expect(promise).rejects.toMatchObject({ kind: 'canceled' });
  });
});
