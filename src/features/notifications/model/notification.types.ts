export interface NotificationDto {
  id: string;
  eventType: string | null;
  title: string | null;
  body: string | null;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface PagedNotificationsResult {
  items: NotificationDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  unreadCount: number;
}

export interface UnreadCountResponse {
  count: number;
}

export interface MarkNotificationReadResponse {
  id: string;
  isRead: boolean;
}

export interface MarkAllReadResponse {
  updatedCount: number;
}

export interface NotificationListParams {
  unreadOnly?: boolean;
  page?: number;
  pageSize?: number;
}
