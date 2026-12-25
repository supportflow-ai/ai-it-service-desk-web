const EVENT_LABELS: Record<string, string> = {
  LoginSucceeded: 'Đăng nhập thành công',
  LoginFailed: 'Đăng nhập thất bại',
  LoginLockedOut: 'Khóa tài khoản tạm thời',
  MfaLoginSucceeded: 'Đăng nhập MFA thành công',
  MfaLoginFailed: 'Xác thực MFA thất bại',
  MfaSetupStarted: 'Bắt đầu thiết lập MFA',
  MfaEnabled: 'Đã bật MFA',
  MfaDisabled: 'Đã tắt MFA',
  MfaRecoveryCodesRegenerated: 'Tạo lại mã khôi phục MFA',
  EmailVerified: 'Xác minh email',
  EmailVerificationResent: 'Gửi lại mã xác minh email',
  PasswordChanged: 'Đổi mật khẩu',
  PasswordResetRequested: 'Yêu cầu đặt lại mật khẩu',
  PasswordResetCompleted: 'Đặt lại mật khẩu',
  SessionRevoked: 'Thu hồi phiên',
  OtherSessionsRevoked: 'Đăng xuất thiết bị khác',
  RoleAssigned: 'Thay đổi vai trò',
  UserStatusChanged: 'Thay đổi trạng thái tài khoản',
  UserUnlocked: 'Mở khóa tài khoản',
  AvatarUpdated: 'Cập nhật ảnh đại diện',
  AvatarDeleted: 'Xóa ảnh đại diện',
};

const OUTCOME_LABELS: Record<string, { label: string; tone: 'success' | 'danger' | 'warning' | 'neutral' }> = {
  Success: { label: 'Thành công', tone: 'success' },
  Succeeded: { label: 'Thành công', tone: 'success' },
  Failure: { label: 'Thất bại', tone: 'danger' },
  Failed: { label: 'Thất bại', tone: 'danger' },
  Blocked: { label: 'Bị chặn', tone: 'warning' },
  Denied: { label: 'Từ chối', tone: 'danger' },
};

export const EVENT_FILTER_OPTIONS = [
  { value: 'LoginSucceeded', label: 'Đăng nhập thành công' },
  { value: 'LoginFailed', label: 'Đăng nhập thất bại' },
  { value: 'MfaEnabled', label: 'Đã bật MFA' },
  { value: 'MfaDisabled', label: 'Đã tắt MFA' },
  { value: 'MfaLoginSucceeded', label: 'Đăng nhập MFA thành công' },
  { value: 'MfaLoginFailed', label: 'Xác thực MFA thất bại' },
  { value: 'PasswordChanged', label: 'Đổi mật khẩu' },
  { value: 'SessionRevoked', label: 'Thu hồi phiên' },
  { value: 'OtherSessionsRevoked', label: 'Đăng xuất thiết bị khác' },
  { value: 'EmailVerified', label: 'Xác minh email' },
];

export const OUTCOME_FILTER_OPTIONS = [
  { value: 'Success', label: 'Thành công' },
  { value: 'Failure', label: 'Thất bại' },
  { value: 'Blocked', label: 'Bị chặn' },
];

export function formatSecurityEventType(eventType: string | null): string {
  if (!eventType) return 'Không xác định';
  return EVENT_LABELS[eventType] ?? eventType;
}

export function formatSecurityOutcome(outcome: string | null): { label: string; tone: 'success' | 'danger' | 'warning' | 'neutral' } {
  if (!outcome) return { label: 'Khác', tone: 'neutral' };
  const exact = OUTCOME_LABELS[outcome];
  if (exact) return exact;
  const lower = outcome.toLowerCase();
  if (lower.includes('success') || lower === 'ok') return { label: 'Thành công', tone: 'success' };
  if (lower.includes('fail') || lower.includes('error') || lower.includes('deny')) return { label: 'Thất bại', tone: 'danger' };
  if (lower.includes('block') || lower.includes('lock')) return { label: 'Bị chặn', tone: 'warning' };
  return { label: outcome, tone: 'neutral' };
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

export function formatSessionDevice(deviceInfo: string | null): string {
  if (!deviceInfo || !deviceInfo.trim()) return 'Thiết bị không xác định';
  const cleaned = deviceInfo.trim();
  if (/edg\//i.test(cleaned)) return 'Microsoft Edge';
  if (/chrome\//i.test(cleaned) && !/chromium/i.test(cleaned)) return 'Google Chrome';
  if (/firefox\//i.test(cleaned)) return 'Mozilla Firefox';
  if (/safari\//i.test(cleaned) && !/chrome\//i.test(cleaned)) return 'Safari';
  return cleaned.length > 48 ? `${cleaned.slice(0, 48)}…` : cleaned;
}

export function formatUserInitials(fullName: string | null | undefined, email: string): string {
  const source = (fullName?.trim() || email.trim()).split(/\s+/).filter(Boolean);
  const first = source[0];
  const last = source[source.length - 1];
  if (!first) return 'U';
  if (source.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}
