import { describe, expect, it } from 'vitest';
import type { User } from '@/features/auth';
import { TicketStatus } from './ticket.types';
import type { TicketAllowedActions } from './ticket.types';
import {
  canAddInternalNote,
  canAddPublicComment,
  canAssignTicket,
  canAttachFiles,
  canCancelTicket,
  canClaimTicket,
  canCloseTicket,
  canEditTicket,
  canOpenWorkspace,
  canReopenTicket,
  canResolveTicket,
  canSeeInternalNotes,
  canSelfAssignTicket,
  canTransferTicketTeam,
  canUnassignTicket,
} from './ticketPermissions';

function userWith(roles: User['roles']): User {
  return { userId: `user-${roles.join('-')}`, email: 'synthetic@example.invalid', fullName: null, roles };
}

const requester = userWith(['Requester']);
const agent = userWith(['Agent']);
const admin = userWith(['Admin']);
const unknownRole = userWith([]);

/** Every flag false, then the ones the backend grants: the backend decides, the UI only reads. */
function actions(...granted: (keyof TicketAllowedActions)[]): TicketAllowedActions {
  const all: TicketAllowedActions = {
    claim: false, resolve: false, pend: false, resume: false, assign: false, unassign: false,
    transfer: false, update: false, reopen: false, close: false, cancel: false,
  };
  for (const key of granted) all[key] = true;
  return all;
}

/** A ticket owned by someone other than every user above. Without `allowed` the backend sent no allowedActions. */
function ticket(status: TicketStatus, requesterId = 'someone-else', allowed?: TicketAllowedActions) {
  return { status, requesterId, allowedActions: allowed };
}

