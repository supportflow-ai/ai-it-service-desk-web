import { apiClient } from '@/shared/api/apiClient';
import { TriageLevel } from '../model/ticket.types';
import type { AgentQueueFilters, CreateTicketPayload, PendingTicketStatus, TicketStatus, TransferTicketTeamPayload, TriageTicketPayload, UpdateTicketPayload } from '../model/ticket.types';
import { readSlaPolicies, readTicket, readTicketList, readTicketPage } from './ticketCoreContract';

const triageLevelCode: Record<TriageLevel, number> = {
  [TriageLevel.Low]: 0,
  [TriageLevel.Medium]: 1,
  [TriageLevel.High]: 2,
};

function myTicketParams(page: number, pageSize: number, filters?: { query?: string; status?: TicketStatus | null }) {
  const trimmedQuery = filters?.query?.trim() ?? '';
  const status = filters?.status ?? null;
  return {
    page,
    pageSize,
    ...(trimmedQuery ? { query: trimmedQuery } : {}),
    ...(status === null ? {} : { status }),
  };
}

function agentQueueParams({ scope, status, category, priority, slaStatus, sortByPriority, query, teamId, assigneeId, page, pageSize }: AgentQueueFilters) {
  const trimmedQuery = query.trim();
  return {
    page,
    pageSize,
    ...(scope === 'all' ? {} : { scope }),
    ...(status === null ? {} : { status }),
    ...(category === null ? {} : { category }),
    ...(priority === null ? {} : { priority }),
    ...(slaStatus === null ? {} : { slaStatus }),
    ...(sortByPriority ? { sortByPriority: true } : {}),
    ...(trimmedQuery ? { query: trimmedQuery } : {}),
    ...(teamId ? { teamId } : {}),
    ...(assigneeId ? { assigneeId } : {}),
  };
}

/** Only endpoints implemented at the pinned backend baseline are callable. */
export const ticketCoreApi = {
  async getMyTickets(page = 1, pageSize = 10, signal?: AbortSignal, filters?: { query?: string; status?: TicketStatus | null }) {
    const response = await apiClient.get<unknown>('/tickets/me', { params: myTicketParams(page, pageSize, filters), signal });
    return readTicketPage(response.data);
  },
  async getAgentQueue(filters: AgentQueueFilters, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/tickets/queue', { params: agentQueueParams(filters), signal });
    return readTicketPage(response.data);
  },
  async getTicketById(id: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(id)}`, { signal });
    return readTicket(response.data);
  },
  async getSimilarTickets(id: string, limit = 5, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(id)}/similar`, { params: { limit }, signal });
    return readTicketList(response.data);
  },
  async getSlaPolicies(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/sla-policies', { signal });
    return readSlaPolicies(response.data);
  },
  /** The same key with the same content returns the ticket already created instead of a duplicate. */
  async createTicket(payload: CreateTicketPayload, idempotencyKey: string) {
    const response = await apiClient.post<unknown>('/tickets', payload, { headers: { 'Idempotency-Key': idempotencyKey } });
    return readTicket(response.data);
  },
  /** Owner or Admin, only while Submitted. Sends the revision on screen; outdated → 409. */
  async updateTicket(ticketId: string, payload: UpdateTicketPayload, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/update`, { ...payload, expectedRevision });
    return readTicket(response.data);
  },
  // State commands carry the revision the user acted on; the server answers 409 if it is outdated.
  async assignTicket(ticketId: string, agentId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/assign`, { agentId, expectedRevision });
    return readTicket(response.data);
  },
  async unassignTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/unassign`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  /** Transfer ticket to another support team with mandatory reason and concurrency revision (ADR-016). */
  async transferTeam(ticketId: string, payload: TransferTicketTeamPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/transfer`, payload);
    return readTicket(response.data);
  },
  async claimTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/claim`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async resolveTicket(ticketId: string, expectedRevision: number, resolutionNote?: string) {
    const trimmedNote = resolutionNote?.trim();
    const body = trimmedNote ? { resolutionNote: trimmedNote } : undefined;
    const response = await apiClient.post<unknown>(
      `/tickets/${encodeURIComponent(ticketId)}/resolve`,
      body,
      { params: { expectedRevision } },
    );
    return readTicket(response.data);
  },
  /** InProgress to PendingUser or PendingExternal; the status and revision go in the body. */
  async pendTicket(ticketId: string, status: PendingTicketStatus, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/pending`, { status, expectedRevision });
    return readTicket(response.data);
  },
  /** PendingUser or PendingExternal back to InProgress; the revision is a query parameter. */
  async resumeTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/resume`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async closeTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/close`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async reopenTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/reopen`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async cancelTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/cancel`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  /** Manual triage by Agent/Admin: sets Impact and Urgency and recomputes Priority/SLA. */
  async triageTicket(ticketId: string, payload: TriageTicketPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/triage`, {
      impact: triageLevelCode[payload.impact],
      urgency: triageLevelCode[payload.urgency],
      expectedRevision: payload.expectedRevision,
    });
    return readTicket(response.data);
  },
};
