import { expect, it } from 'vitest';
import { buildTicket } from '../../../../../tests/builders/ticketBuilder';
import { agentName, assignmentLabel } from './assignment';

it('distinguishes unassigned, own and unknown assignees without a directory', () => {
  expect(assignmentLabel(buildTicket(), undefined)).toBe('Chưa phân công');
  const ticket = buildTicket({ assignedToId: 'a' });
  expect(assignmentLabel(ticket, 'a')).toBe('Bạn');
  expect(assignmentLabel(ticket, 'b')).toBe('Đã phân công');
  expect(assignmentLabel(ticket, 'b', [{ userId: 'a', fullName: 'An' }])).toBe('An');
});

it('uses a short id for unnamed agents', () => {
  expect(agentName({ userId: '12345678-abcd', fullName: null })).toBe('Kỹ thuật viên chưa có tên (12345678)');
});