describe('ticketPermissions', () => {
  it('allows agent and admin to open workspace and add internal notes', () => {
    expect(canOpenWorkspace(agent)).toBe(true);
    expect(canAddInternalNote(admin)).toBe(true);
    expect(canOpenWorkspace(requester)).toBe(false);
    expect(canAddInternalNote(requester)).toBe(false);
    expect(canOpenWorkspace(null)).toBe(false);
    expect(canAddInternalNote(null)).toBe(false);
  });

  it('shows internal notes on the workspace only, never on the requester screen', () => {
    expect(canSeeInternalNotes(agent, 'workspace')).toBe(true);
    expect(canSeeInternalNotes(agent, 'requester')).toBe(false);
    expect(canSeeInternalNotes(admin, 'requester')).toBe(false);
    expect(canSeeInternalNotes(requester, 'workspace')).toBe(false);
  });

  it('offers nothing when the backend sent no allowedActions, whatever the role', () => {
    const bare = ticket(TicketStatus.Submitted);
    expect(canClaimTicket(bare, 'workspace')).toBe(false);
    expect(canResolveTicket(bare, 'workspace')).toBe(false);
    expect(canAssignTicket(bare)).toBe(false);
    expect(canSelfAssignTicket(bare)).toBe(false);
    expect(canUnassignTicket(bare)).toBe(false);
    expect(canTransferTicketTeam(bare)).toBe(false);
    for (const user of [requester, agent, admin]) {
      expect(canEditTicket(user, ticket(TicketStatus.Submitted, user.userId), 'requester')).toBe(false);
      expect(canCancelTicket(user, ticket(TicketStatus.Submitted, user.userId), 'requester')).toBe(false);
      expect(canCloseTicket(user, ticket(TicketStatus.Resolved, user.userId), 'requester')).toBe(false);
      expect(canReopenTicket(user, ticket(TicketStatus.Resolved, user.userId), 'requester')).toBe(false);
    }
  });

  describe('handle group (claim, resolve)', () => {
    it('follows the backend flags on the workspace', () => {
      expect(canClaimTicket(ticket(TicketStatus.Submitted, 'x', actions('claim')), 'workspace')).toBe(true);
      expect(canClaimTicket(ticket(TicketStatus.Submitted, 'x', actions('resolve')), 'workspace')).toBe(false);
      expect(canResolveTicket(ticket(TicketStatus.InProgress, 'x', actions('resolve')), 'workspace')).toBe(true);
      expect(canResolveTicket(ticket(TicketStatus.InProgress, 'x', actions('claim')), 'workspace')).toBe(false);
    });

    it('resolves from PendingExternal when the backend allows it', () => {
      expect(canResolveTicket(ticket(TicketStatus.PendingExternal, 'x', actions('resolve')), 'workspace')).toBe(true);
      expect(canResolveTicket(ticket(TicketStatus.PendingExternal, 'x', actions()), 'workspace')).toBe(false);
    });

    it('is never offered on the requester screen, even to a staff member viewing their own request', () => {
      const own = ticket(TicketStatus.InProgress, agent.userId, actions('claim', 'resolve'));
      expect(canClaimTicket(own, 'requester')).toBe(false);
      expect(canResolveTicket(own, 'requester')).toBe(false);
    });
  });

  describe('manage group (assign, unassign, transfer)', () => {
    it('follows the backend flags, each on its own', () => {
      expect(canAssignTicket(ticket(TicketStatus.Assigned, 'x', actions('assign')))).toBe(true);
      expect(canAssignTicket(ticket(TicketStatus.Assigned, 'x', actions('unassign', 'transfer')))).toBe(false);
      expect(canUnassignTicket(ticket(TicketStatus.Assigned, 'x', actions('unassign')))).toBe(true);
      expect(canUnassignTicket(ticket(TicketStatus.Assigned, 'x', actions('assign', 'transfer')))).toBe(false);
      expect(canTransferTicketTeam(ticket(TicketStatus.Assigned, 'x', actions('transfer')))).toBe(true);
      expect(canTransferTicketTeam(ticket(TicketStatus.Assigned, 'x', actions('assign', 'unassign')))).toBe(false);
    });

    it('offers transfer on the workspace only', () => {
      const allowed = ticket(TicketStatus.Submitted, 'x', actions('transfer'));
      expect(canTransferTicketTeam(allowed, 'workspace')).toBe(true);
      expect(canTransferTicketTeam(allowed, 'requester')).toBe(false);
    });

    it('offers self-assign only with the assign right and only on a ticket nobody holds', () => {
      expect(canSelfAssignTicket(ticket(TicketStatus.Submitted, 'x', actions('assign')))).toBe(true);
      expect(canSelfAssignTicket(ticket(TicketStatus.Assigned, 'x', actions('assign')))).toBe(false);
      // A plain agent may claim a Submitted ticket but not assign it: no assign flag, no self-assign.
      expect(canSelfAssignTicket(ticket(TicketStatus.Submitted, 'x', actions('claim')))).toBe(false);
    });
  });

  describe('groups stay independent', () => {
    it('an assigned agent who is not team lead can handle but not manage', () => {
      const assignedAgent = ticket(TicketStatus.InProgress, 'x', actions('resolve', 'pend'));
      expect(canResolveTicket(assignedAgent, 'workspace')).toBe(true);
      expect(canAssignTicket(assignedAgent)).toBe(false);
      expect(canTransferTicketTeam(assignedAgent)).toBe(false);
    });

    it('a lead who does not hold the ticket can manage but not resolve it', () => {
      const lead = ticket(TicketStatus.Submitted, 'x', actions('assign', 'transfer', 'claim'));
      expect(canAssignTicket(lead)).toBe(true);
      expect(canTransferTicketTeam(lead)).toBe(true);
      expect(canResolveTicket(lead, 'workspace')).toBe(false);
    });

    it('manage and handle rights do not grant owner commands', () => {
      const staff = ticket(TicketStatus.Resolved, 'someone-else', actions('claim', 'resolve', 'assign', 'unassign', 'transfer'));
      expect(canCloseTicket(agent, staff, 'workspace')).toBe(false);
      expect(canReopenTicket(admin, staff, 'workspace')).toBe(false);
      expect(canEditTicket(admin, staff, 'workspace')).toBe(false);
    });
  });

  describe('owner group (update, close, reopen, cancel)', () => {
    it('gives the owner their commands on their own screen, whatever their role', () => {
      for (const user of [requester, agent, admin, userWith(['Requester', 'Agent'])]) {
        const resolved = ticket(TicketStatus.Resolved, user.userId, actions('close', 'reopen'));
        const submitted = ticket(TicketStatus.Submitted, user.userId, actions('update', 'cancel'));
        expect(canCloseTicket(user, resolved, 'requester')).toBe(true);
        expect(canReopenTicket(user, resolved, 'requester')).toBe(true);
        expect(canCancelTicket(user, submitted, 'requester')).toBe(true);
        expect(canEditTicket(user, submitted, 'requester')).toBe(true);
      }
    });

    it('does not offer them to someone who does not own the ticket on the requester screen', () => {
      for (const user of [requester, agent, admin]) {
        expect(canCloseTicket(user, ticket(TicketStatus.Resolved, 'someone-else', actions('close')), 'requester')).toBe(false);
        expect(canCancelTicket(user, ticket(TicketStatus.Submitted, 'someone-else', actions('cancel')), 'requester')).toBe(false);
        expect(canEditTicket(user, ticket(TicketStatus.Submitted, 'someone-else', actions('update')), 'requester')).toBe(false);
      }
    });

    it('lets only an admin act for the owner on the workspace, and only with the backend flag', () => {
      const resolved = ticket(TicketStatus.Resolved, 'someone-else', actions('close', 'reopen'));
      const submitted = ticket(TicketStatus.Submitted, 'someone-else', actions('update', 'cancel'));
      expect(canCloseTicket(admin, resolved, 'workspace')).toBe(true);
      expect(canReopenTicket(admin, resolved, 'workspace')).toBe(true);
      expect(canCancelTicket(admin, submitted, 'workspace')).toBe(true);
      expect(canEditTicket(admin, submitted, 'workspace')).toBe(true);
      expect(canCloseTicket(agent, ticket(TicketStatus.Resolved, agent.userId, actions('close')), 'workspace')).toBe(false);
      expect(canCancelTicket(agent, ticket(TicketStatus.Submitted, agent.userId, actions('cancel')), 'workspace')).toBe(false);
      expect(canCloseTicket(admin, ticket(TicketStatus.Resolved, 'someone-else', actions()), 'workspace')).toBe(false);
    });

    it('offers nothing when the backend flag is false, even for the owner', () => {
      expect(canCloseTicket(requester, ticket(TicketStatus.InProgress, requester.userId, actions()), 'requester')).toBe(false);
      expect(canReopenTicket(requester, ticket(TicketStatus.Closed, requester.userId, actions()), 'requester')).toBe(false);
      expect(canCancelTicket(requester, ticket(TicketStatus.Assigned, requester.userId, actions()), 'requester')).toBe(false);
      expect(canEditTicket(requester, ticket(TicketStatus.Assigned, requester.userId, actions()), 'requester')).toBe(false);
    });
  });

  it('takes no public comment or new file on a closed or cancelled ticket', () => {
    for (const status of [TicketStatus.Closed, TicketStatus.Cancelled]) {
      expect(canAddPublicComment(ticket(status))).toBe(false);
      expect(canAttachFiles(ticket(status))).toBe(false);
    }
    for (const status of [TicketStatus.Submitted, TicketStatus.InProgress, TicketStatus.Resolved]) {
      expect(canAddPublicComment(ticket(status))).toBe(true);
      expect(canAttachFiles(ticket(status))).toBe(true);
    }
  });

  it('grants no owner command to unknown roles or anonymous users', () => {
    for (const user of [unknownRole, null]) {
      expect(canCloseTicket(user, ticket(TicketStatus.Resolved, 'someone-else', actions('close')), 'workspace')).toBe(false);
      expect(canCancelTicket(user, ticket(TicketStatus.Submitted, 'someone-else', actions('cancel')), 'requester')).toBe(false);
      expect(canEditTicket(user, ticket(TicketStatus.Submitted, 'someone-else', actions('update')), 'requester')).toBe(false);
    }
  });
});
