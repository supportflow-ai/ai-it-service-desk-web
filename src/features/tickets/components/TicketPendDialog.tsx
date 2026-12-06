import { useState } from 'react';
import { Button, Modal, Radio, Space } from 'antd';
import { TicketStatus } from '../model/ticket.types';
import type { PendingTicketStatus } from '../model/ticket.types';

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
    <Modal
      title="Tạm dừng xử lý"
      open={open}
      onCancel={onClose}
      footer={
        <Space>
          <Button onClick={onClose}>Hủy</Button>
          <Button type="primary" loading={loading} onClick={() => onConfirm(status)} style={{ borderRadius: 6 }}>
            Xác nhận tạm dừng
          </Button>
        </Space>
      }
    >
      <p>Ticket đang chờ ai? Đồng hồ giải quyết SLA được tạm dừng cho tới khi bạn tiếp tục xử lý.</p>
      <Radio.Group value={status} onChange={(event) => setStatus(event.target.value as PendingTicketStatus)}>
        <Space direction="vertical">
          <Radio value={TicketStatus.PendingUser}>Chờ người dùng phản hồi</Radio>
          <Radio value={TicketStatus.PendingExternal}>Chờ đối tác bên ngoài xử lý</Radio>
        </Space>
      </Radio.Group>
    </Modal>
  );
}
