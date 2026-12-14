import type { User } from '@/features/auth';
import type { TicketDto } from './ticket.types';
import {
  canCancelTicket,
  canClaimTicket,
  canCloseTicket,
  canEditTicket,
  canPendTicket,
  canReopenTicket,
  canResolveTicket,
  canResumeTicket,
} from './ticketPermissions';
import type { TicketView } from './ticketPermissions';

export function ticketCommands(user: User | null, ticket: TicketDto, view: TicketView) {
  return {
    claim: canClaimTicket(ticket, view),
    resolve: canResolveTicket(ticket, view),
    pend: canPendTicket(ticket, view),
    resume: canResumeTicket(ticket, view),
    close: canCloseTicket(user, ticket, view),
    reopen: canReopenTicket(user, ticket, view),
    cancel: canCancelTicket(user, ticket, view),
    edit: canEditTicket(user, ticket, view),
  };
}

export type TicketCommand = keyof ReturnType<typeof ticketCommands>;
