import { apiClient } from '@/shared/api/apiClient';
import { normalizeError } from '@/shared/api/httpError';
import type { TicketTriageAnalysis, TriageDecisionRequest } from '../model/ai.types';
import { readTriage, triageDecisionWire } from './triageContract';

export const aiApi = {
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
