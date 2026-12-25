import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionStore, useAuth } from '@/features/auth';
import { AppError } from '@/shared/api/httpError';
import { notificationApi } from '../api/notificationApi';
import { notificationKeys } from '../api/notificationQueries';

export const NOTIFICATION_PAGE_SIZE = 20;
const UNREAD_POLL_INTERVAL_MS = 30_000;

export function useUnreadNotificationCount() {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: notificationKeys.unreadCount(sessionVersion),
    queryFn: ({ signal }) => notificationApi.getUnreadCount(signal),
    enabled: status === 'authenticated',
    refetchInterval: status === 'authenticated' ? UNREAD_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
    retry: false,
    staleTime: 10_000,
  });
}

export function useNotifications(unreadOnly: boolean, page: number, open: boolean) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: notificationKeys.list(sessionVersion, unreadOnly, page, NOTIFICATION_PAGE_SIZE),
    queryFn: ({ signal }) => notificationApi.getNotifications({
      unreadOnly,
      page,
      pageSize: NOTIFICATION_PAGE_SIZE,
    }, signal),
    enabled: status === 'authenticated' && open,
    retry: false,
  });
}

export function useMarkNotificationRead() {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...notificationKeys.all(sessionVersion), 'mark-read'],
    mutationFn: async (id: string) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await notificationApi.markRead(id);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return undefined;
      return queryClient.invalidateQueries({ queryKey: notificationKeys.all(sessionVersion) });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...notificationKeys.all(sessionVersion), 'mark-all-read'],
    mutationFn: async () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await notificationApi.markAllRead();
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
    onSuccess: () => {
      if (sessionStore.getSnapshot().version !== sessionVersion) return undefined;
      return queryClient.invalidateQueries({ queryKey: notificationKeys.all(sessionVersion) });
    },
  });
}
