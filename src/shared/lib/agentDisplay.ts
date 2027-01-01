export const UNNAMED_AGENT = 'Kỹ thuật viên chưa có tên';

const GENERIC_USER_PLACEHOLDER = 'Người dùng';

/** Distinguishes agents without a directory display name by the first 8 characters of their id. */
export function formatUnnamedAgent(id: string): string {
  const shortId = id.trim().slice(0, 8);
  return shortId ? `${UNNAMED_AGENT} (${shortId})` : UNNAMED_AGENT;
}

/** Treats empty strings, raw ids, and the generic placeholder "Người dùng" as missing names. */
export function formatAgentDisplayName(name: string | null | undefined, id: string): string {
  const trimmed = name?.trim();
  if (trimmed && trimmed !== id && trimmed !== GENERIC_USER_PLACEHOLDER) return trimmed;
  return formatUnnamedAgent(id);
}
