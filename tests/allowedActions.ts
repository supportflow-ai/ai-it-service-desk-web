import { TicketStatus } from '../src/features/tickets/model/ticket.types';
import type { TicketAllowedActions } from '../src/features/tickets/model/ticket.types';

interface TicketState {
  status: TicketStatus;
  requesterId: string;
  assignedToId: string | null;
}

interface CallerContext {
  /** The caller leads the ticket's support team. Only counts for a non-Admin staff member on a ticket that has not ended. */
  lead?: boolean;
  /** The caller is a member of the ticket's team (matters only on their own Submitted ticket). */
  member?: boolean;
  /** The ticket has a support team (a Submitted ticket of someone else is claimable only then). */
  hasTeam?: boolean;
}

/**
 * Mirrors TicketPermissions.EvaluateAllowedActionsAsync of the backend (dev 321fa72), so a test can
 * give a ticket the flags the backend would send to this caller. The UI never computes these.
 */
export function allowedActionsFor(
  roles: readonly string[],
  userId: string,
  ticket: TicketState,
  { lead = false, member = true, hasTeam = true }: CallerContext = {},
): TicketAllowedActions {
  const isAdmin = roles.includes('Admin');
  const isStaff = isAdmin || roles.includes('Agent');
  const { status } = ticket;
  const isOwner = ticket.requesterId === userId;
  const canActAsOwner = isOwner || isAdmin;
  const isEnded = status === TicketStatus.Resolved || status === TicketStatus.Closed || status === TicketStatus.Cancelled;
  const isTeamLead = isStaff && !isAdmin && !isEnded && lead;
  const canManageTeam = isAdmin || isTeamLead;
  const canHandle = canManageTeam || ticket.assignedToId === userId;

  let claim = false;
  if (isStaff) {
    if (status === TicketStatus.Submitted) {
      claim = isAdmin || ticket.assignedToId === userId || isTeamLead || (isOwner ? member : hasTeam);
    } else if (status === TicketStatus.Assigned) {
      claim = ticket.assignedToId === userId || isAdmin;
    }
  }

  return {
    claim,
    resolve: isStaff && (status === TicketStatus.InProgress || status === TicketStatus.PendingExternal) && canHandle,
    pend: isStaff && status === TicketStatus.InProgress && canHandle,
    resume: isStaff && (status === TicketStatus.PendingUser || status === TicketStatus.PendingExternal) && canHandle,
    assign: isStaff && !isEnded && canManageTeam,
    unassign: isStaff && status === TicketStatus.Assigned && ticket.assignedToId !== null && canManageTeam,
    transfer: isStaff && !isEnded && canManageTeam,
    update: canActAsOwner && status === TicketStatus.Submitted,
    reopen: canActAsOwner && status === TicketStatus.Resolved,
    close: canActAsOwner && status === TicketStatus.Resolved,
    cancel: canActAsOwner && status === TicketStatus.Submitted,
  };
}
