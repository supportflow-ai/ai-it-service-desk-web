import type { TicketCategory } from '@/features/tickets';

/**
 * Panel data models. The backend sends enums as numbers (no JsonStringEnumConverter); `aiContract.ts`
 * reads them at the API boundary and turns them into the names below, so the UI never sees numbers.
 *
 * IMPORTANT:
 * - ModelScore is a raw score [0.0, 1.0], NOT a calibrated probability.
 * - ConfidenceBand is a product label for reviewer prioritization.
 * - Priority is NEVER included in AI suggestions — computed by system.
 */

// --- Enums (backend order = the number on the wire) ---

export const Impact = { Low: 'Low', Medium: 'Medium', High: 'High' } as const;
export type Impact = (typeof Impact)[keyof typeof Impact];

export const Urgency = { Low: 'Low', Medium: 'Medium', High: 'High' } as const;
export type Urgency = (typeof Urgency)[keyof typeof Urgency];

export const ConfidenceBand = { Low: 'Low', Medium: 'Medium', High: 'High' } as const;
export type ConfidenceBand = (typeof ConfidenceBand)[keyof typeof ConfidenceBand];

export const TriageOutcome = {
  Success: 'Success',
  Unavailable: 'Unavailable',
  Timeout: 'Timeout',
  InvalidResponse: 'InvalidResponse',
  ValidationFailed: 'ValidationFailed',
} as const;
export type TriageOutcome = (typeof TriageOutcome)[keyof typeof TriageOutcome];

/** Backend TriageDecisionType: Accept = 1, Override = 2, Reject = 3. */
export const TriageDecision = { Accept: 'Accept', Override: 'Override', Reject: 'Reject' } as const;
export type TriageDecision = (typeof TriageDecision)[keyof typeof TriageDecision];

// --- Panel data contracts ---

/** Explicit AI classifier choice exposed by the authenticated Backend API. */
export type AiClassifierProfile = 'rule' | 'ml';

/** Requester-safe projection — no Impact/Urgency/raw scores. */
export interface RequesterTriageView {
  outcome: TriageOutcome;
  suggestedCategory: TicketCategory | null;
  categoryConfidence: ConfidenceBand | null;
  requiresManualTriage: boolean;
  failureReason: string | null;
}

/** Agent/Admin projection of one analysis (GET /tickets/{id}/triage, POST /tickets/{id}/ai-analyze). */
export interface AgentTriageView {
  outcome: TriageOutcome;
  suggestedCategory: TicketCategory | null;
  suggestedImpact: Impact | null;
  suggestedUrgency: Urgency | null;
  categoryScore: number | null;
  impactScore: number | null;
  urgencyScore: number | null;
  categoryConfidence: ConfidenceBand | null;
  impactConfidence: ConfidenceBand | null;
  urgencyConfidence: ConfidenceBand | null;
  requiresManualTriage: boolean;
  failureReason: string | null;
  validationErrors: string[];
  /** Sent back with the decision. Null while the ticket has no analysis. */
  analysisId: string | null;
  /** Revision of the ticket when it was analysed. */
  analyzedTicketRevision: number | null;
  /** The title or description changed after the analysis. */
  isStale: boolean;
  /** Pending, Accepted, Overridden or Rejected; null while the ticket has no analysis. */
  decisionStatus: string | null;
}

/** POST /tickets/{id}/triage/decision: one decision for the whole analysis. */
export interface TriageDecisionRequest {
  decision: TriageDecision;
  /** The current revision of the ticket, so a ticket changed meanwhile is rejected (409). */
  expectedRevision: number;
  analysisId: string;
  /** Only for Override. */
  impact?: Impact;
  urgency?: Urgency;
  categoryId?: TicketCategory;
  reason?: string;
}

export interface TriageDecisionResult {
  ticketId: string;
  decision: TriageDecision;
  appliedToTicket: boolean;
  message: string | null;
}
