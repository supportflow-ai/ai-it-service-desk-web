import { apiClient } from '@/shared/api/apiClient';
import { normalizeError } from '@/shared/api/httpError';
import type { AgentTriageView, AiClassifierProfile, RequesterTriageView, TriageDecisionRequest, TriageDecisionResult } from '../model/ai.types';
import { impactCode, readAgentTriage, readRequesterTriage, readTriageDecisionResult, triageDecisionCode, urgencyCode } from './aiContract';

/**
 * 501 and 503 mean the AI service is not available: the callers show "AI chưa bật". Any other
 * failure, 404 included, is a real error and is not turned into an empty result (AGENTS §13).
 */
function isAiUnavailable(status: number | undefined) {
  return status === 501 || status === 503;
}

export const aiApi = {
  /** Gợi ý danh mục trong lúc soạn phiếu. Backend kiểm tra quyền của người gọi. */
  async classifyDraft(payload: { title: string; description: string }, signal?: AbortSignal, profile: AiClassifierProfile = 'rule'): Promise<RequesterTriageView | null> {
    try {
      const response = await apiClient.post<unknown>('/ai/classify-draft', payload, {
        signal, headers: { 'X-SupportFlow-Classifier': profile },
      });
      return readRequesterTriage(response.data);
    } catch (error) {
      const normalized = normalizeError(error);
      if (isAiUnavailable(normalized.status)) return null;
      throw normalized;
    }
  },

  /** Agent/Admin: the latest analysis of a ticket. */
  async getTicketTriage(ticketId: string, signal?: AbortSignal): Promise<AgentTriageView | null> {
    try {
      const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(ticketId)}/triage`, { signal });
      return readAgentTriage(response.data);
    } catch (error) {
      const normalized = normalizeError(error);
      if (isAiUnavailable(normalized.status)) return null;
      throw normalized;
    }
  },

  /** Agent/Admin: runs a new analysis and returns it. */
  async triggerTicketAnalysis(ticketId: string, signal?: AbortSignal, profile: AiClassifierProfile = 'rule'): Promise<AgentTriageView> {
    try {
      const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/ai-analyze`, undefined, {
        signal, headers: { 'X-SupportFlow-Classifier': profile },
      });
      return readAgentTriage(response.data);
    } catch (error) {
      throw normalizeError(error);
    }
  },

  /** Agent/Admin: accept, override or reject the analysis as a whole. The ticket changes only on the backend's answer. */
  async submitTriageDecision(ticketId: string, request: TriageDecisionRequest, signal?: AbortSignal): Promise<TriageDecisionResult> {
    const body = {
      decision: triageDecisionCode[request.decision],
      expectedRevision: request.expectedRevision,
      analysisId: request.analysisId,
      ...(request.impact ? { impact: impactCode[request.impact] } : {}),
      ...(request.urgency ? { urgency: urgencyCode[request.urgency] } : {}),
      ...(request.categoryId ? { categoryId: request.categoryId } : {}),
      ...(request.reason ? { reason: request.reason } : {}),
    };
    try {
      const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/triage/decision`, body, { signal });
      return readTriageDecisionResult(response.data);
    } catch (error) {
      throw normalizeError(error);
    }
  },
};
