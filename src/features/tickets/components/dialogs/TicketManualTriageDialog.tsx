import { useEffect, useState } from 'react';
import { Select, Space, Typography } from 'antd';
import { ActionModal, DialogActions, DialogError } from '@/shared/ui/ActionModal';
import { useTriageTicket } from '../../hooks/useTicketLifecycle';
import { describeTicketError } from '../../lib/ticketErrorMessage';
import { TriageLevel } from '../../model/ticket.types';
import type { TicketDto } from '../../model/ticket.types';

const levelOptions: { value: TriageLevel; label: string }[] = [
  { value: TriageLevel.Low, label: 'Thấp' },
  { value: TriageLevel.Medium, label: 'Trung bình' },
  { value: TriageLevel.High, label: 'Cao' },
];

const triageMessages = {
  400: 'Không thể phân loại ticket ở trạng thái hiện tại. Hãy tải lại để kiểm tra.',
  403: 'Chỉ nhân viên hỗ trợ (Agent hoặc Admin) mới có quyền phân loại ticket.',
};

interface TicketManualTriageDialogProps {
  ticket: TicketDto;
  open: boolean;
  onClose: () => void;
  onReload: () => void;
}

export function TicketManualTriageDialog({ ticket, open, onClose, onReload }: TicketManualTriageDialogProps) {
  const [impact, setImpact] = useState<TriageLevel | undefined>(ticket.impact ?? undefined);
  const [urgency, setUrgency] = useState<TriageLevel | undefined>(ticket.urgency ?? undefined);
  const [touched, setTouched] = useState(false);
  const triageMutation = useTriageTicket(ticket.id);

  useEffect(() => {
    if (open) {
      setImpact(ticket.impact ?? undefined);
      setUrgency(ticket.urgency ?? undefined);
      setTouched(false);
      triageMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ticket.impact, ticket.urgency]);

  const failure = triageMutation.isError
    ? describeTicketError(triageMutation.error, triageMessages, [400, 409])
    : null;

  const handleConfirm = () => {
    setTouched(true);
    if (!impact || !urgency || triageMutation.isPending) return;
    triageMutation.mutate(
      { impact, urgency, expectedRevision: ticket.revision },
      { onSuccess: () => onClose() },
    );
  };

  const handleReload = () => {
    triageMutation.reset();
    onReload();
  };

  return (
    <ActionModal title="Phân loại thủ công (Impact / Urgency)" open={open} onClose={onClose}>
      {failure && <DialogError message={failure.message} onReload={failure.reloadable ? handleReload : undefined} />}

      <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
        Hệ thống sẽ tự động tính lại mức ưu tiên (P1–P4) và hạn SLA theo ma trận Ảnh hưởng × Khẩn cấp.
      </Typography.Paragraph>

      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <div>
          <label htmlFor="manual-triage-impact" style={{ display: 'block', fontWeight: 500, marginBottom: 4 }}>
            Mức ảnh hưởng
          </label>
          <Select<TriageLevel>
            id="manual-triage-impact"
            aria-label="Mức ảnh hưởng"
            virtual={false}
            placeholder="Chọn mức ảnh hưởng"
            value={impact}
            options={levelOptions}
            disabled={triageMutation.isPending}
            onChange={(value) => { setImpact(value); triageMutation.reset(); }}
            style={{ width: '100%' }}
          />
          {touched && !impact && (
            <Typography.Text type="danger" style={{ fontSize: 12 }}>Vui lòng chọn mức ảnh hưởng.</Typography.Text>
          )}
        </div>

        <div>
          <label htmlFor="manual-triage-urgency" style={{ display: 'block', fontWeight: 500, marginBottom: 4 }}>
            Mức khẩn cấp
          </label>
          <Select<TriageLevel>
            id="manual-triage-urgency"
            aria-label="Mức khẩn cấp"
            virtual={false}
            placeholder="Chọn mức khẩn cấp"
            value={urgency}
            options={levelOptions}
            disabled={triageMutation.isPending}
            onChange={(value) => { setUrgency(value); triageMutation.reset(); }}
            style={{ width: '100%' }}
          />
          {touched && !urgency && (
            <Typography.Text type="danger" style={{ fontSize: 12 }}>Vui lòng chọn mức khẩn cấp.</Typography.Text>
          )}
        </div>
      </Space>

      <DialogActions
        onClose={onClose}
        label="Lưu phân loại"
        loading={triageMutation.isPending}
        onConfirm={handleConfirm}
      />
    </ActionModal>
  );
}
