export function proof(digit = 'A', id = 'a') {
  return 'web-' + id.repeat(32) + '.' + digit.repeat(64);
}
