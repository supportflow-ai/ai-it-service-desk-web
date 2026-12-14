import { apiClient } from '@/shared/api/apiClient';
import { AppError } from '@/shared/api/httpError';
import { readMessageResult } from '@/shared/api/messageResult';
import { isRecord } from '@/shared/lib/guards';
import type { AssignRolesPayload, DepartmentDto, UserDirectoryEntry } from '../model/user.types';

function isDepartment(value: unknown): value is DepartmentDto {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.code === 'string'
    && typeof value.name === 'string'
    && (value.description === null || typeof value.description === 'string');
}

function readDepartments(value: unknown): DepartmentDto[] {
  if (!Array.isArray(value) || !value.every(isDepartment)) {
    throw new AppError('Phản hồi danh sách phòng ban không hợp lệ.', 'invalid-response');
  }
  return value;
}

function isUserDirectoryEntry(value: unknown): value is UserDirectoryEntry {
  return isRecord(value)
    && typeof value.userId === 'string' && value.userId.length > 0
    && (value.fullName === undefined || value.fullName === null || typeof value.fullName === 'string');
}

function readUserDirectory(value: unknown): UserDirectoryEntry[] {
  if (!Array.isArray(value) || !value.every(isUserDirectoryEntry)) {
    throw new AppError('Phản hồi danh sách người dùng không hợp lệ.', 'invalid-response');
  }
  return value.map(({ userId, fullName }) => ({ userId, fullName: fullName?.trim() || null }));
}

export const userApi = {
  async getDepartments(signal?: AbortSignal): Promise<DepartmentDto[]> {
    const response = await apiClient.get<unknown>('/departments', { signal });
    return readDepartments(response.data);
  },
  async assignRoles(userId: string, payload: AssignRolesPayload) {
    const response = await apiClient.put<unknown>(`/users/${encodeURIComponent(userId)}/roles`, payload);
    return readMessageResult(response.data);
  },
  async getUsers(role?: string, signal?: AbortSignal): Promise<UserDirectoryEntry[]> {
    const response = await apiClient.get<unknown>('/users', {
      params: role ? { role } : undefined,
      signal,
    });
    return readUserDirectory(response.data);
  },
};
