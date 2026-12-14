import { Table } from 'antd';
import { Link } from 'react-router-dom';
import type { PagedTicketResult } from '../../model/ticket.types';
import { ticketCategoryLabels } from '../../model/ticketCategories';
import { TicketStatusTag } from '../details/TicketStatusTag';

export function TicketTable({ result, loading, page, pageSize, onPageChange }: {
  result: PagedTicketResult | undefined; loading: boolean; page: number; pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
}) {
  return <Table rowKey="id" scroll={{ x: 'max-content' }} dataSource={result?.items ?? []} loading={loading}
    // Only a loaded, empty result says there is nothing yet; while it loads the spinner shows over a blank body.
    locale={{ emptyText: result ? 'Bạn chưa có ticket nào' : <div style={{ minHeight: 96 }} /> }}
    columns={[
      { title: 'Mã Ticket', key: 'number', render: (_, ticket) => <Link to={`/requester-dashboard/tickets/${ticket.id}`}>{ticket.ticketNumber}</Link> },
      { title: 'Tiêu đề', dataIndex: 'title' },
      { title: 'Danh mục', key: 'category', render: (_, ticket) => ticketCategoryLabels[ticket.categoryId] },
      { title: 'Trạng thái', key: 'status', render: (_, ticket) => <TicketStatusTag status={ticket.status} /> },
    ]}
    pagination={{ current: page, pageSize, total: result?.totalCount ?? 0, showSizeChanger: true, onChange: onPageChange }} />;
}
