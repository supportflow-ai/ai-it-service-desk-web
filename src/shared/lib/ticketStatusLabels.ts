/** Shared Vietnamese labels for backend ticket status enum names (single source of truth). */
export const ticketStatusLabels = {
  Draft: 'Bản nháp',
  Submitted: 'Đã gửi',
  InProgress: 'Đang xử lý',
  PendingUser: 'Chờ phản hồi',
  Resolved: 'Đã giải quyết',
  Closed: 'Đã đóng',
  Cancelled: 'Đã hủy',
  Triaged: 'Đã phân loại',
  Assigned: 'Đã phân công',
  PendingExternal: 'Chờ đối tác',
} as const;

export function formatTicketStatusLabel(status: string): string {
  return Object.prototype.hasOwnProperty.call(ticketStatusLabels, status)
    ? ticketStatusLabels[status as keyof typeof ticketStatusLabels]
    : status;
}
