import { ActionModal } from '@/shared/ui/ActionModal';
import { useState } from 'react';
import { Radio, Space } from 'antd';
import { TicketStatus } from '../../model/ticket.types';
import type { PendingTicketStatus } from '../../model/ticket.types';

export function TicketPendDialog({
  open,
  onClose,
  onConfirm,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (status: PendingTicketStatus) => void;
  loading?: boolean;
}) {
  const [status, setStatus] = useState<PendingTicketStatus>(TicketStatus.PendingUser);
  return (
    <ActionModal
      title="Tạm dừng xử lý"
      open={open}
      onClose={onClose}
      confirm={{ label: 'Xác nhận tạm dừng', loading, onConfirm: () => onConfirm(status) }}
    >
      <p>Ticket đang chờ ai? Đồng hồ giải quyết SLA được tạm dừng cho tới khi bạn tiếp tục xử lý.</p>
      <Radio.Group value={status} onChange={(event) => setStatus(event.target.value as PendingTicketStatus)}>
        <Space direction="vertical">
          <Radio value={TicketStatus.PendingUser}>Chờ người dùng phản hồi</Radio>
          <Radio value={TicketStatus.PendingExternal}>Chờ đối tác bên ngoài xử lý</Radio>
        </Space>
      </Radio.Group>
    </ActionModal>
  );
}
