import { apiClient } from '@/shared/api/apiClient';
import type {
  MarkAllReadResponse,
  MarkNotificationReadResponse,
  NotificationListParams,
  PagedNotificationsResult,
  UnreadCountResponse,
} from '../model/notification.types';
import {
  readMarkAllRead,
  readMarkNotificationRead,
  readPagedNotifications,
  readUnreadCount,
} from './notificationContract';

export const notificationApi = {
  async getNotifications(params: NotificationListParams = {}, signal?: AbortSignal): Promise<PagedNotificationsResult> {
    const response = await apiClient.get<unknown>('/notifications', {
      params: {
        unreadOnly: params.unreadOnly ?? false,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 20,
      },
      signal,
    });
    return readPagedNotifications(response.data);
  },

  async getUnreadCount(signal?: AbortSignal): Promise<UnreadCountResponse> {
    const response = await apiClient.get<unknown>('/notifications/unread-count', { signal });
    return readUnreadCount(response.data);
  },

  async markRead(id: string): Promise<MarkNotificationReadResponse> {
    const response = await apiClient.post<unknown>(`/notifications/${encodeURIComponent(id)}/read`);
    return readMarkNotificationRead(response.data);
  },

  async markAllRead(): Promise<MarkAllReadResponse> {
    const response = await apiClient.post<unknown>('/notifications/read-all');
    return readMarkAllRead(response.data);
  },
};
