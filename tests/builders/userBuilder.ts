import type { User } from '@/features/auth';

export function buildUser(overrides: Partial<User> = {}): User {
  return {
    userId: '00000000-0000-0000-0000-000000000001',
    email: 'synthetic@example.invalid',
    fullName: null,
    roles: ['Requester'],
    ...overrides,
  };
}
