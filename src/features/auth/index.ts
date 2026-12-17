export { AuthProvider } from './hooks/AuthProvider';
export { useAuth } from './hooks/useAuth';
export { LoginPage } from './pages/LoginPage';
export { RegisterPage } from './pages/RegisterPage';
export { ForgotPasswordPage } from './pages/ForgotPasswordPage';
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
