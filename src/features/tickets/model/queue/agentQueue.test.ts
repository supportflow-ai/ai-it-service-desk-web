import { expect, it } from 'vitest';
import { agentQueueEmptyText, agentQueueScopeDescription, agentQueueScopes, defaultAgentQueueFilters } from './agentQueue';

it('limits the all-scope wording to the visible teams for agents', () => {
  expect(agentQueueScopeDescription('all', false)).toContain('nhóm hỗ trợ của bạn');
  expect(agentQueueScopeDescription('all', true)).toContain('Toàn bộ');
  expect(agentQueueEmptyText(false)).toContain('quản trị viên');
  expect(agentQueueEmptyText(true)).not.toContain('quản trị viên');
});

it('starts in the unassigned queue without changing the scope description for staff roles', () => {
  expect(defaultAgentQueueFilters.scope).toBe('unassigned');
  for (const { scope, description } of agentQueueScopes.filter(({ scope }) => scope !== 'all')) {
    expect(agentQueueScopeDescription(scope, false)).toBe(description);
    expect(agentQueueScopeDescription(scope, true)).toBe(description);
  }
});
