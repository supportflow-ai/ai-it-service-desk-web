export interface UpdateProfilePayload {
  fullName?: string | null;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
  clearAvatar?: boolean;
}

export interface AvatarUploadRequest {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface AvatarUploadUrlResponse {
  uploadUrl: string;
  storageKey: string;
  expirySeconds: number;
  requiredHeaders: Record<string, string> | null;
}

export interface AvatarConfirmRequest {
  storageKey: string;
  contentType: string;
  sizeBytes: number;
}

export interface MfaSetupResponse {
  secret: string;
  otpAuthUri: string;
}

export interface RecoveryCodesResponse {
  recoveryCodes: string[];
}

export interface MfaCodePayload {
  code: string;
}

export interface MfaDisablePayload {
  currentPassword: string;
  code: string;
  useRecoveryCode: boolean;
}

export interface SessionInfo {
  sessionId: string;
  ipAddress: string | null;
  deviceInfo: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface SessionRevokeResponse {
  revoked: number;
}

export interface SecurityAuditLogRow {
  id: string;
  eventType: string | null;
  actorUserId: string | null;
  targetUserId: string | null;
  outcome: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  detailCode: string | null;
  createdAt: string;
}

export interface SecurityAuditLogPage {
  items: SecurityAuditLogRow[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface SecurityAuditQuery {
  page?: number;
  pageSize?: number;
  eventType?: string;
  userId?: string;
  outcome?: string;
  from?: string;
  to?: string;
}
