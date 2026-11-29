import type { AgentTriageView } from './contracts/backend.generated';

export const analysisId = '20000000-0000-0000-0000-000000000001';
export const triageWire = {
  outcome: 0, suggestedCategory: 1, suggestedImpact: 0, suggestedUrgency: 1,
  categoryScore: 0.9, impactScore: 0.7, urgencyScore: 0.8,
  categoryConfidence: 2, impactConfidence: 1, urgencyConfidence: 2,
  requiresManualTriage: false, failureReason: null, validationErrors: [],
  analysisId, analyzedTicketRevision: 5, isStale: false, decisionStatus: 'Pending',
} satisfies AgentTriageView;
