import { ticketApi } from '../api/ticketApi';
import type { PendingTicketStatus } from '../model/ticket.types';
import { useTicketWrite } from './useTicketWrite';

export interface PendTicketVariables {
  /** Why the ticket waits: for the requester (PendingUser) or for a third party (PendingExternal). */
  status: PendingTicketStatus;
  /** The revision on screen, so a ticket changed by someone else meanwhile is rejected (409). */
  expectedRevision: number;
}

export function usePendTicket(ticketId: string) {
  return useTicketWrite({
    ticketId,
    action: 'pend',
    write: ({ status, expectedRevision }: PendTicketVariables) => ticketApi.pendTicket(ticketId, status, expectedRevision),
    change: 'state',
  });
}
