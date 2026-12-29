export { LoginPage, RegisterPage, ForgotPasswordPage, VerifyEmailPage } from './pages/lazyPages';
export { AuthProvider } from './hooks/AuthProvider';
export { useAuth } from './hooks/useAuth';
export { ChangePasswordModal } from './components/ChangePasswordModal';
export { MustChangePasswordGate } from './components/MustChangePasswordGate';
export { hasAnyRole } from './model/permissions';
export { sessionStore } from './lib/sessionStore';
export { isUser } from './api/authApi';
export type {
  Role,
  User,
  LoginCredentials,
  LoginStepResult,
  MfaChallenge,
  MfaLoginPayload,
  RegisterCredentials,
  VerifyEmailPayload,
  ResendVerificationPayload,
  AuthResponse,
  AuthStatus,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
} from './model/auth.types';
export { isStaff } from './model/permissions';
export { refreshAccessToken } from './api/authApi';
export { expireCurrent } from './lib/sessionStore';
