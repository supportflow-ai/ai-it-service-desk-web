import { normalizeError } from '@/shared/api/httpError';

export const LOGIN_FAILED_MESSAGE = 'Email hoặc mật khẩu không đúng. Nếu nhập sai 5 lần liên tiếp, tài khoản bị khoá tạm thời 15 phút.';
export const EMAIL_NOT_VERIFIED_MESSAGE = 'Tài khoản chưa xác minh email. Vui lòng xác minh email trước khi đăng nhập.';
export const MFA_REQUIRED_MESSAGE = 'Tài khoản đã bật xác thực hai lớp (MFA). Vui lòng nhập mã xác thực để tiếp tục.';
export const MFA_INVALID_CODE_MESSAGE = 'Mã xác thực hoặc phiên MFA không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.';
export const VERIFY_EMAIL_INVALID_MESSAGE = 'Mã xác minh không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại hoặc gửi lại mã mới.';
export const RESEND_VERIFICATION_SENT_MESSAGE = 'Nếu địa chỉ email cần xác minh, mã xác minh mới đã được gửi.';

export const LOGIN_EMAIL_VERIFICATION_CODE = 'email-verification-required';
export const LOGIN_MFA_REQUIRED_CODE = 'mfa-required';

/**
 * LoginUserUseCase answers a bare 401 for wrong credentials or lockout (15 minutes), 403 when
 * email verification is required, and 200 with requiresMfa/requiresEmailVerification flags.
 * Null for a cancellation.
 */
export function describeLoginError(error: unknown) {
  const normalized = normalizeError(error);
  if (normalized.kind === 'canceled') return null;
  if (normalized.code === LOGIN_EMAIL_VERIFICATION_CODE || normalized.status === 403) {
    return EMAIL_NOT_VERIFIED_MESSAGE;
  }
  if (normalized.code === LOGIN_MFA_REQUIRED_CODE) {
    return MFA_REQUIRED_MESSAGE;
  }
  return normalized.status === 401 ? LOGIN_FAILED_MESSAGE : normalized.message;
}

export function describeMfaLoginError(error: unknown) {
  const normalized = normalizeError(error);
  if (normalized.kind === 'canceled') return null;
  return normalized.status === 401 ? MFA_INVALID_CODE_MESSAGE : normalized.message;
}

export function describeVerifyEmailError(error: unknown) {
  const normalized = normalizeError(error);
  if (normalized.kind === 'canceled') return null;
  return normalized.status === 400 ? VERIFY_EMAIL_INVALID_MESSAGE : normalized.message;
}
