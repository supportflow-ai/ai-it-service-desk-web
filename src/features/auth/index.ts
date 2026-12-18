export { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/lazyPages';
export { AuthProvider } from './hooks/AuthProvider';
export { useAuth } from './hooks/useAuth';
export { ChangePasswordModal } from './components/ChangePasswordModal';
export { hasAnyRole } from './model/permissions';
export { sessionStore } from './lib/sessionStore';
export type {
  Role,
  User,
  LoginCredentials,
  RegisterCredentials,
  AuthResponse,
  AuthStatus,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
} from './model/auth.types';
export { isStaff } from './model/permissions';
export { refreshAccessToken } from './api/authApi';
export { expireCurrent } from './lib/sessionStore';
