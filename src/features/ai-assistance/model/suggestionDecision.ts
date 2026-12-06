import type { Impact, TriageDecision } from './ai.types';
import { impactLabels } from './triageDisplay';

export const OVERRIDE_REASON_MAX_LENGTH = 500;

/** What the agent set against the AI's suggestion; one decision covers the whole analysis. */
export const triageDecisionLabels: Record<TriageDecision, string> = {
  Accept: 'Chấp nhận',
  Override: 'Chọn giá trị khác',
  Reject: 'Từ chối',
};

/** The analysis's `decisionStatus` as the backend names it. Unknown names are shown as they are. */
export const decisionStatusLabels: Record<string, { label: string; color: string }> = {
  Pending: { label: 'Chờ quyết định', color: 'gold' },
  Accepted: { label: 'Đã chấp nhận', color: 'green' },
  Overridden: { label: 'Đã điều chỉnh', color: 'blue' },
  Rejected: { label: 'Đã từ chối', color: 'red' },
};

export function decisionStatusMeta(status: string | null) {
  if (status === null) return decisionStatusLabels.Pending ?? { label: 'Chờ quyết định', color: 'gold' };
  return decisionStatusLabels[status] ?? { label: status, color: 'default' };
}

/** Impact and Urgency share the Low/Medium/High scale. */
export const levelOptions = (Object.keys(impactLabels) as Impact[]).map((value) => ({ value, label: impactLabels[value] }));

/** Returns a user-facing message, or null when the override can be sent. */
export function validateOverride(reason: string, hasChange: boolean) {
  if (!hasChange) return 'Chọn ít nhất một giá trị thay thế.';
  const trimmed = reason.trim();
  if (!trimmed) return 'Nhập lý do điều chỉnh.';
  if (trimmed.length > OVERRIDE_REASON_MAX_LENGTH) return `Lý do tối đa ${OVERRIDE_REASON_MAX_LENGTH} ký tự.`;
  return null;
}
