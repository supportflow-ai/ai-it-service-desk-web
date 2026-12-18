import { proofId } from '../lib/proof';
import { apiClient } from '@/shared/api/apiClient';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { readMessageResult } from '@/shared/api/messageResult';
import { isRecord } from '@/shared/lib/guards';
import type {
  AuthResponse,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginCredentials,
  OperationMessageResult,
  RefreshAuthPayload,
  RegisterCredentials,
  ResetPasswordPayload,
  RevokeTokenPayload,
  User,
} from '../model/auth.types';

function isUser(value: unknown): value is User {
  return isRecord(value) && typeof value.userId === 'string' && typeof value.email === 'string'
    && (value.fullName === null || typeof value.fullName === 'string')
    && Array.isArray(value.roles) && value.roles.every((role) => role === 'Requester' || role === 'Agent' || role === 'Admin');
}

function readAuth(value: unknown): AuthResponse {
  if (!isRecord(value) || typeof value.token !== 'string' || !proofId(value.token)
    || (value.refreshToken != null && proofId(value.refreshToken) !== proofId(value.token))
    || !isUser(value.user)) {
    throw new AppError('Phản hồi xác thực không hợp lệ.', 'invalid-response');
  }
  return {
    token: value.token,
    refreshToken: typeof value.refreshToken === 'string' ? value.refreshToken : undefined,
    user: value.user,
  };
}

const webSession = { authMode: 'anonymous', headers: { 'X-Web-Session': '1' } } as const;

export const authApi = {
  async login(credentials: LoginCredentials) {
    const response = await apiClient.post<unknown>('/auth/login', credentials, webSession);
    return readAuth(response.data);
  },
  async register(credentials: RegisterCredentials) {
    const response = await apiClient.post<unknown>('/auth/register', credentials, webSession);
    return readAuth(response.data);
  },
  async getCurrentUser(signal?: AbortSignal): Promise<User> {
    const response = await apiClient.get<unknown>('/auth/me', { signal });
    if (!isUser(response.data)) throw new AppError('Phản hồi người dùng không hợp lệ.', 'invalid-response');
    return response.data;
  },
  async refresh(payload: RefreshAuthPayload): Promise<AuthResponse> {
    const response = await apiClient.post<unknown>('/auth/refresh', payload, { ...webSession, timeout: 15_000 });
    const result = readAuth(response.data);
    if (!result.refreshToken || proofId(result.token) !== proofId(payload.refreshToken)) {
      throw new AppError('Phản hồi không khớp phiên đang làm mới.', 'invalid-response');
    }
    return result;
  },
  async revoke(payload: RevokeTokenPayload): Promise<void> {
    await apiClient.post('/auth/revoke', payload, webSession);
  },
  async changePassword(payload: ChangePasswordPayload): Promise<OperationMessageResult> {
    const response = await apiClient.post<unknown>('/auth/change-password', payload);
    return readMessageResult(response.data);
  },
  async forgotPassword(payload: ForgotPasswordPayload): Promise<OperationMessageResult> {
    const response = await apiClient.post<unknown>('/auth/forgot-password', payload, { authMode: 'anonymous' });
    return readMessageResult(response.data);
  },
  async resetPassword(payload: ResetPasswordPayload): Promise<OperationMessageResult> {
    const response = await apiClient.post<unknown>('/auth/reset-password', payload, { authMode: 'anonymous' });
    return readMessageResult(response.data);
  },
};

export async function refreshAccessToken(refreshToken: string) {
  try {
    const response = await authApi.refresh({ refreshToken });
    return { token: response.token, refreshToken: response.refreshToken };
  } catch (error) {
    const status = normalizeError(error).status;
    if (status === 400 || status === 401 || status === 403) {
      return null;
    }
    throw error;
  }
}
