import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth';
import { ticketCoreApi } from '../api/ticketCoreApi';
import { ticketKeys } from '../api/ticketQueries';
import { isTicketId } from '../validation/ticketId';
import { ticketCommentApi } from '../api/ticketCommentApi';
import type { AgentQueueFilters } from '../model/ticket.types';

export function useTicket(id: string) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.detail(sessionVersion, id),
    queryFn: ({ signal }) => ticketCoreApi.getTicketById(id, signal),
    enabled: status === 'authenticated' && isTicketId(id),
  });
}

export function useTickets(page: number, pageSize: number) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.list(sessionVersion, page, pageSize),
    queryFn: ({ signal }) => ticketCoreApi.getMyTickets(page, pageSize, signal),
    enabled: status === 'authenticated',
  });
}

export function useTicketTimeline(ticketId: string) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.timeline(sessionVersion, ticketId),
    queryFn: ({ signal }) => ticketCommentApi.getTicketTimeline(ticketId, signal),
    enabled: status === 'authenticated' && isTicketId(ticketId),
  });
}

export function useAgentQueue(filters: AgentQueueFilters) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.queue(sessionVersion, filters),
    queryFn: ({ signal }) => ticketCoreApi.getAgentQueue(filters, signal),
    enabled: status === 'authenticated',
  });
}
