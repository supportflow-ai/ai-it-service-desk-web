import { Alert, Card, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { normalizeError } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useAgentQueue } from '../hooks/useTicketQueries';
import { useAgentQueueFilters } from '../hooks/useAgentQueueFilters';
import { AgentQueueToolbar } from '../components/queue/AgentQueueToolbar';
import { AgentQueueTable } from '../components/queue/AgentQueueTable';
import { slaFilterIgnored } from '../model/sla';
import { workspaceTicketPath } from '../lib/agentQueueSearch';
import type { QueueReturnState } from '../lib/agentQueueSearch';
import type { AgentQueueFilters } from '../model/ticket.types';

export function AgentQueuePage() {
  const navigate = useNavigate();
  const { filters, setFilters, search } = useAgentQueueFilters();
  const queue = useAgentQueue(filters);
  const errorStatus = queue.error ? normalizeError(queue.error).status : undefined;
  // 403/404 means the queue is no longer ours to show, even if an older page is cached.
  const result = errorStatus === 403 || errorStatus === 404 ? undefined : queue.data;
  const returnState: QueueReturnState = { queueSearch: search };

  // Any filter change starts again from the first page.
  const changeFilters = (patch: Partial<AgentQueueFilters>) => setFilters({ ...filters, ...patch, page: 1 });

  return (
    <div className="tk-page tk-queue-page">
      <div className="tk-page-header">
        <div className="tk-page-header-copy">
          <span className="tk-page-kicker" aria-hidden="true" />
          <Typography.Title level={2} className="tk-page-title">
            Hàng đợi xử lý
          </Typography.Title>
        </div>
      </div>

      <AgentQueueToolbar filters={filters} totalCount={result?.totalCount} onChange={changeFilters} />

      {queue.error && (
        <div className="tk-section-gap">
          <ErrorState error={queue.error} onRetry={() => { void queue.refetch(); }} />
        </div>
      )}

      {slaFilterIgnored(filters.slaStatus, result?.items ?? []) && (
        <Alert
          type="warning"
          showIcon
          className="tk-alert tk-section-gap"
          message="Backend chưa hỗ trợ lọc theo SLA"
          description="Một số ticket không có thông tin SLA, nên danh sách bên dưới chưa được lọc theo SLA."
        />
      )}

      <Card variant="outlined" styles={{ body: { padding: 0 } }} className="tk-sheet-card tk-sheet-card--table">
        <AgentQueueTable
          result={result}
          failed={queue.isError}
          loading={queue.isFetching}
          page={filters.page}
          pageSize={filters.pageSize}
          returnState={returnState}
          onPageChange={(page, pageSize) => setFilters({ ...filters, page: pageSize === filters.pageSize ? page : 1, pageSize })}
          onOpen={(ticket) => navigate(workspaceTicketPath(ticket.id), { state: returnState })}
        />
      </Card>
    </div>
  );
}
