import { apiClient } from '@/shared/api/apiClient';
import { normalizeError } from '@/shared/api/httpError';
import type { RequesterTriageView, TicketTriageAnalysis, TriageDecisionRequest } from '../model/ai.types';
import { readTriage, triageDecisionWire } from './triageContract';

export const aiApi = {
  async classifyDraft(payload: { title: string; description: string }, signal?: AbortSignal): Promise<RequesterTriageView | null> {
    try {
      const response = await apiClient.post<RequesterTriageView>('/ai/classify-draft', payload, { signal });
      return response.data;
    } catch (error) {
      const normalized = normalizeError(error);
      if (normalized.status === 404 || normalized.status === 501) {
        return null;
      }
      throw normalized;
    }
  },

  async getTicketAIAnalysis(ticketId: string, signal?: AbortSignal): Promise<TicketTriageAnalysis> {
    try {
      const response = await apiClient.get<unknown>(`/tickets/${ticketId}/triage`, { signal });
      return readTriage(response.data);
    } catch (error) { throw normalizeError(error); }
  },

  async submitTriageDecision(ticketId: string, request: TriageDecisionRequest, signal?: AbortSignal): Promise<void> {
    try {
      await apiClient.post(`/tickets/${ticketId}/triage/decision`, triageDecisionWire(request), { signal });
    } catch (error) { throw normalizeError(error); }
  },

  async triggerTicketAnalysis(ticketId: string, signal?: AbortSignal): Promise<TicketTriageAnalysis> {
    try {
      const response = await apiClient.post<unknown>(`/tickets/${ticketId}/ai-analyze`, undefined, { signal });
      return readTriage(response.data);
    } catch (error) { throw normalizeError(error); }
  },
};
