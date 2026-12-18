export function proofId(value: unknown): string | null {
  return typeof value === 'string' && value.length === 101 && /^web-[0-9a-f]{32}\.[0-9A-F]{64}$/.test(value)
    ? value.slice(4, 36) : null;
}
