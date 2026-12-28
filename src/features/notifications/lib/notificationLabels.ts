import type { NotificationDto } from '../model/notification.types';

export type NotificationTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const eventMeta: Record<string, { label: string; tone: NotificationTone }> = {
  TicketCreated: { label: 'Yêu cầu mới', tone: 'info' },
  TicketAssigned: { label: 'Phân công', tone: 'info' },
  TicketTransferred: { label: 'Chuyển nhóm', tone: 'info' },
  TicketCommentAdded: { label: 'Bình luận mới', tone: 'neutral' },
  TicketResolved: { label: 'Đã giải quyết', tone: 'success' },
  TicketPendingUser: { label: 'Chờ phản hồi', tone: 'warning' },
  SlaAtRisk: { label: 'Sắp vi phạm SLA', tone: 'warning' },
  SlaBreached: { label: 'Vi phạm SLA', tone: 'danger' },
};

export function getNotificationEventMeta(eventType: string | null): { label: string; tone: NotificationTone } {
  if (!eventType) return { label: 'Thông báo', tone: 'neutral' };
  return eventMeta[eventType] ?? { label: eventType, tone: 'neutral' };
}

export function getNotificationTargetPath(item: NotificationDto, isStaffMember: boolean): string | null {
  if (!item.entityId) return null;
  if (item.entityType === 'Ticket') {
    const id = encodeURIComponent(item.entityId);
    return isStaffMember ? `/agent-workspace/tickets/${id}` : `/requester-dashboard/tickets/${id}`;
  }
  return null;
}

export function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds >= 0 && diffSeconds < 60) return 'Vừa xong';
  if (diffSeconds >= 60 && diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} phút trước`;
  if (diffSeconds >= 3600 && diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} giờ trước`;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
