import { apiClient } from '@/shared/api/apiClient';
import { AppError } from '@/shared/api/httpError';
import { readMessageResult } from '@/shared/api/messageResult';
import { isRecord } from '@/shared/lib/guards';
import type {
  AdminUserRow,
  AssignRolesPayload,
  CreateAdminUserPayload,
  CreateAdminUserResponse,
  CreateDepartmentPayload,
  DepartmentDto,
  UpdateDepartmentPayload,
  UpdateUserDepartmentPayload,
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

const optionalStringOrNull = (value: unknown) => value === undefined || value === null || typeof value === 'string';
const optionalBooleanOrNull = (value: unknown) => value === undefined || value === null || typeof value === 'boolean';

function isAdminRow(value: unknown): value is AdminUserRow {
  return isRecord(value) && typeof value.userId === 'string' && value.userId.length > 0
    && optionalStringOrNull(value.email)
    && (value.fullName === null || typeof value.fullName === 'string')
    && (value.isActive === undefined || typeof value.isActive === 'boolean')
    && (value.isLockedOut === undefined || typeof value.isLockedOut === 'boolean')
    && optionalStringOrNull(value.departmentId)
    && optionalStringOrNull(value.departmentName)
    && optionalStringOrNull(value.avatarUrl)
    && optionalBooleanOrNull(value.emailConfirmed)
    && optionalBooleanOrNull(value.mfaEnabled)
    && optionalBooleanOrNull(value.mustChangePassword)
    && typeof value.version === 'string' && value.version.trim().length > 0
    && Array.isArray(value.roles) && value.roles.length > 0
    && new Set(value.roles).size === value.roles.length
    && value.roles.every((role) => role === 'Requester' || role === 'Agent' || role === 'Admin');
}

function isValidRole(role: unknown): role is 'Requester' | 'Agent' | 'Admin' {
  return role === 'Requester' || role === 'Agent' || role === 'Admin';
}

function isCreateAdminUserResponse(value: unknown): value is CreateAdminUserResponse {
  return isRecord(value)
    && typeof value.userId === 'string' && value.userId.length > 0
    && optionalStringOrNull(value.email)
    && optionalStringOrNull(value.fullName)
    && optionalStringOrNull(value.departmentId)
    && typeof value.inviteQueued === 'boolean'
    && Array.isArray(value.roles) && value.roles.length > 0
    && value.roles.every(isValidRole);
}

export const userApi = {
  async getAdminUsers(
    page: number,
    role: string | undefined,
    signal: AbortSignal,
    query?: string,
    departmentId?: string,
  ) {
    const trimmedQuery = query?.trim() || undefined;
    const trimmedDept = departmentId?.trim() || undefined;
    const { data } = await apiClient.get<unknown>('/admin/users', {
      params: { page, pageSize: 20, role, query: trimmedQuery, departmentId: trimmedDept },
      signal,
    });
    if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isAdminRow)
      || data.page !== page || data.pageSize !== 20 || typeof data.totalCount !== 'number'
      || !Number.isSafeInteger(data.totalCount) || data.totalCount < data.items.length) {
      throw new AppError('Danh sách phân quyền không hợp lệ.', 'invalid-response');
    }
    return { items: data.items, totalCount: data.totalCount };
  },
  async createAdminUser(payload: CreateAdminUserPayload): Promise<CreateAdminUserResponse> {
    const response = await apiClient.post<unknown>('/admin/users', payload);
    if (!isCreateAdminUserResponse(response.data)) {
      throw new AppError('Phản hồi tạo người dùng không hợp lệ.', 'invalid-response');
    }
    return {
      userId: response.data.userId,
      email: response.data.email ?? null,
      fullName: response.data.fullName ?? null,
      roles: response.data.roles,
      departmentId: response.data.departmentId ?? null,
      inviteQueued: response.data.inviteQueued,
    };
  },
  async updateUserDepartment(userId: string, payload: UpdateUserDepartmentPayload): Promise<void> {
    await apiClient.put(`/users/${encodeURIComponent(userId)}/department`, payload);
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
