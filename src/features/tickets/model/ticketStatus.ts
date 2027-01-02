import { ticketStatusLabels } from '@/shared/lib/ticketStatusLabels';
import { TicketStatus } from './ticket.types';

export const ticketStatusMeta = {
  [TicketStatus.Draft]: { label: ticketStatusLabels.Draft, color: 'default' },
  [TicketStatus.Submitted]: { label: ticketStatusLabels.Submitted, color: 'blue' },
  [TicketStatus.InProgress]: { label: ticketStatusLabels.InProgress, color: 'processing' },
  [TicketStatus.PendingUser]: { label: ticketStatusLabels.PendingUser, color: 'warning' },
  [TicketStatus.Resolved]: { label: ticketStatusLabels.Resolved, color: 'success' },
  [TicketStatus.Closed]: { label: ticketStatusLabels.Closed, color: 'default' },
  [TicketStatus.Cancelled]: { label: ticketStatusLabels.Cancelled, color: 'default' },
  [TicketStatus.Triaged]: { label: ticketStatusLabels.Triaged, color: 'blue' },
  [TicketStatus.Assigned]: { label: ticketStatusLabels.Assigned, color: 'blue' },
  [TicketStatus.PendingExternal]: { label: ticketStatusLabels.PendingExternal, color: 'warning' },
} satisfies Record<TicketStatus, { label: string; color: string }>;

/** Closed and Cancelled end the lifecycle: no transition or assignment command accepts them. */
export function isTerminalStatus(status: TicketStatus) {
  return status === TicketStatus.Closed || status === TicketStatus.Cancelled;
}
