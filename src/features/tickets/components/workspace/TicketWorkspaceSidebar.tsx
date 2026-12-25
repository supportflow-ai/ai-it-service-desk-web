import type { ReactNode } from 'react';
import { Card, Typography } from 'antd';
import { useAuth } from '@/features/auth';
import { useDepartments, useStaffDirectory } from '@/features/users';
import type { TicketDto } from '../../model/ticket.types';
import { assignmentLabel } from '../../model/queue/assignment';
import { ticketCategoryLabels } from '../../model/ticketCategories';
import { TicketPriorityTag } from '../details/TicketPriorityTag';
import { TicketStatusTag } from '../details/TicketStatusTag';

function formatCreatedAt(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'tk-ws-meta-item tk-ws-meta-item--wide' : 'tk-ws-meta-item'}>
      <dt className="tk-ws-meta-label">{label}</dt>
      <dd className="tk-ws-meta-value">{children}</dd>
    </div>
  );
}

const unavailable = <Typography.Text type="secondary">Chưa có thông tin</Typography.Text>;

/** Only fields the backend TicketDto actually returns are shown as values. */
export function TicketWorkspaceSidebar({ ticket }: { ticket: TicketDto }) {
  const { user } = useAuth();
  const staff = useStaffDirectory();
  const departments = useDepartments();
  const departmentName = ticket.requesterDepartmentId
    ? departments.data?.find((d) => d.id === ticket.requesterDepartmentId)?.name ?? null
    : null;

  return (
    <Card
      variant="outlined"
      title="Thông tin ticket"
      size="small"
      className="tk-ws-meta-card"
    >
      <dl className="tk-ws-meta-grid">
        <Field label="Mã ticket"><span className="mono">{ticket.ticketNumber}</span></Field>
        <Field label="Danh mục">{ticketCategoryLabels[ticket.categoryId]}</Field>
        <Field label="Trạng thái"><TicketStatusTag status={ticket.status} /></Field>
        <Field label="Ưu tiên"><TicketPriorityTag priority={ticket.priority} /></Field>
        <Field label="Phòng ban">{departmentName ? departmentName : unavailable}</Field>
        <Field label="Người yêu cầu">{unavailable}</Field>
        <Field label="Phụ trách" wide>{assignmentLabel(ticket, user?.userId, staff.data)}</Field>
        <Field label="Tạo lúc" wide><span className="tk-ws-tabular">{formatCreatedAt(ticket.createdAt)}</span></Field>
      </dl>
    </Card>
  );
}
