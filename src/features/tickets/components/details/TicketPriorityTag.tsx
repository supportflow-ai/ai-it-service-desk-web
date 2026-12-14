import { StatusTag } from '@/shared/ui/StatusTag';
import { Typography } from 'antd';
import type { TicketPriority } from '../../model/ticket.types';
import { ticketPriorityLabels } from '../../model/ticketPriority';

const tones = { P1: 'danger', P2: 'warning', P3: 'info', P4: 'neutral' } as const;

export function TicketPriorityTag({ priority }: { priority: TicketPriority | null | undefined }) {
  if (!priority) return <Typography.Text type="secondary">Chưa có</Typography.Text>;
  return <StatusTag tone={tones[priority]} label={ticketPriorityLabels[priority]} />;
}
