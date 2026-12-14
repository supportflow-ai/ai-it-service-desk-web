import type { Role, User } from './auth.types';

export function hasAnyRole(roles: readonly string[], allowedRoles: readonly Role[]) {
  return allowedRoles.some((role) => roles.includes(role));
}

export function isStaff(user: User | null) {
  return !!user && hasAnyRole(user.roles, ['Agent', 'Admin']);
}
