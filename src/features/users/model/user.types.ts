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
  departmentId?: string | null;
  departmentName?: string | null;
  avatarUrl?: string | null;
  emailConfirmed?: boolean | null;
  mfaEnabled?: boolean | null;
  mustChangePassword?: boolean | null;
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

export interface CreateAdminUserPayload {
  email: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  departmentId?: string | null;
  roles: Role[];
  initialPassword?: string | null;
  sendInvite: boolean;
}

export interface CreateAdminUserResponse {
  userId: string;
  email: string | null;
  fullName: string | null;
  roles: Role[];
  departmentId: string | null;
  inviteQueued: boolean;
}

export interface UpdateUserDepartmentPayload {
  departmentId: string | null;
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
