import { useState } from 'react';
import { Card } from 'antd';
import { useOwnSecurityEvents } from '../hooks/useAccount';
import type { SecurityAuditQuery } from '../model/account.types';
import { SecurityEventsTable } from './SecurityEventsTable';

export function SecurityEventsSection({ active = true }: { active?: boolean }) {
  const [query, setQuery] = useState<SecurityAuditQuery>({ page: 1, pageSize: 20 });
  const eventsQuery = useOwnSecurityEvents(query, active);

  return (
    <Card className="sf-account-card" title="Sự kiện bảo mật cá nhân">
      <SecurityEventsTable
        data={eventsQuery.data}
        loading={eventsQuery.isLoading}
        fetching={eventsQuery.isFetching}
        error={eventsQuery.error}
        query={query}
        onQueryChange={setQuery}
        onRetry={() => { void eventsQuery.refetch(); }}
      />
    </Card>
  );
}
