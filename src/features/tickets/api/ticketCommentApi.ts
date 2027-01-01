import { apiClient } from '@/shared/api/apiClient';
import type { AddCommentPayload, AddInternalNotePayload, TicketTimelineQuery } from '../model/ticket.types';
import { readTimeline, readTimelineItem } from './ticketCommentContract';

function timelineParams(query?: TicketTimelineQuery) {
  if (!query) return undefined;
  const params = {
    ...(query.beforeCreatedAt ? { beforeCreatedAt: query.beforeCreatedAt } : {}),
    ...(query.beforeId ? { beforeId: query.beforeId } : {}),
    ...(query.limit !== undefined ? { limit: query.limit } : {}),
  };
  return Object.keys(params).length > 0 ? params : undefined;
}

export const ticketCommentApi = {
  async getTicketTimeline(ticketId: string, signal?: AbortSignal, query?: TicketTimelineQuery) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(ticketId)}/timeline`, {
      params: timelineParams(query),
      signal,
    });
    return readTimeline(response.data);
  },
  async addComment(ticketId: string, payload: AddCommentPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/comments`, {
      content: payload.content,
    }, { headers: { 'Idempotency-Key': payload.idempotencyKey } });
    return readTimelineItem(response.data);
  },
  async addInternalNote(ticketId: string, payload: AddInternalNotePayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/internal-notes`, {
      content: payload.content,
    }, { headers: { 'Idempotency-Key': payload.idempotencyKey } });
    return readTimelineItem(response.data);
  },
};
