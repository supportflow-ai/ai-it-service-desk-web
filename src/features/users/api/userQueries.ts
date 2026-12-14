export const userKeys = {
  departments: (version: number) => ['auth', 'departments', version] as const,
  users: (version: number, role?: string) => ['auth', 'users', version, role ?? 'all'] as const,
};
