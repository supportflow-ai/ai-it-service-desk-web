import type { Role } from '@/features/auth';

export interface DepartmentDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface AdminUserRow {
  userId: string;
  fullName: string | null;
  roles: Role[];
  version: string;
}

export interface AssignRolesPayload {
  expectedVersion: string;
  roles: Role[];
}

export interface UserDirectoryEntry {
  userId: string;
  fullName: string | null;
}
