import type { Role } from '@/features/auth';

export interface DepartmentDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface AdminUserRow {
  userId: string;
  email?: string | null;
  fullName: string | null;
  roles: Role[];
  isActive?: boolean;
  isLockedOut?: boolean;
  version: string;
}

export interface AssignRolesPayload {
  expectedVersion: string;
  roles: Role[];
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
  reason?: string;
}

export interface CreateDepartmentPayload {
  code: string;
  name: string;
  description?: string | null;
}

export interface UpdateDepartmentPayload {
  name: string;
  description?: string | null;
}

export interface UserDirectoryEntry {
  userId: string;
  fullName: string | null;
}
