import { AxiosError, AxiosHeaders, CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';
import { isAccessDenied, normalizeError, shouldRetryQuery, visibleData } from './httpError';

function httpError(status: number, data: unknown = {}) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('private database details', 'E_TEST', config, undefined, { status, statusText: '', headers: {}, config, data });
}
describe('HTTP normalization', () => {
  it.each([400, 401, 403, 404, 409, 422, 429, 500, 503])('preserves status %i without leaking internal messages', (status) => {
    const normalized = normalizeError(httpError(status));
    expect(normalized.status).toBe(status);
    expect(normalized.message).not.toContain('database');
  });
  it('explains a rate limit (429) and never retries it automatically', () => {
    const limited = httpError(429);
    expect(normalizeError(limited).message).toBe('Bạn thao tác quá nhanh. Vui lòng đợi một lúc rồi thử lại.');
    expect(shouldRetryQuery(0, limited)).toBe(false);
  });
  it.each([429, 503])('reads safe metadata for %i without replaying the request', (status) => {
    const error = httpError(status, { status, code: 'busy', traceId: 'abc', title: 'database' });
    error.response!.headers['retry-after'] = '30';
    expect(normalizeError(error)).toMatchObject({ code: 'busy', traceId: 'abc', retryAfterSeconds: 30 });
    expect(normalizeError(error).message).not.toContain('database');
    expect(shouldRetryQuery(0, error)).toBe(false);
  });
  it('supports HTTP dates and empty bodies', () => {
    const error = httpError(503, '');
    error.response!.headers['retry-after'] = new Date(Date.now() + 60000).toUTCString();
    expect(normalizeError(error).retryAfterSeconds).toBeGreaterThan(55);
    error.response!.headers['retry-after'] = '-1';
    expect(normalizeError(error).retryAfterSeconds).toBeUndefined();
  });
  it('preserves validated field errors', () => {
    expect(normalizeError(httpError(400, { errors: { title: ['Required'], unsafe: 42 } })).fieldErrors).toEqual({ title: ['Required'] });
  });
  it('keeps server messages sent as a plain list, but never as the shown message', () => {
    const normalized = normalizeError(httpError(400, { errors: ['Email is already registered.', 42] }));
    expect(normalized.serverMessages).toEqual(['Email is already registered.']);
    expect(normalized.fieldErrors).toBeUndefined();
    expect(normalized.message).toBe('Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.');
  });
  it('recognizes network and cancellation separately', () => {
    expect(normalizeError(new AxiosError('offline')).kind).toBe('network');
    expect(normalizeError(new CanceledError()).kind).toBe('canceled');
  });
  it.each([null, undefined, 'error', 409, new Error('private'), { response: { status: 409 } }])('handles untrusted values', (value) => {
    expect(normalizeError(value).status).toBeUndefined();
    expect(normalizeError(value).kind).toBe('unknown');
  });
  it('only retries a transient query once', () => {
    expect(shouldRetryQuery(0, httpError(500))).toBe(true);
    expect(shouldRetryQuery(1, httpError(500))).toBe(false);
    expect(shouldRetryQuery(0, httpError(401))).toBe(false);
    expect(shouldRetryQuery(0, httpError(409))).toBe(false);
  });
  it('treats 403/404 as lost access and keeps cached data for network or 5xx failures', () => {
    expect(isAccessDenied(httpError(403))).toBe(true);
    expect(isAccessDenied(httpError(404))).toBe(true);
    expect(isAccessDenied(httpError(503))).toBe(false);
    expect(isAccessDenied(new AxiosError('offline'))).toBe(false);
    expect(isAccessDenied(null)).toBe(false);
    expect(visibleData({ items: [1] }, httpError(403))).toBeUndefined();
    expect(visibleData({ items: [1] }, httpError(404))).toBeUndefined();
    expect(visibleData({ items: [1] }, httpError(503))).toEqual({ items: [1] });
    expect(visibleData({ items: [1] }, null)).toEqual({ items: [1] });
  });
});
