import type { RagSourceLink } from '../../model/rag.types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RAG_ALLOWED_ROLES = new Set(['Agent', 'Admin']);

/** Checks that a citation articleId matches UUID format before constructing or rendering a link. */
export function isValidArticleId(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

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

/** Returns the link only when its router destination is a safe internal path. */
export function sanitizeSourceLink(link: RagSourceLink | null | undefined): RagSourceLink | null {
  if (!link || !isSafeInternalPath(link.to)) return null;
  return link;
}

/**
 * Local defense-in-depth gate matching the backend `RequireAgent` policy (`Agent` | `Admin`).
 * When `roles` is `undefined`, the caller handles route-level gating; explicit `null`, empty list,
 * or non-staff roles (such as `Requester`) are denied without sending any request.
 */
export function hasRagAccess(roles: readonly string[] | null | undefined): boolean {
  if (roles === undefined) return true;
  if (!roles || roles.length === 0) return false;
  return roles.some((role) => RAG_ALLOWED_ROLES.has(role.trim()));
}
