export type Role = 'Requester' | 'Agent' | 'Admin';

export interface User {
  userId: string;
  email: string;
  fullName: string | null;
  phoneNumber?: string | null;
  roles: Role[];
  departmentId?: string | null;
  departmentName?: string | null;
  avatarUrl?: string | null;
  emailConfirmed?: boolean | null;
  mfaEnabled?: boolean | null;
  mustChangePassword?: boolean | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  fullName: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: User;
}

export interface MfaChallenge {
  mfaChallengeToken: string;
  expiresInSeconds?: number;
}

export type LoginStepResult =
  | { status: 'authenticated'; session: AuthResponse }
  | { status: 'mfa-required'; challenge: MfaChallenge }
  | { status: 'email-verification-required' };

export type RegisterStepResult =
  | { status: 'authenticated'; session: AuthResponse }
  | { status: 'email-verification-required' };

export interface MfaLoginPayload {
  mfaChallengeToken: string;
  code: string;
  useRecoveryCode: boolean;
}

export interface VerifyEmailPayload {
  email: string;
  code: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface RefreshAuthPayload {
  refreshToken: string;
}

export interface RevokeTokenPayload {
  refreshToken: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  otpCode: string;
  newPassword: string;
}

export interface OperationMessageResult {
  message: string;
}

export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous' | 'unavailable';
