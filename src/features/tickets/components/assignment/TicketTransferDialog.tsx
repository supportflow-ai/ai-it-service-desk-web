import { ActionModal, DialogActions, DialogError } from '@/shared/ui/ActionModal';
import { StatusTag } from '@/shared/ui/StatusTag';
import { useState } from 'react';
import { Alert, Button, Form, Input, Select, Space, Tag, Typography } from 'antd';
import { BulbOutlined, SwapOutlined } from '@ant-design/icons';
import type { TicketDto } from '../../model/ticket.types';
import { ticketCategoryLabels } from '../../model/ticketCategories';
import { suggestSupportTeamByCategory } from '../../model/queue/supportTeams';
import { useSupportTeams, useSupportTeamLabel } from '@/features/support-teams';
import { useTransferTicketTeam } from '../../hooks/useTicketAssignment';
import { describeTicketError } from '../../lib/ticketErrorMessage';

interface TicketTransferDialogProps {
  ticket: TicketDto;
  open: boolean;
  onClose: () => void;
  onReload: () => void;
}

interface TransferFormValues {
  targetTeamId: string;
  reason: string;
}

const transferMessages = {
  400: 'Không thể chuyển đội: thông tin không hợp lệ hoặc ticket đã thay đổi. Hãy tải lại để xem trạng thái mới nhất.',
  403: 'Bạn không có quyền chuyển đội cho ticket này.',
};

export function TicketTransferDialog({ ticket, open, onClose, onReload }: TicketTransferDialogProps) {
  return (
    <ActionModal
      title={
        <Space>
          <SwapOutlined style={{ color: 'var(--action-primary)' }} />
          <span>Điều phối & Chuyển đội xử lý</span>
        </Space>
      }
      open={open}
      onClose={onClose}
      width={560}
    >
      <TicketTransferForm ticket={ticket} onClose={onClose} onReload={onReload} />
    </ActionModal>
  );
}

function TicketTransferForm({ ticket, onClose, onReload }: Omit<TicketTransferDialogProps, 'open'>) {
  const [form] = Form.useForm<TransferFormValues>();
  const supportTeams = useSupportTeams();
  const transferMutation = useTransferTicketTeam(ticket.id);

  const [base, setBase] = useState({ revision: ticket.revision, adoptReloaded: false });
  if (base.adoptReloaded && ticket.revision !== base.revision) {
    setBase({ revision: ticket.revision, adoptReloaded: false });
  }

  const failure = transferMutation.isError ? describeTicketError(transferMutation.error, transferMessages) : null;

  const teams = supportTeams.data;
  const currentTeamName = useSupportTeamLabel(ticket.supportTeamId);
  const suggestedTeam = teams ? suggestSupportTeamByCategory(teams, ticket.categoryId) : undefined;
  const canApplySuggestion = !!suggestedTeam && ticket.supportTeamId !== suggestedTeam.id;

  const applySuggestedTeam = () => {
    if (suggestedTeam) form.setFieldsValue({ targetTeamId: suggestedTeam.id });
  };

  const handleFinish = (values: TransferFormValues) => {
    setBase((prev) => ({ ...prev, adoptReloaded: false }));
    transferMutation.mutate(
      {
        targetTeamId: values.targetTeamId,
        reason: values.reason.trim(),
        expectedRevision: base.revision,
      },
      {
        onSuccess: onClose,
      },
    );
  };

  const handleReload = () => {
    transferMutation.reset();
    setBase((prev) => ({ ...prev, adoptReloaded: true }));
    onReload();
  };

  const teamOptions = (teams ?? []).map((team) => ({
    value: team.id,
    label: team.name,
    disabled: team.id === ticket.supportTeamId,
  }));

  return (
    <div style={{ paddingTop: 8 }}>
      {failure && <DialogError message={failure.message} onReload={failure.reloadable ? handleReload : undefined} />}

      {supportTeams.error && (
        <Alert
          type="error"
          showIcon
          message="Không tải được danh sách đội hỗ trợ."
          action={<Button size="small" onClick={() => { void supportTeams.refetch(); }}>Thử lại</Button>}
          style={{ marginBottom: 16 }}
        />
      )}

      {/* Thông tin đội hiện tại & Gợi ý định tuyến theo danh mục */}
      <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border-default)', padding: '10px 14px', borderRadius: 'var(--radius-base)', marginBottom: 16 }}>
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <div>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>Đội đang phụ trách: </Typography.Text>
            <Tag style={{ fontWeight: 500 }}>{currentTeamName}</Tag>
          </div>

          {suggestedTeam && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              <Space size={6} wrap>
                <BulbOutlined style={{ color: 'var(--accent-ink)' }} />
                <Typography.Text style={{ fontSize: 13 }}>
                  Gợi ý theo danh mục <strong>{ticketCategoryLabels[ticket.categoryId]}</strong>:
                </Typography.Text>
                <StatusTag tone="info" label={suggestedTeam.name} />
              </Space>
              {canApplySuggestion && (
                <Button size="small" type="link" onClick={applySuggestedTeam} style={{ padding: 0 }}>
                  Áp dụng gợi ý
                </Button>
              )}
            </div>
          )}
        </Space>
      </div>

      <Form<TransferFormValues>
        form={form}
        layout="vertical"
        scrollToFirstError={{ focus: true }}
        disabled={transferMutation.isPending}
        onFinish={handleFinish}
      >
        <Form.Item
          name="targetTeamId"
          label="Đội nhóm tiếp nhận"
          rules={[{ required: true, message: 'Vui lòng chọn đội nhóm tiếp nhận' }]}
          extra="Nếu kỹ thuật viên đang phụ trách không thuộc đội mới, ticket sẽ được gỡ phân công."
        >
          <Select
            placeholder="Chọn đội nhóm tiếp nhận xử lý"
            options={teamOptions}
            loading={supportTeams.isLoading}
            disabled={!!supportTeams.error}
            notFoundContent="Chưa có đội hỗ trợ nào."
            style={{ width: '100%' }}
            aria-label="Đội nhóm tiếp nhận"
          />
        </Form.Item>

        <Form.Item
          name="reason"
          label="Lý do chuyển đội"
          rules={[
            { required: true, message: 'Vui lòng nhập lý do chuyển đội' },
            { min: 10, message: 'Lý do chuyển đội phải có ít nhất 10 ký tự' },
          ]}
        >
          <Input.TextArea
            rows={4}
            placeholder="Mô tả lý do điều phối (ví dụ: Vấn đề vượt thẩm quyền L1, cần kỹ thuật viên mạng cấu hình lại switch/router...)"
            maxLength={1000}
            showCount
            aria-label="Lý do chuyển đội"
          />
        </Form.Item>

        <DialogActions onClose={onClose} label="Xác nhận chuyển đội" icon={<SwapOutlined />} loading={transferMutation.isPending} />
      </Form>
    </div>
  );
}
