import { TicketCategory } from '@/features/tickets';
import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import { ConfidenceBand, Impact, TriageDecision, TriageOutcome, Urgency } from '../model/ai.types';
import type { AgentTriageView, RequesterTriageView, TriageDecisionResult } from '../model/ai.types';
import { RagOutcome } from '../model/rag.types';
import type { RagCitation, RagSuggestionView } from '../model/rag.types';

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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Outcomes allowed on the HTTP 200 wire contract for GET /api/tickets/{id}/rag-suggestions. */
const ragWireOutcomeOrder = [RagOutcome.Answered, RagOutcome.NoEvidence] as const;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function invalid(message = 'Phản hồi AI không đúng hợp đồng backend.', code?: string): never {
  throw new AppError(message, 'invalid-response', undefined, undefined, undefined, code);
}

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

function invalidRag(code?: string): never {
  invalid('Phản hồi gợi ý tri thức không đúng định dạng.', code);
}

function optionalUnitScore(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : invalidRag('invalid-score');
}

function optionalPositiveInt(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : invalidRag('invalid-version');
}

function optionalIsoDate(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : invalidRag('invalid-date');
}

function readRagCitation(item: unknown): RagCitation {
  if (!isRecord(item)) invalidRag('invalid-citation');
  if (!isUuid(item.articleId)) invalidRag('invalid-citation-id');
  if (typeof item.title !== 'string' || item.title.trim().length === 0) invalidRag('invalid-citation-title');
  if (typeof item.snippet !== 'string' || item.snippet.trim().length === 0) invalidRag('invalid-citation-snippet');
  const sectionRaw = item.section;
  let section: string | null = null;
  if (sectionRaw !== undefined && sectionRaw !== null) {
    if (typeof sectionRaw !== 'string') invalidRag('invalid-citation-section');
    section = sectionRaw.trim().length > 0 ? sectionRaw : null;
  }
  return {
    articleId: item.articleId,
    title: item.title,
    section,
    snippet: item.snippet,
    score: optionalUnitScore(item.score),
    version: optionalPositiveInt(item.version),
    publishedAt: optionalIsoDate(item.publishedAt),
  };
}

/**
 * Validates HTTP 200 payload of GET /api/tickets/{id}/rag-suggestions (`RagSuggestionView`).
 * Only allowlisted contract fields are copied; provider error fields and raw payloads are dropped.
 * On `NoEvidence`, answer/citations/confidence/score are always cleared.
 */
export function readRagSuggestion(data: unknown): RagSuggestionView {
  if (!isRecord(data)) invalidRag('invalid-payload');
  const outcome = typeof data.outcome === 'string'
    ? ragWireOutcomeOrder.find((name) => name === data.outcome)
    : undefined;
  if (!outcome) invalidRag('invalid-outcome');

  if (data.answer !== undefined && data.answer !== null && typeof data.answer !== 'string') {
    invalidRag('invalid-answer');
  }
  if (data.model !== undefined && data.model !== null && typeof data.model !== 'string') {
    invalidRag('invalid-model');
  }
  const confidence = data.confidence === undefined || data.confidence === null
    ? null
    : readEnum(data.confidence, bandOrder) ?? invalidRag('invalid-confidence');
  const score = optionalUnitScore(data.score);
  const generatedAt = optionalIsoDate(data.generatedAt);

  if (data.citations !== undefined && data.citations !== null && !Array.isArray(data.citations)) {
    invalidRag('invalid-citations');
  }
  const citations = Array.isArray(data.citations) ? data.citations.map(readRagCitation) : [];

  if (outcome === RagOutcome.NoEvidence) {
    return {
      outcome: RagOutcome.NoEvidence,
      answer: null,
      citations: [],
      model: data.model ?? null,
      confidence: null,
      score: null,
      generatedAt,
    };
  }

  return {
    outcome: RagOutcome.Answered,
    answer: data.answer ?? null,
    citations,
    model: data.model ?? null,
    confidence,
    score,
    generatedAt,
  };
}
