import type { TicketDto } from '@/features/tickets';

export function buildTicket(overrides: Partial<TicketDto> = {}): TicketDto {
  return {
    id: '10000000-0000-0000-0000-000000000001', ticketNumber: 'IT-2026-0001',
    title: 'Ticket A', description: 'Mô tả sự cố A đầy đủ.', categoryId: 'NET', status: 1,
    createdAt: '2026-10-19T00:00:00Z', requesterDepartmentId: null, revision: 7,
    // Owned by another account; tests that act as the owner set requesterId: buildUser().userId.
    requesterId: '00000000-0000-0000-0000-000000000009', assignedToId: null,
    priority: 'P3',
    ...overrides,
  };
}
