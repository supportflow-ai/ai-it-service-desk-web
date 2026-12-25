import { useQuery } from '@tanstack/react-query';
import { hasAnyRole, useAuth } from '@/features/auth';
import type { SecurityAuditQuery } from '@/features/account';
import { securityAuditApi } from '../api/securityAuditApi';

export const securityAuditKeys = {
  logs: (sessionVersion: number, query: SecurityAuditQuery) =>
    ['security-audit-logs', sessionVersion, query] as const,
};

export function useSecurityAuditLogs(query: SecurityAuditQuery) {
  const { user, status, sessionVersion } = useAuth();
  const isAdmin = status === 'authenticated' && hasAnyRole(user?.roles ?? [], ['Admin']);
  return useQuery({
    queryKey: securityAuditKeys.logs(sessionVersion, query),
    queryFn: ({ signal }) => securityAuditApi.listLogs(query, signal),
    enabled: isAdmin,
    retry: false,
  });
}
