import { it, expect } from 'vitest';
import { readTicket } from './ticketCoreContract';
import { ticket } from '../../../../tests/contracts/synthetic.json';

it('reads backend UTC and nullable fields and permits missing optional SLA', () => {
  expect(readTicket(ticket).createdAt).toBe('2026-01-02T03:04:05Z');
  expect(readTicket(ticket).sla).toBeUndefined();
  expect(readTicket({ ...ticket, sla: undefined }).categoryId).toBe('NET');
  for (const invalid of [{ createdAt: 'invalid' }, { categoryId: 'unknown' }, { assignedToId: undefined }]) {
    expect(() => readTicket({ ...ticket, ...invalid })).toThrow();
  }
});
