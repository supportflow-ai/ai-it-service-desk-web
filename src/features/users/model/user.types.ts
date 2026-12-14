import type { Role } from '@/features/auth';

export interface DepartmentDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface AssignRolesPayload {
  roles: Role[];
}

export interface UserDirectoryEntry {
  userId: string;
  fullName: string | null;
}
