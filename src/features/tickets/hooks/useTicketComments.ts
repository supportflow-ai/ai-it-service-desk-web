import type { AddCommentPayload, AddInternalNotePayload } from '../model/ticket.types';
import { ticketCommentApi } from '../api/ticketCommentApi';
import { useTicketWrite } from './useTicketWrite';

export function useAddComment(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'add-comment', write: (payload: AddCommentPayload) => ticketCommentApi.addComment(ticketId, payload), change: 'publicComment' });
}

export function useAddInternalNote(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'add-internal-note', write: (payload: AddInternalNotePayload) => ticketCommentApi.addInternalNote(ticketId, payload), change: 'internalNote' });
}
