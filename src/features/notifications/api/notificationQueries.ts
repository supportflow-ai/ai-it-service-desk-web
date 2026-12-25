export const notificationKeys = {
  all: (version: number) => ['notifications', version] as const,
  unreadCount: (version: number) => ['notifications', version, 'unread-count'] as const,
  list: (version: number, unreadOnly: boolean, page: number, pageSize: number) =>
    ['notifications', version, 'list', { unreadOnly, page, pageSize }] as const,
};
