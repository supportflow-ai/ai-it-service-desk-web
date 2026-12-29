import { hasAnyRole, isStaff } from '@/features/auth';
import type { User } from '@/features/auth';
import { TicketStatus } from './ticket.types';
import type { TicketAllowedActions, TicketAttachmentDto, TicketDto } from './ticket.types';
import { isTerminalStatus } from './ticketStatus';

// These are UI eligibility checks only. The server still authorizes each request.
// What the caller may do with a ticket comes from the backend's `allowedActions`, which already
// combines role, team lead status and ticket status; the frontend has no team data to recompute it.
// Without `allowedActions` nothing is offered. The three groups below are separate on the backend
// and stay separate here:
//   handle  - claim, resolve        : assigned agent, lead of the ticket's team, or Admin
//   manage  - assign, unassign, transfer : lead of the ticket's team, or Admin
//   owner   - update, close, reopen, cancel : the requester, or Admin

type TicketFacts = Pick<TicketDto, 'status' | 'requesterId' | 'allowedActions'>;
type TicketActions = Pick<TicketDto, 'allowedActions'>;

/**
 * Which screen a ticket is shown on. The requester screen offers only what the ticket's owner
 * may do and shows only public data (PRD US-021), even to a staff member viewing their own
 * request; staff actions and internal notes belong to the workspace.
 */
export type TicketView = 'requester' | 'workspace';

function isAllowed(ticket: TicketActions, action: keyof TicketAllowedActions) {
  return ticket.allowedActions?.[action] === true;
}

/**
 * Owner commands. The backend flag is true for the requester and for an Admin; the owner does it
 * from their own screen, and on the workspace only an Admin does it on their behalf.
 */
function mayActForOwner(user: User | null, ticket: TicketFacts, view: TicketView, action: keyof TicketAllowedActions) {
  if (!user || !isAllowed(ticket, action)) return false;
  return view === 'requester' ? ticket.requesterId === user.userId : hasAnyRole(user.roles, ['Admin']);
}

export function canOpenWorkspace(user: User | null) {
  return isStaff(user);
}

export function canAddInternalNote(user: User | null) {
  return isStaff(user);
}

/** Internal notes are shown and written only on the workspace, never on the requester screen. */
export function canSeeInternalNotes(user: User | null, view: TicketView) {
  return view === 'workspace' && canAddInternalNote(user);
}

// Handle group (workspace only).

export function canClaimTicket(ticket: TicketActions, view: TicketView) {
  return view === 'workspace' && isAllowed(ticket, 'claim');
}

export function canResolveTicket(ticket: TicketActions, view: TicketView) {
  return view === 'workspace' && isAllowed(ticket, 'resolve');
}

/** Pause an InProgress ticket (pend) and continue a paused one (resume): the handle group, workspace only. */
export function canPendTicket(ticket: TicketActions, view: TicketView) {
  return view === 'workspace' && isAllowed(ticket, 'pend');
}

export function canResumeTicket(ticket: TicketActions, view: TicketView) {
  return view === 'workspace' && isAllowed(ticket, 'resume');
}

// Owner group.

export function canCloseTicket(user: User | null, ticket: TicketFacts, view: TicketView) {
  return mayActForOwner(user, ticket, view, 'close');
}

export function canReopenTicket(user: User | null, ticket: TicketFacts, view: TicketView) {
  return mayActForOwner(user, ticket, view, 'reopen');
}

export function canCancelTicket(user: User | null, ticket: TicketFacts, view: TicketView) {
  return mayActForOwner(user, ticket, view, 'cancel');
}

/** The requester or an Admin, and only while nobody has taken the ticket (Submitted). */
export function canEditTicket(user: User | null, ticket: TicketFacts, view: TicketView) {
  return mayActForOwner(user, ticket, view, 'update');
}

// Manage group (workspace only; the assignment panel is not rendered on the requester screen).

/** Assign to an agent: the lead of the ticket's team or an Admin, on every ticket that has not ended. */
export function canAssignTicket(ticket: TicketActions) {
  return isAllowed(ticket, 'assign');
}

/**
 * Self-assign goes through the assign command, so it needs the manage right, not just claim, and
 * only takes a ticket nobody holds (Submitted).
 */
export function canSelfAssignTicket(ticket: Pick<TicketDto, 'status' | 'allowedActions'>) {
  return isAllowed(ticket, 'assign') && ticket.status === TicketStatus.Submitted;
}

export function canUnassignTicket(ticket: TicketActions) {
  return isAllowed(ticket, 'unassign');
}

/** Dispatch/transfer ticket to another support team (ADR-016). */
export function canTransferTicketTeam(ticket: TicketActions, view: TicketView = 'workspace') {
  return view === 'workspace' && isAllowed(ticket, 'transfer');
}

/**
 * Public comments and uploads (upload-url and confirm) are rejected on Closed and Cancelled
 * tickets (400). Internal notes and downloads are still accepted there.
 */
export function canAddPublicComment(ticket: Pick<TicketDto, 'status'>) {
  return !isTerminalStatus(ticket.status);
}

export function canAttachFiles(ticket: Pick<TicketDto, 'status'>) {
  return !isTerminalStatus(ticket.status);
}

/** Matches DeleteTicketAttachmentUseCase: only the uploader or an Admin may delete an attachment. */
export function canDeleteAttachment(user: User | null, attachment: Pick<TicketAttachmentDto, 'uploadedBy'>) {
  return !!user && (hasAnyRole(user.roles, ['Admin']) || attachment.uploadedBy === user.userId);
}

/** Matches TriageTicketUseCase + Ticket.EnsureCanTriage(): staff only, before Resolved/Closed/Cancelled. */
export function canManualTriageTicket(user: User | null, ticket: Pick<TicketDto, 'status'>, view: TicketView) {
  return view === 'workspace' && isStaff(user) && !isTerminalStatus(ticket.status) && ticket.status !== TicketStatus.Resolved;
}
