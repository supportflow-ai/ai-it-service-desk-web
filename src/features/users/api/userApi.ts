import { apiClient } from '@/shared/api/apiClient';
import { AppError } from '@/shared/api/httpError';
import { readMessageResult } from '@/shared/api/messageResult';
import { isRecord } from '@/shared/lib/guards';
import type {
  AdminUserRow,
  AssignRolesPayload,
  CreateDepartmentPayload,
  DepartmentDto,
  UpdateDepartmentPayload,
  UpdateUserStatusPayload,
  UserDirectoryEntry,
} from '../model/user.types';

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

function isAdminRow(value: unknown): value is AdminUserRow {
  return isRecord(value) && typeof value.userId === 'string' && value.userId.length > 0
    && (value.email === undefined || value.email === null || typeof value.email === 'string')
    && (value.fullName === null || typeof value.fullName === 'string')
    && (value.isActive === undefined || typeof value.isActive === 'boolean')
    && (value.isLockedOut === undefined || typeof value.isLockedOut === 'boolean')
    && typeof value.version === 'string' && value.version.trim().length > 0
    && Array.isArray(value.roles) && value.roles.length > 0
    && new Set(value.roles).size === value.roles.length
    && value.roles.every((role) => role === 'Requester' || role === 'Agent' || role === 'Admin');
}

export const userApi = {
  async getAdminUsers(page: number, role: string | undefined, signal: AbortSignal, query?: string) {
    const trimmedQuery = query?.trim() || undefined;
    const { data } = await apiClient.get<unknown>('/admin/users', {
      params: { page, pageSize: 20, role, query: trimmedQuery },
      signal,
    });
    if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isAdminRow)
      || data.page !== page || data.pageSize !== 20 || typeof data.totalCount !== 'number'
      || !Number.isSafeInteger(data.totalCount) || data.totalCount < data.items.length) {
      throw new AppError('Danh sách phân quyền không hợp lệ.', 'invalid-response');
    }
    return { items: data.items, totalCount: data.totalCount };
  },
  async getDepartments(signal?: AbortSignal): Promise<DepartmentDto[]> {
    const response = await apiClient.get<unknown>('/departments', { signal });
    return readDepartments(response.data);
  },
  async createDepartment(payload: CreateDepartmentPayload): Promise<DepartmentDto> {
    const response = await apiClient.post<unknown>('/departments', payload);
    if (!isDepartment(response.data)) {
      throw new AppError('Phản hồi tạo phòng ban không hợp lệ.', 'invalid-response');
    }
    return response.data;
  },
  async updateDepartment(id: string, payload: UpdateDepartmentPayload): Promise<DepartmentDto> {
    const response = await apiClient.put<unknown>(`/departments/${encodeURIComponent(id)}`, payload);
    if (!isDepartment(response.data)) {
      throw new AppError('Phản hồi cập nhật phòng ban không hợp lệ.', 'invalid-response');
    }
    return response.data;
  },
  async assignRoles(userId: string, payload: AssignRolesPayload) {
    const response = await apiClient.put<unknown>(`/users/${encodeURIComponent(userId)}/roles`, payload);
    return readMessageResult(response.data);
  },
  async updateUserStatus(userId: string, payload: UpdateUserStatusPayload) {
    const response = await apiClient.put<unknown>(`/users/${encodeURIComponent(userId)}/status`, payload);
    return readMessageResult(response.data);
  },
  async unlockUser(userId: string) {
    const response = await apiClient.post<unknown>(`/users/${encodeURIComponent(userId)}/unlock`);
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
