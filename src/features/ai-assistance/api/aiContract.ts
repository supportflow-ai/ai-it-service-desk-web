import { TicketCategory } from '@/features/tickets';
import { AppError } from '@/shared/api/httpError';
import { ConfidenceBand, Impact, TriageDecision, TriageOutcome, Urgency } from '../model/ai.types';
import type { AgentTriageView, RequesterTriageView, TriageDecisionResult } from '../model/ai.types';

// Position = the number the backend sends (C# enum declaration order).
const outcomeOrder = [
  TriageOutcome.Success,
  TriageOutcome.Unavailable,
  TriageOutcome.Timeout,
  TriageOutcome.InvalidResponse,
  TriageOutcome.ValidationFailed,
] as const;
const bandOrder = [ConfidenceBand.Low, ConfidenceBand.Medium, ConfidenceBand.High] as const;
const impactOrder = [Impact.Low, Impact.Medium, Impact.High] as const;
const urgencyOrder = [Urgency.Low, Urgency.Medium, Urgency.High] as const;
const categoryOrder = [
  TicketCategory.ACC, TicketCategory.NET, TicketCategory.VPN, TicketCategory.MAIL, TicketCategory.SW, TicketCategory.HW,
  TicketCategory.PRINT, TicketCategory.ACCESS, TicketCategory.EQUIP, TicketCategory.SEC, TicketCategory.OTHER,
] as const;
/** TriageDecisionType: Accept = 1, Override = 2, Reject = 3. */
const decisionOrder = [undefined, TriageDecision.Accept, TriageDecision.Override, TriageDecision.Reject] as const;

export const triageDecisionCode: Record<TriageDecision, number> = { Accept: 1, Override: 2, Reject: 3 };
export const impactCode: Record<Impact, number> = { Low: 0, Medium: 1, High: 2 };
export const urgencyCode: Record<Urgency, number> = { Low: 0, Medium: 1, High: 2 };
/** The ticket's `categoryId` is the code string ("NET"), so a category is sent as it is. */

function invalid(): never {
  throw new AppError('Phản hồi AI không đúng hợp đồng backend.', 'invalid-response');
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** A number is the enum's position; a name is accepted as well, so either wire format reads the same. */
function readEnum<T extends string>(value: unknown, order: readonly (T | undefined)[]): T | undefined {
  if (typeof value === 'number' && Number.isInteger(value)) return order[value];
  if (typeof value === 'string') return order.find((name) => name === value);
  return undefined;
}

function required<T extends string>(value: unknown, order: readonly (T | undefined)[]): T {
  return readEnum(value, order) ?? invalid();
}

function optional<T extends string>(value: unknown, order: readonly (T | undefined)[]): T | null {
  if (value === undefined || value === null) return null;
  return readEnum(value, order) ?? invalid();
}

function optionalNumber(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  return typeof value === 'number' && Number.isFinite(value) ? value : invalid();
}

function optionalString(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return typeof value === 'string' ? value : invalid();
}

export function readRequesterTriage(data: unknown): RequesterTriageView {
  if (!isRecord(data)) invalid();
  return {
    outcome: required(data.outcome, outcomeOrder),
    suggestedCategory: optional(data.suggestedCategory, categoryOrder),
    categoryConfidence: optional(data.categoryConfidence, bandOrder),
    requiresManualTriage: data.requiresManualTriage === true,
    failureReason: optionalString(data.failureReason),
  };
}

export function readAgentTriage(data: unknown): AgentTriageView {
  if (!isRecord(data)) invalid();
  const errors = data.validationErrors;
  if (errors !== undefined && errors !== null && !(Array.isArray(errors) && errors.every((item) => typeof item === 'string'))) invalid();
  const revision = optionalNumber(data.analyzedTicketRevision);
  if (revision !== null && (!Number.isInteger(revision) || revision < 0)) invalid();
  return {
    outcome: required(data.outcome, outcomeOrder),
    suggestedCategory: optional(data.suggestedCategory, categoryOrder),
    suggestedImpact: optional(data.suggestedImpact, impactOrder),
    suggestedUrgency: optional(data.suggestedUrgency, urgencyOrder),
    categoryScore: optionalNumber(data.categoryScore),
    impactScore: optionalNumber(data.impactScore),
    urgencyScore: optionalNumber(data.urgencyScore),
    categoryConfidence: optional(data.categoryConfidence, bandOrder),
    impactConfidence: optional(data.impactConfidence, bandOrder),
    urgencyConfidence: optional(data.urgencyConfidence, bandOrder),
    requiresManualTriage: data.requiresManualTriage === true,
    failureReason: optionalString(data.failureReason),
    validationErrors: Array.isArray(errors) ? (errors as string[]) : [],
    analysisId: optionalString(data.analysisId),
    analyzedTicketRevision: revision,
    isStale: data.isStale === true,
    decisionStatus: optionalString(data.decisionStatus),
  };
}

export function readTriageDecisionResult(data: unknown): TriageDecisionResult {
  if (!isRecord(data) || typeof data.ticketId !== 'string' || typeof data.appliedToTicket !== 'boolean') invalid();
  return {
    ticketId: data.ticketId,
    decision: required(data.decision, decisionOrder),
    appliedToTicket: data.appliedToTicket,
    message: optionalString(data.message),
  };
}
