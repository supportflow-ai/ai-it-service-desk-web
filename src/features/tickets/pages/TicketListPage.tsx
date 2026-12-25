import { Button, Card, Input, Select, Typography } from 'antd';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useTickets } from '../hooks/useTicketQueries';
import { parseMyTicketsSearch, toMyTicketsSearch } from '../lib/agentQueueSearch';
import { isAccessLostError } from '../lib/ticketErrorMessage';
import { defaultMyTicketFilters, myTicketStatusOptions } from '../model/queue/agentQueue';
import { ticketStatusMeta } from '../model/ticketStatus';
import type { MyTicketFilters, TicketStatus } from '../model/ticket.types';
import { TicketTable } from '../components/queue/TicketTable';

const statusOptions = myTicketStatusOptions.map((status) => ({
  value: status,
  label: ticketStatusMeta[status].label,
}));

export function TicketListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseMyTicketsSearch(searchParams);
  const setFilters = (next: MyTicketFilters) => setSearchParams(toMyTicketsSearch(next), { replace: true });
  const hasFilters = filters.query !== '' || filters.status !== null;
  const tickets = useTickets(
    filters.page,
    filters.pageSize,
    hasFilters ? { query: filters.query, status: filters.status } : undefined,
  );
  // 401/403/404 on a refetch means the cached list is no longer ours to display.
  const result = isAccessLostError(tickets.error) ? undefined : tickets.data;
  const changeFilters = (patch: Partial<Pick<MyTicketFilters, 'query' | 'status'>>) => {
    setFilters({ ...filters, ...patch, page: 1 });
  };
  const clearFilters = () => setFilters({ ...defaultMyTicketFilters, pageSize: filters.pageSize });

  return (
    <div className="tk-page tk-list-page">
      <div className="tk-page-header">
        <div className="tk-page-header-copy">
          <span className="tk-page-kicker" aria-hidden="true" />
          <Typography.Title level={2} className="tk-page-title">
            Yêu cầu hỗ trợ của tôi
          </Typography.Title>
        </div>
        <Link to="/tickets/new" className="tk-list-cta">
          Tạo yêu cầu mới
        </Link>
      </div>

      <div className="tk-queue-toolbar tk-my-toolbar">
        <div className="tk-my-filters">
          <Input.Search
            key={`my-q-${filters.query}`}
            aria-label="Tìm yêu cầu của tôi"
            allowClear
            maxLength={200}
            defaultValue={filters.query}
            placeholder="Tìm theo mã ticket hoặc tiêu đề"
            onSearch={(value) => changeFilters({ query: value.trim() })}
          />
          <Select<TicketStatus>
            aria-label="Lọc trạng thái yêu cầu"
            allowClear
            virtual={false}
            placeholder="Trạng thái: Tất cả"
            style={{ width: '100%' }}
            value={filters.status ?? undefined}
            options={statusOptions}
            onChange={(value?: TicketStatus) => changeFilters({ status: value ?? null })}
          />
          {hasFilters && (
            <Button onClick={clearFilters} className="tk-clear-filters-btn">
              Xóa bộ lọc
            </Button>
          )}
        </div>
      </div>

      {tickets.error && (
        <div className="tk-section-gap">
          <ErrorState error={tickets.error} onRetry={() => { void tickets.refetch(); }} />
        </div>
      )}
      {(!tickets.error || result) && (
        <Card variant="outlined" styles={{ body: { padding: 0 } }} className="tk-sheet-card tk-sheet-card--table">
          <TicketTable
            result={result}
            loading={tickets.isFetching}
            page={filters.page}
            pageSize={filters.pageSize}
            filtered={hasFilters}
            onClearFilters={clearFilters}
            onPageChange={(page, pageSize) => {
              setFilters({ ...filters, page: pageSize === filters.pageSize ? page : 1, pageSize });
            }}
          />
        </Card>
      )}
    </div>
  );
}
