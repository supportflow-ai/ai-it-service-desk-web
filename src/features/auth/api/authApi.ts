import {
  EMAIL_NOT_VERIFIED_MESSAGE,
  LOGIN_EMAIL_VERIFICATION_CODE,
  LOGIN_MFA_REQUIRED_CODE,
  MFA_REQUIRED_MESSAGE,
} from '../lib/loginErrorMessage';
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
  LoginStepResult,
  MfaLoginPayload,
  OperationMessageResult,
  RefreshAuthPayload,
  RegisterCredentials,
  RegisterStepResult,
  ResendVerificationPayload,
  ResetPasswordPayload,
  RevokeTokenPayload,
  User,
  VerifyEmailPayload,
} from '../model/auth.types';

const optionalStringOrNull = (value: unknown) => value === undefined || value === null || typeof value === 'string';
const optionalBooleanOrNull = (value: unknown) => value === undefined || value === null || typeof value === 'boolean';

export function isUser(value: unknown): value is User {
  return isRecord(value) && typeof value.userId === 'string' && typeof value.email === 'string'
    && (value.fullName === null || typeof value.fullName === 'string')
    && optionalStringOrNull(value.phoneNumber)
    && optionalStringOrNull(value.departmentId)
    && optionalStringOrNull(value.departmentName)
    && optionalStringOrNull(value.avatarUrl)
    && optionalBooleanOrNull(value.emailConfirmed)
    && optionalBooleanOrNull(value.mfaEnabled)
    && optionalBooleanOrNull(value.mustChangePassword)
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

function readLoginStep(value: unknown): LoginStepResult {
  if (isRecord(value) && value.requiresEmailVerification === true) {
    return { status: 'email-verification-required' };
  }
  if (isRecord(value) && value.requiresMfa === true) {
    if (typeof value.mfaChallengeToken !== 'string' || value.mfaChallengeToken.trim().length === 0) {
      throw new AppError('Phản hồi xác thực MFA không hợp lệ.', 'invalid-response');
    }
    const expires = typeof value.mfaChallengeExpiresInSeconds === 'number'
      && Number.isFinite(value.mfaChallengeExpiresInSeconds) && value.mfaChallengeExpiresInSeconds > 0
      ? Math.floor(value.mfaChallengeExpiresInSeconds)
      : undefined;
    return {
      status: 'mfa-required',
      challenge: { mfaChallengeToken: value.mfaChallengeToken, expiresInSeconds: expires },
    };
  }
  return { status: 'authenticated', session: readAuth(value) };
}

const webSession = { authMode: 'anonymous', headers: { 'X-Web-Session': '1' } } as const;

export const authApi = {
  async startLogin(credentials: LoginCredentials): Promise<LoginStepResult> {
    try {
      const response = await apiClient.post<unknown>('/auth/login', credentials, webSession);
      return readLoginStep(response.data);
    } catch (error) {
      const normalized = normalizeError(error);
      if (normalized.status === 403) {
        return { status: 'email-verification-required' };
      }
      throw error;
    }
  },
  async login(credentials: LoginCredentials) {
    try {
      const response = await apiClient.post<unknown>('/auth/login', credentials, webSession);
      if (isRecord(response.data) && response.data.requiresEmailVerification === true) {
        throw new AppError(EMAIL_NOT_VERIFIED_MESSAGE, 'http', undefined, undefined, undefined, LOGIN_EMAIL_VERIFICATION_CODE);
      }
      if (isRecord(response.data) && response.data.requiresMfa === true) {
        throw new AppError(MFA_REQUIRED_MESSAGE, 'http', undefined, undefined, undefined, LOGIN_MFA_REQUIRED_CODE);
      }
      return readAuth(response.data);
    } catch (error) {
      const normalized = normalizeError(error);
      if (normalized.status === 403) {
        throw new AppError(EMAIL_NOT_VERIFIED_MESSAGE, 'http', 403, undefined, undefined, LOGIN_EMAIL_VERIFICATION_CODE, normalized.traceId);
      }
      throw error;
    }
  },
  async loginMfa(payload: MfaLoginPayload): Promise<AuthResponse> {
    const response = await apiClient.post<unknown>('/auth/login/mfa', payload, webSession);
    return readAuth(response.data);
  },
  async registerStep(credentials: RegisterCredentials): Promise<RegisterStepResult> {
    const response = await apiClient.post<unknown>('/auth/register', credentials, webSession);
    if (isRecord(response.data) && response.data.requiresEmailVerification === true) {
      return { status: 'email-verification-required' };
    }
    return { status: 'authenticated', session: readAuth(response.data) };
  },
  async register(credentials: RegisterCredentials) {
    const response = await apiClient.post<unknown>('/auth/register', credentials, webSession);
    return readAuth(response.data);
  },
  async verifyEmail(payload: VerifyEmailPayload): Promise<OperationMessageResult> {
    const response = await apiClient.post<unknown>('/auth/verify-email', payload, { authMode: 'anonymous' });
    return readMessageResult(response.data);
  },
  async resendVerification(payload: ResendVerificationPayload): Promise<OperationMessageResult> {
    const response = await apiClient.post<unknown>('/auth/resend-verification', payload, { authMode: 'anonymous' });
    return readMessageResult(response.data);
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
