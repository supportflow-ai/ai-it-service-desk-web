import { Button, Empty, Table } from 'antd';
import { Link } from 'react-router-dom';
import type { PagedTicketResult } from '../../model/ticket.types';
import { ticketCategoryLabels } from '../../model/ticketCategories';
import { TicketStatusTag } from '../details/TicketStatusTag';

export function TicketTable({ result, loading, page, pageSize, filtered = false, onClearFilters, onPageChange }: {
  result: PagedTicketResult | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  filtered?: boolean;
  onClearFilters?: () => void;
  onPageChange: (page: number, pageSize: number) => void;
}) {
  const emptyText = !result
    ? <div style={{ minHeight: 96 }} />
    : filtered
      ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có ticket nào phù hợp với bộ lọc.">
          {onClearFilters && <Button onClick={onClearFilters}>Xóa bộ lọc</Button>}
        </Empty>
      )
      : 'Bạn chưa có ticket nào';

  return (
    <div className="tk-table-wrap">
      <div className="tk-table-scroll-hint" aria-hidden="true">Vuốt ngang để xem thêm cột →</div>
      <Table className="tk-data-table" rowKey="id" scroll={{ x: 'max-content' }} dataSource={result?.items ?? []} loading={loading}
    // Only a loaded, empty result says there is nothing yet; while it loads the spinner shows over a blank body.
    locale={{ emptyText }}
    columns={[
      { title: 'Mã Ticket', key: 'number', render: (_, ticket) => <Link className="mono tk-ticket-link" to={`/requester-dashboard/tickets/${ticket.id}`}>{ticket.ticketNumber}</Link> },
      { title: 'Tiêu đề', dataIndex: 'title', render: (title: string) => <span className="tk-table-title">{title}</span> },
      { title: 'Danh mục', key: 'category', render: (_, ticket) => ticketCategoryLabels[ticket.categoryId] },
      { title: 'Trạng thái', key: 'status', render: (_, ticket) => <TicketStatusTag status={ticket.status} /> },
    ]}
    pagination={{ current: page, pageSize, total: result?.totalCount ?? 0, showSizeChanger: true, onChange: onPageChange }} />
    </div>
  );
}
