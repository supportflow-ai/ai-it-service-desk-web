import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import type { TicketTriageAnalysis, TriageDecisionRequest } from '../model/ai.types';

const categories = ['ACC', 'NET', 'VPN', 'MAIL', 'SW', 'HW', 'PRINT', 'ACCESS', 'EQUIP', 'SEC', 'OTHER'] as const;
const levels = ['Low', 'Medium', 'High'] as const;
const levelNumbers = { Low: 0, Medium: 1, High: 2 } as const;
const outcomes = ['Success', 'Unavailable', 'Timeout', 'InvalidResponse', 'ValidationFailed'] as const;
const decisions = ['Pending', 'Accepted', 'Overridden', 'Rejected'] as const;

function invalid(): never {
  throw new AppError('Phản hồi phân loại AI không hợp lệ.', 'invalid-response');
}

function enumValue<T extends string>(value: unknown, values: readonly T[]): T | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isInteger(value)) return invalid();
  return values[value] ?? invalid();
}

function score(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : invalid();
}

export function readTriage(value: unknown): TicketTriageAnalysis {
  if (!isRecord(value) || typeof value.requiresManualTriage !== 'boolean' || typeof value.isStale !== 'boolean'
    || !Array.isArray(value.validationErrors) || !value.validationErrors.every((item): item is string => typeof item === 'string')
    || (value.analysisId !== null && typeof value.analysisId !== 'string')
    || (value.analyzedTicketRevision !== null && (typeof value.analyzedTicketRevision !== 'number'
      || !Number.isSafeInteger(value.analyzedTicketRevision) || value.analyzedTicketRevision < 0))
    || (value.decisionStatus !== null && !decisions.some((decision) => decision === value.decisionStatus))
    || (value.failureReason !== null && typeof value.failureReason !== 'string')) return invalid();
  const outcome = enumValue(value.outcome, outcomes);
  if (outcome === null) return invalid();
  const decisionStatus = decisions.find((decision) => decision === value.decisionStatus) ?? null;
  return {
    outcome,
    suggestedCategory: enumValue(value.suggestedCategory, categories),
    suggestedImpact: enumValue(value.suggestedImpact, levels),
    suggestedUrgency: enumValue(value.suggestedUrgency, levels),
    categoryScore: score(value.categoryScore), impactScore: score(value.impactScore), urgencyScore: score(value.urgencyScore),
    categoryConfidence: enumValue(value.categoryConfidence, levels),
    impactConfidence: enumValue(value.impactConfidence, levels), urgencyConfidence: enumValue(value.urgencyConfidence, levels),
    requiresManualTriage: value.requiresManualTriage, failureReason: value.failureReason,
    validationErrors: value.validationErrors,
    analysisId: value.analysisId, analyzedTicketRevision: value.analyzedTicketRevision, isStale: value.isStale, decisionStatus,
  };
}

export function triageDecisionWire(request: TriageDecisionRequest) {
  return {
    decision: ({ Accept: 1, Override: 2, Reject: 3 } as const)[request.decision],
    analysisId: request.analysisId, expectedRevision: request.expectedRevision,
    ...(request.impact === undefined ? {} : { impact: levelNumbers[request.impact] }),
    ...(request.urgency === undefined ? {} : { urgency: levelNumbers[request.urgency] }),
    ...(request.categoryId === undefined ? {} : { categoryId: request.categoryId }),
    ...(request.reason === undefined ? {} : { reason: request.reason }),
  };
}
