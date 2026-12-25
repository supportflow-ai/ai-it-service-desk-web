import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import type {
  MarkAllReadResponse,
  MarkNotificationReadResponse,
  NotificationDto,
  PagedNotificationsResult,
  UnreadCountResponse,
} from '../model/notification.types';

const optionalStringOrNull = (value: unknown) => value === undefined || value === null || typeof value === 'string';

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isNotification(value: unknown): value is NotificationDto {
  return isRecord(value)
    && typeof value.id === 'string' && value.id.length > 0
    && optionalStringOrNull(value.eventType)
    && optionalStringOrNull(value.title)
    && optionalStringOrNull(value.body)
    && optionalStringOrNull(value.entityType)
    && optionalStringOrNull(value.entityId)
    && typeof value.isRead === 'boolean'
    && optionalStringOrNull(value.readAt)
    && typeof value.createdAt === 'string' && value.createdAt.length > 0;
}

function normalizeNotification(raw: NotificationDto): NotificationDto {
  return {
    id: raw.id,
    eventType: raw.eventType ?? null,
    title: raw.title ?? null,
    body: raw.body ?? null,
    entityType: raw.entityType ?? null,
    entityId: raw.entityId ?? null,
    isRead: raw.isRead,
    readAt: raw.readAt ?? null,
    createdAt: raw.createdAt,
  };
}

export function readPagedNotifications(value: unknown): PagedNotificationsResult {
  if (
    !isRecord(value)
    || (value.items !== null && value.items !== undefined && (!Array.isArray(value.items) || !value.items.every(isNotification)))
    || !isNonNegativeInt(value.page)
    || !isNonNegativeInt(value.pageSize)
    || !isNonNegativeInt(value.totalCount)
    || !isNonNegativeInt(value.unreadCount)
  ) {
    throw new AppError('Phản hồi danh sách thông báo không hợp lệ.', 'invalid-response');
  }
  const items = Array.isArray(value.items) ? value.items.map(normalizeNotification) : [];
  return {
    items,
    page: value.page,
    pageSize: value.pageSize,
    totalCount: value.totalCount,
    unreadCount: value.unreadCount,
  };
}

export function readUnreadCount(value: unknown): UnreadCountResponse {
  if (!isRecord(value) || !isNonNegativeInt(value.count)) {
    throw new AppError('Phản hồi số lượng thông báo chưa đọc không hợp lệ.', 'invalid-response');
  }
  return { count: value.count };
}

export function readMarkNotificationRead(value: unknown): MarkNotificationReadResponse {
  if (!isRecord(value) || typeof value.id !== 'string' || value.id.length === 0 || typeof value.isRead !== 'boolean') {
    throw new AppError('Phản hồi đánh dấu đã đọc không hợp lệ.', 'invalid-response');
  }
  return { id: value.id, isRead: value.isRead };
}

export function readMarkAllRead(value: unknown): MarkAllReadResponse {
  if (!isRecord(value) || !isNonNegativeInt(value.updatedCount)) {
    throw new AppError('Phản hồi đánh dấu tất cả đã đọc không hợp lệ.', 'invalid-response');
  }
  return { updatedCount: value.updatedCount };
}
