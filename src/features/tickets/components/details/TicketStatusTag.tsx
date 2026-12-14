import { StatusTag } from '@/shared/ui/StatusTag';
import { TicketStatus } from '../../model/ticket.types';
import { ticketStatusMeta } from '../../model/ticketStatus';

export function TicketStatusTag({ status }: { status: TicketStatus }) {
  const meta = ticketStatusMeta[status] ?? { label: 'Không xác định', color: 'default' };

  const tone = status === TicketStatus.Resolved || status === TicketStatus.Closed ? 'success'
    : status === TicketStatus.PendingUser || status === TicketStatus.PendingExternal ? 'warning'
    : status === TicketStatus.InProgress ? 'info'
    : status === TicketStatus.Cancelled ? 'danger' : 'neutral';
  return <StatusTag tone={tone} label={meta.label} />;
}
