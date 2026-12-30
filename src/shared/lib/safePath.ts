import { isRecord } from './guards';

/**
 * Allows only relative in-app paths starting with a single `/`.
 * Rejects protocol-relative URLs (`//`), scheme URLs (`javascript:`, `https:`),
 * backslashes, control characters, and `..` traversal segments.
 */
export function isSafeInternalPath(path: unknown): path is string {
  if (typeof path !== 'string' || path.length === 0) return false;
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (path.includes('\\')) return false;
  for (let i = 0; i < path.length; i += 1) {
    const code = path.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  const pathname = path.split(/[?#]/, 1)[0] ?? '';
  return !pathname.split('/').includes('..');
}

/** Resolves router `location.state.from` to a safe in-app target, falling back to `/`. */
export function resolveSafeFromLocation(state: unknown, fallback = '/'): string {
  if (!isRecord(state) || !isRecord(state.from)) return fallback;
  const { pathname, search, hash } = state.from;
  if (!isSafeInternalPath(pathname) || /[?#]/.test(pathname) || pathname === '/') return fallback;
  const safeSearch = typeof search === 'string' && /^\?[^#]*$/.test(search) ? search : '';
  const safeHash = typeof hash === 'string' && hash.startsWith('#') ? hash : '';
  const target = `${pathname}${safeSearch}${safeHash}`;
  return isSafeInternalPath(target) ? target : fallback;
}
