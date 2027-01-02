import { App as AntApp, Button, Drawer, Empty, Pagination, Segmented, Spin, Typography } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { isStaff, useAuth } from '@/features/auth';
import { normalizeError, visibleData } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { StatusTag } from '@/shared/ui/StatusTag';
import {
  NOTIFICATION_PAGE_SIZE,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../hooks/useNotifications';
import {
  formatNotificationTime,
  getNotificationEventMeta,
  getNotificationTargetPath,
} from '../lib/notificationLabels';
import type { NotificationDto } from '../model/notification.types';

export type NotificationFilterMode = 'all' | 'unread';

interface NotificationDrawerProps {
  open: boolean;
  filter: NotificationFilterMode;
  page: number;
  fallbackUnreadCount: number;
  onFilterChange: (filter: NotificationFilterMode) => void;
  onPageChange: (page: number) => void;
  onClose: () => void;
  onNavigateAway: () => void;
  onAfterOpenChange: (nextOpen: boolean) => void;
}

export function NotificationDrawer({
  open,
  filter,
  page,
  fallbackUnreadCount,
  onFilterChange,
  onPageChange,
  onClose,
  onNavigateAway,
  onAfterOpenChange,
}: NotificationDrawerProps) {
  const { message } = AntApp.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  const unreadOnly = filter === 'unread';
  const listQuery = useNotifications(unreadOnly, page, open);
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const listData = visibleData(listQuery.data, listQuery.error);
  const unreadCount = listData?.unreadCount ?? fallbackUnreadCount;
  const items = listData?.items ?? [];
  const totalCount = listData?.totalCount ?? 0;
  const isStaffMember = isStaff(user);

  const handleFilterChange = (value: string | number) => {
    onFilterChange(value === 'unread' ? 'unread' : 'all');
  };

  const handleItemClick = async (item: NotificationDto) => {
    if (!item.isRead && !markReadMutation.isPending) {
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch (err: unknown) {
        const normalized = normalizeError(err);
        if (normalized.kind !== 'canceled') {
          message.error(normalized.message);
        }
        return;
      }
    }
    const targetPath = getNotificationTargetPath(item, isStaffMember);
    if (targetPath) {
      onNavigateAway();
      navigate(targetPath);
    }
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0 || markAllMutation.isPending) return;
    try {
      const res = await markAllMutation.mutateAsync();
      message.success(res.updatedCount > 0 ? `Đã đánh dấu ${res.updatedCount} thông báo đã đọc.` : 'Không có thông báo chưa đọc.');
    } catch (err: unknown) {
      const normalized = normalizeError(err);
      if (normalized.kind !== 'canceled') {
        message.error(normalized.message);
      }
    }
  };

  return (
    <Drawer
      rootClassName="nf-drawer"
      title={(
        <div className="nf-drawer-title">
          <span>Thông báo</span>
          {unreadCount > 0 && (
            <span className="nf-drawer-count" aria-label={`${unreadCount} thông báo chưa đọc`}>
              {unreadCount}
            </span>
          )}
        </div>
      )}
      placement="right"
      open={open}
      onClose={onClose}
      afterOpenChange={onAfterOpenChange}
      width={420}
      styles={{ wrapper: { maxWidth: '100vw' } }}
      destroyOnHidden
    >
      <div className="nf-toolbar">
        <Segmented
          aria-label="Lọc thông báo"
          value={filter}
          onChange={handleFilterChange}
          options={[
            { label: 'Tất cả', value: 'all' },
            { label: 'Chưa đọc', value: 'unread' },
          ]}
        />
        <Button
          size="small"
          icon={<CheckOutlined />}
          disabled={unreadCount === 0 || markAllMutation.isPending}
          loading={markAllMutation.isPending}
          onClick={() => { void handleMarkAll(); }}
        >
          Đánh dấu tất cả đã đọc
        </Button>
      </div>

      {listQuery.error && (
        <div className="nf-error">
          <ErrorState error={listQuery.error} onRetry={() => { void listQuery.refetch(); }} />
        </div>
      )}

      {listQuery.isPending && !listQuery.error ? (
        <div className="nf-loading">
          <Spin />
        </div>
      ) : items.length === 0 ? (
        !listQuery.error && (
          <Empty
            className="nf-empty"
            description={unreadOnly ? 'Bạn đã đọc hết thông báo.' : 'Chưa có thông báo nào.'}
          />
        )
      ) : (
        <ul className="nf-list" aria-label="Danh sách thông báo">
          {items.map((item) => {
            const meta = getNotificationEventMeta(item.eventType);
            const hasTarget = Boolean(getNotificationTargetPath(item, isStaffMember));
            return (
              <li key={item.id} className="nf-item-row">
                <button
                  type="button"
                  className={item.isRead ? 'nf-item nf-item--read' : 'nf-item nf-item--unread'}
                  onClick={() => { void handleItemClick(item); }}
                  disabled={markReadMutation.isPending && markReadMutation.variables === item.id}
                >
                  <div className="nf-item-top">
                    <StatusTag tone={meta.tone} label={meta.label} />
                    <span className="nf-item-time">{formatNotificationTime(item.createdAt)}</span>
                    {!item.isRead && <span className="nf-item-dot" aria-label="Chưa đọc" />}
                  </div>
                  <div className="nf-item-title">
                    {item.title || 'Thông báo hệ thống'}
                  </div>
                  {item.body && (
                    <Typography.Paragraph className="nf-item-body" ellipsis={{ rows: 2 }}>
                      {item.body}
                    </Typography.Paragraph>
                  )}
                  {hasTarget && (
                    <span className="nf-item-cta">Xem chi tiết yêu cầu</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {totalCount > NOTIFICATION_PAGE_SIZE && (
        <div className="nf-pagination">
          <Pagination
            size="small"
            current={page}
            pageSize={NOTIFICATION_PAGE_SIZE}
            total={totalCount}
            showSizeChanger={false}
            onChange={onPageChange}
          />
        </div>
      )}
    </Drawer>
  );
}
