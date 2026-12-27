import { isAxiosError, isCancel } from 'axios';
import { isRecord } from '../lib/guards';

export type ErrorKind = 'session-lock' | 'http' | 'network' | 'canceled' | 'invalid-response' | 'unknown';

export class AppError extends Error {
  constructor(
    message: string,
    public readonly kind: ErrorKind,
    public readonly status?: number,
    public readonly fieldErrors?: Record<string, string[]>,
    /** Server messages sent as `errors: string[]`; features map known ones, never show them raw. */
    public readonly serverMessages?: string[],
    public readonly code?: string,
    public readonly traceId?: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

const messages: Record<number, string> = {
  400: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
  401: 'Thông tin đăng nhập hoặc phiên đăng nhập không hợp lệ.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  409: 'Dữ liệu có xung đột. Vui lòng tải lại trước khi thử lại.',
  // Sign-in, registration and password flows are rate limited per IP and per email.
  422: 'Dữ liệu không phù hợp với trạng thái hiện tại.',
  429: 'Bạn thao tác quá nhanh. Vui lòng đợi một lúc rồi thử lại.',
};

function retryAfter(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  const raw = value.trim();
  if (/^\d+$/.test(raw)) return Number.isSafeInteger(Number(raw)) ? Number(raw) : undefined;
  if (!raw.endsWith(' GMT')) return undefined;
  const time = Date.parse(raw);
  return Number.isFinite(time) ? Math.max(0, Math.ceil((time - Date.now()) / 1000)) : undefined;
}

export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (isCancel(error)) return new AppError('Đã hủy yêu cầu.', 'canceled');
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (!status) return new AppError('Không thể kết nối. Vui lòng thử lại.', 'network');
    const data: unknown = error.response?.data;
    let fieldErrors: Record<string, string[]> | undefined;
    let serverMessages: string[] | undefined;
    if (isRecord(data) && isRecord(data.errors)) {
      fieldErrors = {};
      for (const [field, errors] of Object.entries(data.errors)) {
        if (Array.isArray(errors) && errors.every((item): item is string => typeof item === 'string')) fieldErrors[field] = errors;
      }
    } else if (isRecord(data) && Array.isArray(data.errors)) {
      serverMessages = data.errors.filter((item): item is string => typeof item === 'string');
    }
    const delay = retryAfter(error.response?.headers?.['retry-after']);
    const message = messages[status] ?? 'Máy chủ chưa thể xử lý yêu cầu. Vui lòng thử lại.';
    return new AppError(
      delay ? (status === 429 ? 'Bạn thao tác quá nhanh.' : 'Dịch vụ tạm thời chưa sẵn sàng.')
        + ' Thử lại sau ' + delay + ' giây.' : message,
      'http', status, fieldErrors, serverMessages,
      isRecord(data) && typeof data.code === 'string' ? data.code : undefined,
      isRecord(data) && typeof data.traceId === 'string' ? data.traceId : undefined,
      delay,
    );
  }
  return new AppError('Có lỗi xảy ra. Vui lòng thử lại.', 'unknown');
}

/**
 * 403/404 means the resource is no longer ours to read, so a cached copy must be hidden too.
 * Network and 5xx failures keep the cached copy: the server never said the data is off-limits.
 */
export function isAccessDenied(error: unknown): boolean {
  if (!error) return false;
  const status = normalizeError(error).status;
  return status === 403 || status === 404;
}

/** Query data stays visible unless the latest failure denies access to it. */
export function visibleData<T>(data: T | undefined, error: unknown): T | undefined {
  return isAccessDenied(error) ? undefined : data;
}

export function shouldRetryQuery(failureCount: number, error: unknown) {
  const normalized = normalizeError(error);
  return normalized.retryAfterSeconds === undefined && failureCount < 1 && (normalized.kind === 'network' || (normalized.status ?? 0) >= 500);
}
