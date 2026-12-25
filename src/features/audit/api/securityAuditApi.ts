import { readSecurityAuditPage } from '@/features/account';
import type { SecurityAuditLogPage, SecurityAuditQuery } from '@/features/account';
import { apiClient } from '@/shared/api/apiClient';

export const securityAuditApi = {
  async listLogs(query: SecurityAuditQuery, signal?: AbortSignal): Promise<SecurityAuditLogPage> {
    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 50,
    };
    if (query.eventType) params.eventType = query.eventType;
    if (query.userId) params.userId = query.userId;
    if (query.outcome) params.outcome = query.outcome;
    if (query.from) params.from = query.from;
    if (query.to) params.to = query.to;
    const response = await apiClient.get<unknown>('/admin/security-audit-logs', { params, signal });
    return readSecurityAuditPage(response.data);
  },
};
