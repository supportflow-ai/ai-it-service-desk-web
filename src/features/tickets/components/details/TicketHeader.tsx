import { Space, Typography } from 'antd';
import type { TicketDto } from '../../model/ticket.types';
import { TicketStatusTag } from './TicketStatusTag';

export function TicketHeader({ ticket }: { ticket: TicketDto }) {
  return (
    <div className="tk-detail-header">
      <div className="tk-detail-header-top">
        <Space size={8} wrap>
          <span className="mono tk-detail-ticket-pill">{ticket.ticketNumber}</span>
          <TicketStatusTag status={ticket.status} />
        </Space>
      </div>
      <Typography.Title level={2} className="tk-detail-title">
        {ticket.title}
      </Typography.Title>
    </div>
  );
}
