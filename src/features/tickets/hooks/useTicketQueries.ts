import { useQuery } from '@tanstack/react-query';
import { isStaff, useAuth } from '@/features/auth';
import { ticketCoreApi } from '../api/ticketCoreApi';
import { ticketKeys } from '../api/ticketQueries';
import { isTicketId } from '../validation/ticketId';
import { ticketCommentApi } from '../api/ticketCommentApi';
import type { AgentQueueFilters, TicketStatus } from '../model/ticket.types';

export function useTicket(id: string) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.detail(sessionVersion, id),
    queryFn: ({ signal }) => ticketCoreApi.getTicketById(id, signal),
    enabled: status === 'authenticated' && isTicketId(id),
  });
}

export function useTickets(page: number, pageSize: number, filters?: { query?: string; status?: TicketStatus | null }) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.list(sessionVersion, page, pageSize, filters),
    queryFn: ({ signal }) => ticketCoreApi.getMyTickets(page, pageSize, signal, filters),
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

export function useSimilarTickets(ticketId: string, limit = 5) {
  const { sessionVersion, status, user } = useAuth();
  return useQuery({
    queryKey: ticketKeys.similar(sessionVersion, ticketId, limit),
    queryFn: ({ signal }) => ticketCoreApi.getSimilarTickets(ticketId, limit, signal),
    enabled: status === 'authenticated' && isStaff(user) && isTicketId(ticketId),
  });
}

export function useSlaPolicies(enabled = true) {
  const { sessionVersion, status, user } = useAuth();
  return useQuery({
    queryKey: ticketKeys.slaPolicies(sessionVersion),
    queryFn: ({ signal }) => ticketCoreApi.getSlaPolicies(signal),
    enabled: enabled && status === 'authenticated' && isStaff(user),
    staleTime: 10 * 60 * 1000,
  });
}
