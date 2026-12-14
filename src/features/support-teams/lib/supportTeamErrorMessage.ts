import { normalizeError } from '@/shared/api/httpError';

const defaultMessages: Partial<Record<number, string>> = {
  403: 'Bạn không có quyền thực hiện thao tác này với đội hỗ trợ.',
  404: 'Không tìm thấy đội hoặc thành viên này. Danh sách đã được làm mới.',
};

/**
 * Maps a failed support-team request to a user-facing message. Returns null for cancellations,
 * which are not user errors. `overrides` lets each action explain its own 403/404/409; any other
 * status shows the backend's own message (for example why a user cannot join a team).
 */
export function describeSupportTeamError(error: unknown, overrides: Partial<Record<number, string>> = {}): string | null {
  const normalized = normalizeError(error);
  if (normalized.kind === 'canceled') return null;
  const status = normalized.status;
  return (status !== undefined ? overrides[status] ?? defaultMessages[status] : undefined) ?? normalized.message;
}
