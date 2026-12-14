import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import type { DownloadUrlResult, TicketAttachmentDto, UploadUrlResult } from '../model/ticket.types';

// Presigned URLs are navigated to or written to directly, so only absolute http(s) URLs are accepted.
function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

function isUploadUrlResult(value: unknown): value is UploadUrlResult {
  return isRecord(value)
    && isHttpUrl(value.uploadUrl)
    && typeof value.storageKey === 'string' && value.storageKey.length > 0
    && typeof value.expirySeconds === 'number'
    && (value.formData === undefined || value.formData === null
      || (isRecord(value.formData) && Object.values(value.formData).every((field) => typeof field === 'string')))
    && (value.requiredHeaders === undefined || value.requiredHeaders === null
      || (isRecord(value.requiredHeaders) && Object.values(value.requiredHeaders).every((field) => typeof field === 'string')));
}

export function readUploadUrlResult(value: unknown): UploadUrlResult {
  if (!isUploadUrlResult(value)) throw new AppError('Phản hồi upload URL không hợp lệ.', 'invalid-response');
  return value;
}

function isAttachment(value: unknown): value is TicketAttachmentDto {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.ticketId === 'string'
    && typeof value.fileName === 'string'
    && typeof value.fileSizeBytes === 'number'
    && typeof value.contentType === 'string'
    && typeof value.storageKey === 'string' && value.storageKey.length > 0
    && typeof value.uploadedBy === 'string'
    && typeof value.createdAt === 'string';
}

export function readAttachment(value: unknown): TicketAttachmentDto {
  if (!isAttachment(value)) throw new AppError('Phản hồi tệp đính kèm không hợp lệ.', 'invalid-response');
  return value;
}

export function readAttachments(value: unknown): TicketAttachmentDto[] {
  if (!Array.isArray(value) || !value.every(isAttachment)) {
    throw new AppError('Phản hồi danh sách tệp đính kèm không hợp lệ.', 'invalid-response');
  }
  return value;
}

function isDownloadUrlResult(value: unknown): value is DownloadUrlResult {
  return isRecord(value) && isHttpUrl(value.downloadUrl);
}

export function readDownloadUrlResult(value: unknown): DownloadUrlResult {
  if (!isDownloadUrlResult(value)) throw new AppError('Phản hồi download URL không hợp lệ.', 'invalid-response');
  return value;
}
