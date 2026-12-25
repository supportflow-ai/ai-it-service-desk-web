export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function validateAvatarFile(file: File): string | null {
  if (!file.name.trim() || file.name.length > 255 || file.name.includes('/') || file.name.includes('\\')) {
    return 'Tên tệp ảnh đại diện không hợp lệ.';
  }
  const normalizedType = file.type.trim().toLowerCase();
  if (!AVATAR_ALLOWED_TYPES.includes(normalizedType as (typeof AVATAR_ALLOWED_TYPES)[number])) {
    return 'Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WEBP.';
  }
  if (file.size < 1 || file.size > AVATAR_MAX_BYTES) {
    return 'Dung lượng ảnh đại diện tối đa là 2 MB.';
  }
  return null;
}

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const ch = value.charAt(i);
    const code = ch.charCodeAt(0);
    if (code <= 0x20 || code === 0x7f || /\s/.test(ch)) return true;
  }
  return false;
}

export function validateSafeAvatarUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Vui lòng nhập đường dẫn HTTPS hợp lệ.';
  if (trimmed.length > 500 || hasControlOrWhitespace(trimmed)) {
    return 'Đường dẫn ảnh đại diện không được chứa khoảng trắng và tối đa 500 ký tự.';
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Đường dẫn ảnh đại diện không hợp lệ.';
  }
  if (parsed.protocol !== 'https:' || !parsed.host || parsed.username || parsed.password) {
    return 'Chỉ chấp nhận địa chỉ ảnh HTTPS an toàn (không chứa thông tin đăng nhập).';
  }
  return null;
}

export function getSafeAvatarSrc(url?: string | null): string | undefined {
  if (!url) return undefined;
  return validateSafeAvatarUrl(url) === null ? url.trim() : undefined;
}
