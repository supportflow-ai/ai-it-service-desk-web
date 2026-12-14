import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import type { TimelineItemDto } from '../model/ticket.types';

function isTimelineItem(value: unknown): value is TimelineItemDto {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.ticketId === 'string'
    && typeof value.authorId === 'string'
    && typeof value.authorName === 'string'
    && typeof value.authorRole === 'string'
    && typeof value.content === 'string'
    && typeof value.isInternal === 'boolean'
    && typeof value.createdAt === 'string';
}

export function readTimelineItem(value: unknown): TimelineItemDto {
  if (!isTimelineItem(value)) throw new AppError('Phản hồi timeline không hợp lệ.', 'invalid-response');
  return value;
}

export function readTimeline(value: unknown): TimelineItemDto[] {
  if (!Array.isArray(value) || !value.every(isTimelineItem)) {
    throw new AppError('Phản hồi danh sách timeline không hợp lệ.', 'invalid-response');
  }
  return value;
}
