import { describeCommandError } from '../lib/ticketCommandError';
import { ticketCoreApi } from '../api/ticketCoreApi';
import { useTicketStateWritePending, useTicketWrite } from './useTicketWrite';
import type { PendingTicketStatus, TriageTicketPayload } from '../model/ticket.types';

export function useClaimTicket(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'claim', write: (expectedRevision: number) => ticketCoreApi.claimTicket(ticketId, expectedRevision), change: 'state' });
}

export interface ResolveTicketVariables {
  expectedRevision: number;
  resolutionNote?: string;
}

export function useResolveTicket(ticketId: string) {
  return useTicketWrite({
    ticketId,
    action: 'resolve',
    write: (variables: number | ResolveTicketVariables) => (
      typeof variables === 'number'
        ? ticketCoreApi.resolveTicket(ticketId, variables)
        : ticketCoreApi.resolveTicket(ticketId, variables.expectedRevision, variables.resolutionNote)
    ),
    change: 'state',
  });
}

export function useCloseTicket(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'close', write: (expectedRevision: number) => ticketCoreApi.closeTicket(ticketId, expectedRevision), change: 'state' });
}

export function useReopenTicket(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'reopen', write: (expectedRevision: number) => ticketCoreApi.reopenTicket(ticketId, expectedRevision), change: 'state' });
}

export function useCancelTicket(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'cancel', write: (expectedRevision: number) => ticketCoreApi.cancelTicket(ticketId, expectedRevision), change: 'state' });
}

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
    write: ({ status, expectedRevision }: PendTicketVariables) => ticketCoreApi.pendTicket(ticketId, status, expectedRevision),
    change: 'state',
  });
}

export function useResumeTicket(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'resume', write: (expectedRevision: number) => ticketCoreApi.resumeTicket(ticketId, expectedRevision), change: 'state' });
}

export function useTriageTicket(ticketId: string) {
  return useTicketWrite({
    ticketId,
    action: 'triage',
    write: (payload: TriageTicketPayload) => ticketCoreApi.triageTicket(ticketId, payload),
    change: 'state',
  });
}

export function useTicketLifecycle(ticketId: string, revision: number) {
  const actions = {
    claim: useClaimTicket(ticketId),
    resolve: useResolveTicket(ticketId),
    pend: usePendTicket(ticketId),
    resume: useResumeTicket(ticketId),
    close: useCloseTicket(ticketId),
    reopen: useReopenTicket(ticketId),
    cancel: useCancelTicket(ticketId),
  };
  type Action = keyof typeof actions;
  const keys = Object.keys(actions) as Action[];
  const pendingAction = keys.find((key) => actions[key].isPending);
  const failed = keys.find((key) => actions[key].isError);

  // Keep errors from the current command only. Reload clears them all.
  function reset(except?: Action) {
    for (const key of keys) if (key !== except) actions[key].reset();
  }

  return {
    pendingAction,
    isPending: useTicketStateWritePending(ticketId),
    failure: failed ? describeCommandError(failed, actions[failed].error) : null,
    reset,
    run(command: Exclude<Action, 'pend' | 'resolve'>, onSettled?: () => void) {
      reset(command);
      actions[command].mutate(revision, onSettled ? { onSettled } : undefined);
    },
    resolve(resolutionNote?: string, onSettled?: () => void) {
      reset('resolve');
      actions.resolve.mutate({ expectedRevision: revision, resolutionNote }, onSettled ? { onSettled } : undefined);
    },
    pend(status: PendingTicketStatus, onSettled: () => void) {
      reset('pend');
      actions.pend.mutate({ status, expectedRevision: revision }, { onSettled });
    },
  };
}
