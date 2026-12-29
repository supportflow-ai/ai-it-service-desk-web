import { Card, Space, Typography } from 'antd';
import type { TicketDto } from '../../model/ticket.types';
import { TicketPriorityTag } from '../details/TicketPriorityTag';
import { TicketStatusTag } from '../details/TicketStatusTag';

export function TicketWorkspaceHeader({ ticket }: { ticket: TicketDto }) {
  return (
    <Card variant="outlined" className="tk-ws-header-card">
      <div className="tk-ws-header-top">
        <Space size={[8, 6]} wrap align="center">
          <span className="mono tk-ws-ticket-pill">{ticket.ticketNumber}</span>
          <TicketStatusTag status={ticket.status} />
          {ticket.priority && <TicketPriorityTag priority={ticket.priority} />}
        </Space>
      </div>
      <Typography.Title level={2} className="tk-ws-title">
        {ticket.title}
      </Typography.Title>
      <div className="tk-ws-description-wrap">
        <Typography.Paragraph className="tk-ws-description">
          {ticket.description}
        </Typography.Paragraph>
      </div>
    </Card>
  );
}
