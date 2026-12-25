import { isUser } from '@/features/auth';
import type { User } from '@/features/auth';
import { apiClient } from '@/shared/api/apiClient';
import { AppError } from '@/shared/api/httpError';
import { readMessageResult } from '@/shared/api/messageResult';
import { uploadToPresignedUrl } from '@/shared/api/uploadClient';
import {
  readAvatarUploadUrl,
  readMfaSetup,
  readRecoveryCodes,
  readSecurityAuditPage,
  readSessionRevoke,
  readSessions,
} from './accountContracts';
import type {
  AvatarConfirmRequest,
  AvatarUploadRequest,
  AvatarUploadUrlResponse,
  MfaCodePayload,
  MfaDisablePayload,
  MfaSetupResponse,
  RecoveryCodesResponse,
  SecurityAuditLogPage,
  SecurityAuditQuery,
  SessionInfo,
  SessionRevokeResponse,
  UpdateProfilePayload,
} from '../model/account.types';

function readUser(data: unknown): User {
  if (!isUser(data)) throw new AppError('Phản hồi thông tin người dùng không hợp lệ.', 'invalid-response');
  return data;
}

export const accountApi = {
  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const response = await apiClient.put<unknown>('/auth/me', payload);
    return readUser(response.data);
  },
  async createAvatarUploadUrl(payload: AvatarUploadRequest): Promise<AvatarUploadUrlResponse> {
    const response = await apiClient.post<unknown>('/auth/me/avatar/upload-url', payload);
    return readAvatarUploadUrl(response.data);
  },
  async uploadAvatarToStorage(uploadUrl: string, file: File, requiredHeaders: Record<string, string> | null) {
    await uploadToPresignedUrl(uploadUrl, file, {
      contentType: file.type,
      requiredHeaders,
    });
  },
  async confirmAvatarUpload(payload: AvatarConfirmRequest): Promise<User> {
    const response = await apiClient.post<unknown>('/auth/me/avatar/confirm', payload);
    return readUser(response.data);
  },
  async deleteAvatar(): Promise<User> {
    const response = await apiClient.delete<unknown>('/auth/me/avatar');
    return readUser(response.data);
  },
  async setupMfa(): Promise<MfaSetupResponse> {
    const response = await apiClient.post<unknown>('/auth/mfa/setup');
    return readMfaSetup(response.data);
  },
  async enableMfa(payload: MfaCodePayload): Promise<RecoveryCodesResponse> {
    const response = await apiClient.post<unknown>('/auth/mfa/enable', payload);
    return readRecoveryCodes(response.data);
  },
  async disableMfa(payload: MfaDisablePayload): Promise<{ message: string }> {
    const response = await apiClient.post<unknown>('/auth/mfa/disable', payload);
    return readMessageResult(response.data);
  },
  async regenerateRecoveryCodes(payload: MfaCodePayload): Promise<RecoveryCodesResponse> {
    const response = await apiClient.post<unknown>('/auth/mfa/recovery-codes/regenerate', payload);
    return readRecoveryCodes(response.data);
  },
  async listSessions(signal?: AbortSignal): Promise<SessionInfo[]> {
    const response = await apiClient.get<unknown>('/auth/sessions', { signal });
    return readSessions(response.data);
  },
  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  },
  async revokeOtherSessions(): Promise<SessionRevokeResponse> {
    const response = await apiClient.post<unknown>('/auth/sessions/revoke-others');
    return readSessionRevoke(response.data);
  },
  async getOwnSecurityEvents(query: SecurityAuditQuery, signal?: AbortSignal): Promise<SecurityAuditLogPage> {
    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    };
    if (query.eventType) params.eventType = query.eventType;
    if (query.outcome) params.outcome = query.outcome;
    if (query.from) params.from = query.from;
    if (query.to) params.to = query.to;
    const response = await apiClient.get<unknown>('/auth/me/security-events', { params, signal });
    return readSecurityAuditPage(response.data);
  },
};
