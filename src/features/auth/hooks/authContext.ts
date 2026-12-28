import { createContext } from 'react';
import type { AppError } from '@/shared/api/httpError';
import type { AuthStatus, LoginCredentials, LoginStepResult, MfaChallenge, MfaLoginPayload, User } from '../model/auth.types';

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  /** Anonymous because someone signed out, rather than a first visit or an expired session. */
  signedOut: boolean;
  /** Anonymous because the server rejected the session and it could not be renewed. */
  storageFailed?: boolean;
  coordinationFailed?: boolean;
  sessionExpired: boolean;
  sessionVersion: number;
  error: AppError | null;
  loginPending: boolean;
  loginError: AppError | null;
  mfaChallenge: MfaChallenge | null;
  /** UTC epoch milliseconds when the MFA challenge expires; null when the server gave no limit. */
  mfaDeadline: number | null;
  mfaPending: boolean;
  mfaError: AppError | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  startLogin: (credentials: LoginCredentials) => Promise<LoginStepResult>;
  loginWithMfa: (payload: Omit<MfaLoginPayload, 'mfaChallengeToken'>) => Promise<void>;
  clearMfaChallenge: () => void;
  updateUser: (nextUser: User) => void;
  logout: () => void | Promise<void>;
  retrySession: () => void;
}
export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
