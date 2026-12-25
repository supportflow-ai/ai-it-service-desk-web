import { isRecord } from '@/shared/lib/guards';
import {
  AGENT_QUEUE_PAGE_SIZES,
  agentQueueScopes,
  agentQueueStatusOptions,
  defaultAgentQueueFilters,
  defaultMyTicketFilters,
  myTicketStatusOptions,
} from '../model/queue/agentQueue';
import { SlaQueueStatus, TicketCategory, TicketPriority } from '../model/ticket.types';
import type { AgentQueueFilters, MyTicketFilters } from '../model/ticket.types';

export const AGENT_QUEUE_PATH = '/agent-workspace';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SEARCH_LENGTH = 200;

export function workspaceTicketPath(ticketId: string) {
  return `${AGENT_QUEUE_PATH}/tickets/${encodeURIComponent(ticketId)}`;
}

function positiveInt(value: string | null) {
  if (value === null || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= 1 && Number.isSafeInteger(parsed) ? parsed : null;
}

function parseUuid(value: string | null): string | null {
  const trimmed = value?.trim() ?? '';
  return UUID_PATTERN.test(trimmed) ? trimmed : null;
}

function parseQueryText(value: string | null): string {
  return (value ?? '').trim().slice(0, MAX_SEARCH_LENGTH);
}

/** Reads `/tickets/me` filters from the URL; anything unknown falls back to the default. */
export function parseMyTicketsSearch(params: URLSearchParams): MyTicketFilters {
  const statusNumber = positiveInt(params.get('status'));
  const status = myTicketStatusOptions.find((option) => option === statusNumber);
  const pageSize = AGENT_QUEUE_PAGE_SIZES.find((size) => size === positiveInt(params.get('pageSize')));
  return {
    query: parseQueryText(params.get('q')),
    status: status ?? null,
    page: positiveInt(params.get('page')) ?? 1,
    pageSize: pageSize ?? defaultMyTicketFilters.pageSize,
  };
}

export function toMyTicketsSearch(filters: MyTicketFilters): URLSearchParams {
  const params = new URLSearchParams();
  const query = parseQueryText(filters.query);
  if (query) params.set('q', query);
  if (filters.status !== null) params.set('status', String(filters.status));
  if (filters.page !== 1) params.set('page', String(filters.page));
  if (filters.pageSize !== defaultMyTicketFilters.pageSize) params.set('pageSize', String(filters.pageSize));
  return params;
}

/** Reads queue filters from the URL; anything unknown falls back to the default. */
export function parseAgentQueueSearch(params: URLSearchParams): AgentQueueFilters {
  const scope = agentQueueScopes.find((item) => item.scope === params.get('scope'))?.scope;
  const statusNumber = positiveInt(params.get('status'));
  const status = agentQueueStatusOptions.find((option) => option === statusNumber);
  const category = Object.values(TicketCategory).find((value) => value === params.get('category'));
  const priority = Object.values(TicketPriority).find((value) => value === params.get('priority'));
  const slaStatus = Object.values(SlaQueueStatus).find((value) => value === params.get('sla'));
  const pageSize = AGENT_QUEUE_PAGE_SIZES.find((size) => size === positiveInt(params.get('pageSize')));
  return {
    scope: scope ?? defaultAgentQueueFilters.scope,
    status: status ?? null,
    category: category ?? null,
    priority: priority ?? null,
    slaStatus: slaStatus ?? null,
    sortByPriority: params.get('sort') === 'priority',
    query: parseQueryText(params.get('q')),
    teamId: parseUuid(params.get('teamId')),
    assigneeId: parseUuid(params.get('assigneeId')),
    page: positiveInt(params.get('page')) ?? 1,
    pageSize: pageSize ?? defaultAgentQueueFilters.pageSize,
  };
}

/** Writes only values that differ from the defaults, so the plain queue URL stays clean. */
export function toAgentQueueSearch(filters: AgentQueueFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.scope !== defaultAgentQueueFilters.scope) params.set('scope', filters.scope);
  if (filters.status !== null) params.set('status', String(filters.status));
  if (filters.category !== null) params.set('category', filters.category);
  if (filters.priority !== null) params.set('priority', filters.priority);
  if (filters.slaStatus !== null) params.set('sla', filters.slaStatus);
  if (filters.sortByPriority) params.set('sort', 'priority');
  const query = parseQueryText(filters.query);
  if (query) params.set('q', query);
  if (filters.teamId) params.set('teamId', filters.teamId);
  if (filters.assigneeId) params.set('assigneeId', filters.assigneeId);
  if (filters.page !== 1) params.set('page', String(filters.page));
  if (filters.pageSize !== defaultAgentQueueFilters.pageSize) params.set('pageSize', String(filters.pageSize));
  return params;
}

/** Router state carried from a queue row to the workspace. */
export interface QueueReturnState {
  queueSearch: string;
}

/** The queue URL to go back to; only a search string is accepted, so it cannot leave the queue. */
export function queueReturnPath(state: unknown) {
  if (isRecord(state) && typeof state.queueSearch === 'string' && /^\?[^#]*$/.test(state.queueSearch)) {
    return `${AGENT_QUEUE_PATH}${state.queueSearch}`;
  }
  return AGENT_QUEUE_PATH;
}
