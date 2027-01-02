import { useEffect, useState } from 'react';
import { Input, Typography } from 'antd';
import { ActionModal } from '@/shared/ui/ActionModal';

export function TicketResolveDialog({
  open,
  onClose,
  onConfirm,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (resolutionNote?: string) => void;
  loading?: boolean;
}) {
  const [resolutionNote, setResolutionNote] = useState('');

  useEffect(() => {
    if (!open) setResolutionNote('');
  }, [open]);

  return (
    <ActionModal
      title="Giải quyết ticket"
      open={open}
      onClose={onClose}
      confirm={{ label: 'Xác nhận giải quyết', loading, onConfirm: () => onConfirm(resolutionNote) }}
    >
      <p>Bạn đã xử lý xong sự cố này và muốn chuyển ticket sang trạng thái <b>Đã giải quyết</b>?</p>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="ticket-resolution-note" style={{ display: 'block', fontWeight: 500, marginBottom: 6 }}>
          Ghi chú giải quyết (tùy chọn)
        </label>
        <Input.TextArea
          id="ticket-resolution-note"
          aria-label="Ghi chú giải quyết"
          rows={3}
          maxLength={2000}
          showCount
          disabled={loading}
          value={resolutionNote}
          onChange={(e) => setResolutionNote(e.target.value)}
          placeholder="Mô tả ngắn gọn cách xử lý để người yêu cầu nắm thông tin..."
        />
        <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 6 }}>
          Ghi chú (nếu có) sẽ hiển thị công khai trên dòng thời gian của ticket.
        </Typography.Text>
      </div>
    </ActionModal>
  );
}
