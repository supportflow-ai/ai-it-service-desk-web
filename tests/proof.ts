export function proof(digit = 'A', id = 'a') {
  return 'web-' + id.repeat(32) + '.' + digit.repeat(64);
}

export function storedSession() {
  return JSON.stringify({ v: 1, id: 'a'.repeat(32), token: proof(), refreshToken: null });
}
