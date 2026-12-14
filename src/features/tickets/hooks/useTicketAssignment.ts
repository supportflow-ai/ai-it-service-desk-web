import { ticketCoreApi } from '../api/ticketCoreApi';
import { useTicketWrite } from './useTicketWrite';
import type { TransferTicketTeamPayload } from '../model/ticket.types';

interface AssignTicketVariables {
  agentId: string;
  expectedRevision: number;
}

export function useAssignTicket(ticketId: string) {
  return useTicketWrite({
    ticketId,
    action: 'assign',
    write: ({ agentId, expectedRevision }: AssignTicketVariables) => ticketCoreApi.assignTicket(ticketId, agentId, expectedRevision),
    change: 'state',
  });
}

export function useUnassignTicket(ticketId: string) {
  return useTicketWrite({ ticketId, action: 'unassign', write: (expectedRevision: number) => ticketCoreApi.unassignTicket(ticketId, expectedRevision), change: 'state' });
}

export function useTransferTicketTeam(ticketId: string) {
  return useTicketWrite({
    ticketId,
    action: 'transfer',
    write: (payload: TransferTicketTeamPayload) => ticketCoreApi.transferTeam(ticketId, payload),
    change: 'state',
  });
}
