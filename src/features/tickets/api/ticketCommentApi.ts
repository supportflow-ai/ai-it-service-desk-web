import { apiClient } from '@/shared/api/apiClient';
import type { AddCommentPayload, AddInternalNotePayload } from '../model/ticket.types';
import { readTimeline, readTimelineItem } from './ticketCommentContract';

export const ticketCommentApi = {
  async getTicketTimeline(ticketId: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(ticketId)}/timeline`, { signal });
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
