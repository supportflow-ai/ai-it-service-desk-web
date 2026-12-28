import { useState } from 'react';
import { Card, Typography } from 'antd';
import { SecurityEventsTable } from '@/features/account';
import type { SecurityAuditQuery } from '@/features/account';
import { hasAnyRole, useAuth } from '@/features/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { AppError } from '@/shared/api/httpError';
import { useSecurityAuditLogs } from '../hooks/useSecurityAuditLogs';

export function SecurityAuditPage() {
  const { user } = useAuth();
  const isAdmin = hasAnyRole(user?.roles ?? [], ['Admin']);
  const [query, setQuery] = useState<SecurityAuditQuery>({ page: 1, pageSize: 50 });
  const logsQuery = useSecurityAuditLogs(query);

  if (!isAdmin) {
    return (
      <section className="sf-account-page" aria-labelledby="security-audit-title">
        <ErrorState error={new AppError('Bạn không có quyền truy cập nhật ký bảo mật.', 'http', 403)} />
      </section>
    );
  }

  return (
    <section className="sf-account-page" aria-labelledby="security-audit-title">
      <header className="sf-account-header">
        <Typography.Title id="security-audit-title" level={2} className="sf-account-title">
          Nhật ký bảo mật
        </Typography.Title>
        <Typography.Paragraph className="sf-account-subtitle">
          Theo dõi sự kiện xác thực, thay đổi MFA, quản lý phiên và thao tác quản trị trên toàn hệ thống.
        </Typography.Paragraph>
      </header>
      <Card className="sf-account-card">
        <SecurityEventsTable
          data={logsQuery.data}
          loading={logsQuery.isLoading}
          fetching={logsQuery.isFetching}
          error={logsQuery.error}
          query={query}
          showActors
          emptyText="Không tìm thấy nhật ký bảo mật phù hợp."
          onQueryChange={setQuery}
          onRetry={() => { void logsQuery.refetch(); }}
        />
      </Card>
    </section>
  );
}
