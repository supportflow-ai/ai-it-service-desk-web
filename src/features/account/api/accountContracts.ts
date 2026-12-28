import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import type {
  AvatarUploadUrlResponse,
  MfaSetupResponse,
  RecoveryCodesResponse,
  SecurityAuditLogPage,
  SecurityAuditLogRow,
  SessionInfo,
  SessionRevokeResponse,
} from '../model/account.types';

const optionalStringOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null);

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function readAvatarUploadUrl(value: unknown): AvatarUploadUrlResponse {
  if (
    !isRecord(value)
    || !isHttpUrl(value.uploadUrl)
    || typeof value.storageKey !== 'string'
    || value.storageKey.trim().length === 0
    || typeof value.expirySeconds !== 'number'
    || !Number.isFinite(value.expirySeconds)
  ) {
    throw new AppError('Phản hồi URL tải ảnh đại diện không hợp lệ.', 'invalid-response');
  }
  let requiredHeaders: Record<string, string> | null = null;
  if (isRecord(value.requiredHeaders)) {
    requiredHeaders = {};
    for (const [key, headerVal] of Object.entries(value.requiredHeaders)) {
      if (typeof headerVal === 'string') requiredHeaders[key] = headerVal;
    }
  }
  return {
    uploadUrl: value.uploadUrl,
    storageKey: value.storageKey,
    expirySeconds: value.expirySeconds,
    requiredHeaders,
  };
}

export function readMfaSetup(value: unknown): MfaSetupResponse {
  if (
    !isRecord(value)
    || typeof value.secret !== 'string'
    || value.secret.trim().length === 0
    || typeof value.otpAuthUri !== 'string'
    || !value.otpAuthUri.startsWith('otpauth://')
  ) {
    throw new AppError('Phản hồi thiết lập MFA không hợp lệ.', 'invalid-response');
  }
  return { secret: value.secret, otpAuthUri: value.otpAuthUri };
}

export function readRecoveryCodes(value: unknown): RecoveryCodesResponse {
  if (
    !isRecord(value)
    || !Array.isArray(value.recoveryCodes)
    || !value.recoveryCodes.every((code): code is string => typeof code === 'string' && code.length > 0)
  ) {
    throw new AppError('Phản hồi mã khôi phục MFA không hợp lệ.', 'invalid-response');
  }
  return { recoveryCodes: value.recoveryCodes };
}

function readSessionInfo(value: unknown): SessionInfo {
  if (
    !isRecord(value)
    || typeof value.sessionId !== 'string'
    || typeof value.createdAt !== 'string'
    || typeof value.lastUsedAt !== 'string'
    || typeof value.expiresAt !== 'string'
    || typeof value.isCurrent !== 'boolean'
  ) {
    throw new AppError('Phản hồi phiên đăng nhập không hợp lệ.', 'invalid-response');
  }
  return {
    sessionId: value.sessionId,
    ipAddress: optionalStringOrNull(value.ipAddress),
    deviceInfo: optionalStringOrNull(value.deviceInfo),
    createdAt: value.createdAt,
    lastUsedAt: value.lastUsedAt,
    expiresAt: value.expiresAt,
    isCurrent: value.isCurrent,
  };
}

export function readSessions(value: unknown): SessionInfo[] {
  if (!Array.isArray(value)) {
    throw new AppError('Phản hồi danh sách phiên không hợp lệ.', 'invalid-response');
  }
  return value.map(readSessionInfo);
}

export function readSessionRevoke(value: unknown): SessionRevokeResponse {
  if (!isRecord(value) || typeof value.revoked !== 'number' || !Number.isInteger(value.revoked) || value.revoked < 0) {
    throw new AppError('Phản hồi thu hồi phiên không hợp lệ.', 'invalid-response');
  }
  return { revoked: value.revoked };
}

function readSecurityAuditRow(value: unknown): SecurityAuditLogRow {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.createdAt !== 'string') {
    throw new AppError('Phản hồi nhật ký bảo mật không hợp lệ.', 'invalid-response');
  }
  return {
    id: value.id,
    eventType: optionalStringOrNull(value.eventType),
    actorUserId: optionalStringOrNull(value.actorUserId),
    targetUserId: optionalStringOrNull(value.targetUserId),
    outcome: optionalStringOrNull(value.outcome),
    ipAddress: optionalStringOrNull(value.ipAddress),
    userAgent: optionalStringOrNull(value.userAgent),
    detailCode: optionalStringOrNull(value.detailCode),
    createdAt: value.createdAt,
  };
}

export function readSecurityAuditPage(value: unknown): SecurityAuditLogPage {
  if (
    !isRecord(value)
    || typeof value.page !== 'number'
    || typeof value.pageSize !== 'number'
    || typeof value.totalCount !== 'number'
    || (value.items !== null && value.items !== undefined && !Array.isArray(value.items))
  ) {
    throw new AppError('Phản hồi trang nhật ký bảo mật không hợp lệ.', 'invalid-response');
  }
  return {
    items: Array.isArray(value.items) ? value.items.map(readSecurityAuditRow) : [],
    page: value.page,
    pageSize: value.pageSize,
    totalCount: value.totalCount,
  };
}
