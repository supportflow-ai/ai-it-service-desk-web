import { useState } from 'react';
import { Alert, Button, Form, Input, Modal, Select, Space, Tag, Typography } from 'antd';
import { BulbOutlined, SwapOutlined } from '@ant-design/icons';
import type { TicketDto } from '../model/ticket.types';
import { ticketCategoryLabels } from '../model/ticketCategories';
import { suggestSupportTeamByCategory } from '../model/supportTeams';
import { useSupportTeams } from '../hooks/useSupportTeams';
import { useSupportTeamLabel } from '../hooks/useSupportTeamLabel';
import { useTransferTicketTeam } from '../hooks/useTransferTicketTeam';
import { describeTicketError } from '../lib/ticketErrorMessage';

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
    <Modal
      title={
        <Space>
          <SwapOutlined style={{ color: 'var(--primary, #1890ff)' }} />
          <span>Điều phối & Chuyển đội xử lý</span>
        </Space>
      }
      open={open}
      onCancel={onClose}
      destroyOnHidden
      footer={null}
      width={560}
    >
      <TicketTransferForm ticket={ticket} onClose={onClose} onReload={onReload} />
    </Modal>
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
      {failure && (
        <Alert
          type="error"
          showIcon
          message={failure.message}
          action={failure.reloadable ? <Button size="small" onClick={handleReload}>Tải lại</Button> : undefined}
          style={{ marginBottom: 16 }}
        />
      )}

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
      <div style={{ background: 'var(--sf-subtle, #f5f5f5)', padding: '10px 14px', borderRadius: 6, marginBottom: 16 }}>
        <Space direction="vertical" size={4} style={{ width: '100%' }}>
          <div>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>Đội đang phụ trách: </Typography.Text>
            <Tag color="default" style={{ fontWeight: 500 }}>{currentTeamName}</Tag>
          </div>

          {suggestedTeam && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
              <Space size={6} wrap>
                <BulbOutlined style={{ color: '#faad14' }} />
                <Typography.Text style={{ fontSize: 13 }}>
                  Gợi ý theo danh mục <strong>{ticketCategoryLabels[ticket.categoryId]}</strong>:
                </Typography.Text>
                <Tag color="cyan">{suggestedTeam.name}</Tag>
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

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
          <Button onClick={onClose} disabled={transferMutation.isPending}>
            Hủy
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            icon={<SwapOutlined />}
            loading={transferMutation.isPending}
            style={{ borderRadius: 6 }}
          >
            Xác nhận chuyển đội
          </Button>
        </div>
      </Form>
    </div>
  );
}
