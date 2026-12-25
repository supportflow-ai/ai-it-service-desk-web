import { describe, expect, it } from 'vitest';
import { TicketStatus } from '../model/ticket.types';
import { defaultAgentQueueFilters, defaultMyTicketFilters } from '../model/queue/agentQueue';
import {
  parseAgentQueueSearch,
  parseMyTicketsSearch,
  queueReturnPath,
  toAgentQueueSearch,
  toMyTicketsSearch,
  workspaceTicketPath,
} from './agentQueueSearch';

describe('my tickets URL state', () => {
  it('uses defaults for empty or invalid parameters and round-trips query and status', () => {
    expect(parseMyTicketsSearch(new URLSearchParams())).toEqual(defaultMyTicketFilters);
    expect(parseMyTicketsSearch(new URLSearchParams('status=99&page=0&pageSize=7'))).toEqual(defaultMyTicketFilters);
    const filters = { query: 'VPN lỗi', status: TicketStatus.PendingUser, page: 2, pageSize: 20 };
    const search = toMyTicketsSearch(filters);
    expect(search.toString()).toBe('q=VPN+l%E1%BB%97i&status=3&page=2&pageSize=20');
    expect(parseMyTicketsSearch(search)).toEqual(filters);
    expect(toMyTicketsSearch(defaultMyTicketFilters).toString()).toBe('');
  });
});

describe('agent queue URL state', () => {
  it('uses the defaults for an empty or garbage query', () => {
    expect(parseAgentQueueSearch(new URLSearchParams())).toEqual(defaultAgentQueueFilters);
    expect(parseAgentQueueSearch(new URLSearchParams('scope=team&status=99&category=nope&priority=P9&sla=Late&sort=oldest&teamId=bad&assigneeId=123&page=-2&pageSize=7')))
      .toEqual(defaultAgentQueueFilters);
    expect(parseAgentQueueSearch(new URLSearchParams('status=1.5&page=2e3'))).toEqual(defaultAgentQueueFilters);
  });

  it('round-trips every supported filter and keeps the default URL clean', () => {
    const teamId = '00000000-0000-0000-0000-0000000000a1';
    const assigneeId = '00000000-0000-0000-0000-0000000000b2';
    const filters = {
      scope: 'all' as const,
      status: TicketStatus.InProgress,
      category: 'VPN' as const,
      priority: 'P1' as const,
      slaStatus: 'AtRisk' as const,
      sortByPriority: true,
      query: 'mất mạng',
      teamId,
      assigneeId,
      page: 3,
      pageSize: 20,
    };
    const search = toAgentQueueSearch(filters);
    expect(search.toString()).toBe(
      `scope=all&status=2&category=VPN&priority=P1&sla=AtRisk&sort=priority&q=m%E1%BA%A5t+m%E1%BA%A1ng&teamId=${teamId}&assigneeId=${assigneeId}&page=3&pageSize=20`,
    );
    expect(parseAgentQueueSearch(search)).toEqual(filters);
    expect(toAgentQueueSearch(defaultAgentQueueFilters).toString()).toBe('');
  });

  it('only returns to the queue, whatever router state it is given', () => {
    expect(queueReturnPath({ queueSearch: '?scope=all&page=2' })).toBe('/agent-workspace?scope=all&page=2');
    expect(queueReturnPath({ queueSearch: '' })).toBe('/agent-workspace');
    expect(queueReturnPath({ queueSearch: '//evil.example' })).toBe('/agent-workspace');
    expect(queueReturnPath({ queueSearch: '?a=1#frag' })).toBe('/agent-workspace');
    expect(queueReturnPath(null)).toBe('/agent-workspace');
  });

  it('builds the workspace path from the ticket id', () => {
    expect(workspaceTicketPath('10000000-0000-0000-0000-000000000001')).toBe('/agent-workspace/tickets/10000000-0000-0000-0000-000000000001');
  });
});
