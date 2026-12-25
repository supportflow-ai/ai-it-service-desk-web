import { useEffect, useRef } from 'react';
import { Table, Typography } from 'antd';
import type { TableRef } from 'antd/es/table';
import { Link } from 'react-router-dom';
import { hasAnyRole, useAuth } from '@/features/auth';
import type { PagedTicketResult, TicketDto } from '../../model/ticket.types';
import { AGENT_QUEUE_PAGE_SIZES, agentQueueEmptyText } from '../../model/queue/agentQueue';
import { assignmentLabel } from '../../model/queue/assignment';
import { ticketCategoryLabels } from '../../model/ticketCategories';
import { useStaffDirectory } from '@/features/users';
import { workspaceTicketPath } from '../../lib/agentQueueSearch';
import type { QueueReturnState } from '../../lib/agentQueueSearch';
import { SlaDeadline } from '../sla/SlaDeadline';
import { SlaStatusBadge } from '../sla/SlaStatusBadge';
import { TicketPriorityTag } from '../details/TicketPriorityTag';
import { TicketStatusTag } from '../details/TicketStatusTag';

interface AgentQueueTableProps {
  result: PagedTicketResult | undefined;
  /** The load failed with nothing to show: the error above says so, so the table must not claim there are no tickets. */
  failed?: boolean;
  loading: boolean;
  page: number;
  pageSize: number;
  returnState: QueueReturnState;
  onPageChange: (page: number, pageSize: number) => void;
  onOpen: (ticket: TicketDto) => void;
}

function formatCreatedAt(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function AgentQueueTable({ result, failed = false, loading, page, pageSize, returnState, onPageChange, onOpen }: AgentQueueTableProps) {
  const { user } = useAuth();
  // The ticket carries only the assignee's id; the name comes from the staff-only directory.
  const staff = useStaffDirectory();
  const tableRef = useRef<TableRef>(null);

  useEffect(() => {
    const scroller = tableRef.current?.nativeElement.querySelector<HTMLElement>('.ant-table-content');
    if (!scroller) return;
    // Keep the horizontal table scroller keyboard-reachable with an accessible region name.
    scroller.setAttribute('tabindex', '0');
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('aria-label', 'Bảng hàng đợi xử lý');
  }, []);

  // Without a result the table is either still loading (its spinner shows over a blank body) or
  // failed: only a loaded, empty result may say there is nothing to show.
  const emptyText = result !== undefined
    ? agentQueueEmptyText(hasAnyRole(user?.roles ?? [], ['Admin']))
    : failed ? 'Chưa tải được hàng đợi.' : <div style={{ minHeight: 96 }} />;
  return (
    <div className="tk-table-wrap">
      <div className="tk-table-scroll-hint" aria-hidden="true">Vuốt ngang để xem thêm cột →</div>
      <Table<TicketDto>
        ref={tableRef}
      className="tk-data-table tk-queue-table"
      rowKey="id"
      size="middle"
      // The columns keep their width; a narrow screen scrolls the table sideways instead of cutting the last ones off.
      scroll={{ x: 'max-content' }}
      dataSource={result?.items ?? []}
      loading={loading}
      locale={{ emptyText }}
      onRow={(ticket) => ({
        // The ticket link handles its own clicks (including opening in a new tab).
        onClick: (event) => {
          if (event.target instanceof Element && event.target.closest('a')) return;
          onOpen(ticket);
        },
        style: { cursor: 'pointer' },
      })}
      columns={[
        {
          title: 'Mã',
          key: 'number',
          width: 140,
          render: (_, ticket) => (
            <Link className="mono tk-ticket-link" to={workspaceTicketPath(ticket.id)} state={returnState} aria-label={`Mở ticket ${ticket.ticketNumber}`}>
              {ticket.ticketNumber}
            </Link>
          ),
        },
        {
          title: 'Tiêu đề',
          key: 'title',
          render: (_, ticket) => (
            <div style={{ minWidth: 0 }}>
              <div className="tk-table-title">{ticket.title}</div>
              <Typography.Text type="secondary" ellipsis style={{ fontSize: 12, maxWidth: 'min(420px, 60vw)' }}>
                {ticket.description}
              </Typography.Text>
            </div>
          ),
        },
        { title: 'Danh mục', key: 'category', render: (_, ticket) => ticketCategoryLabels[ticket.categoryId] },
        { title: 'Trạng thái', key: 'status', render: (_, ticket) => <TicketStatusTag status={ticket.status} /> },
        { title: 'Ưu tiên', key: 'priority', render: (_, ticket) => <TicketPriorityTag priority={ticket.priority} /> },
        {
          title: 'SLA',
          key: 'sla',
          render: (_, ticket) => (
            <div className="tk-queue-sla-cell">
              <SlaStatusBadge sla={ticket.sla} />
              <SlaDeadline sla={ticket.sla} />
            </div>
          ),
        },
        {
          title: 'Người xử lý',
          key: 'assignee',
          render: (_, ticket) => ticket.assignedToId === null
            ? <Typography.Text type="secondary">Chưa phân công</Typography.Text>
            : assignmentLabel(ticket, user?.userId, staff.data),
        },
        { title: 'Ngày tạo', key: 'created', align: 'right', render: (_, ticket) => <span className="tk-tabular">{formatCreatedAt(ticket.createdAt)}</span> },
      ]}
      pagination={{
        current: page,
        pageSize,
        total: result?.totalCount ?? 0,
        showSizeChanger: true,
        pageSizeOptions: [...AGENT_QUEUE_PAGE_SIZES],
        showTotal: (total, [from, to]) => `${from}–${to} trên ${total} ticket`,
        onChange: onPageChange,
      }}
      />
    </div>
  );
}
