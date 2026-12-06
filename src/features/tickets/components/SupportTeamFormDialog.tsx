import { Alert, Button, Form, Input, Modal, Space, Switch } from 'antd';
import { TeamOutlined } from '@ant-design/icons';
import type { SupportTeamDto } from '../model/ticket.types';
import { useCreateSupportTeam, useUpdateSupportTeam } from '../hooks/useSupportTeamWrites';
import { describeSupportTeamError } from '../lib/supportTeamErrorMessage';

interface SupportTeamFormDialogProps {
  open: boolean;
  /** Null creates a team; a team edits it. */
  team: SupportTeamDto | null;
  onClose: () => void;
}

interface SupportTeamFormValues {
  code?: string;
  name: string;
  isActive: boolean;
}

const createMessages = {
  403: 'Chỉ Quản trị viên (Admin) mới được tạo đội hỗ trợ.',
  409: 'Mã đội này đã tồn tại. Hãy chọn mã khác.',
};
const updateMessages = {
  403: 'Chỉ Quản trị viên (Admin) mới được sửa đội hỗ trợ.',
  404: 'Không tìm thấy đội này. Danh sách đã được làm mới.',
};

export function SupportTeamFormDialog({ open, team, onClose }: SupportTeamFormDialogProps) {
  return (
    <Modal
      title={
        <Space>
          <TeamOutlined />
          <span>{team ? 'Sửa đội hỗ trợ' : 'Tạo đội hỗ trợ'}</span>
        </Space>
      }
      open={open}
      onCancel={onClose}
      destroyOnHidden
      footer={null}
      width={520}
    >
      <SupportTeamForm team={team} onClose={onClose} />
    </Modal>
  );
}

function SupportTeamForm({ team, onClose }: Omit<SupportTeamFormDialogProps, 'open'>) {
  const [form] = Form.useForm<SupportTeamFormValues>();
  const create = useCreateSupportTeam();
  const update = useUpdateSupportTeam();
  const mutation = team ? update : create;
  const failure = mutation.isError ? describeSupportTeamError(mutation.error, team ? updateMessages : createMessages) : null;
  const active = Form.useWatch('isActive', form);
  const deactivating = !!team && team.isActive && active === false;

  const handleFinish = (values: SupportTeamFormValues) => {
    const name = values.name.trim();
    if (team) {
      update.mutate({ teamId: team.id, payload: { name, isActive: values.isActive } }, { onSuccess: onClose });
    } else {
      create.mutate({ code: (values.code ?? '').trim(), name }, { onSuccess: onClose });
    }
  };

  return (
    <div style={{ paddingTop: 8 }}>
      {failure && <Alert type="error" showIcon message={failure} style={{ marginBottom: 16 }} />}
      <Form<SupportTeamFormValues>
        form={form}
        layout="vertical"
        disabled={mutation.isPending}
        initialValues={{ name: team?.name ?? '', isActive: team?.isActive ?? true }}
        onFinish={handleFinish}
      >
        {team ? (
          <Form.Item label="Mã đội" extra="Mã đội không đổi được sau khi tạo.">
            <Input value={team.code} disabled aria-label="Mã đội (không đổi được)" />
          </Form.Item>
        ) : (
          <Form.Item
            name="code"
            label="Mã đội"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập mã đội' }]}
            extra="Mã ngắn, duy nhất và không đổi được sau khi tạo (ví dụ: NET)."
          >
            <Input placeholder="NET" autoComplete="off" />
          </Form.Item>
        )}
        <Form.Item name="name" label="Tên đội" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên đội' }]}>
          <Input placeholder="Đội Mạng" autoComplete="off" />
        </Form.Item>
        {team && (
          <Form.Item
            name="isActive"
            label="Đang hoạt động"
            valuePropName="checked"
            extra={team.isTriageQueue ? 'Hàng đợi phân loại không tắt được.' : undefined}
          >
            <Switch disabled={team.isTriageQueue || mutation.isPending} />
          </Form.Item>
        )}
        {deactivating && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message="Đội sẽ không còn trong danh sách đội, kể cả khi chuyển đội cho ticket, và không thêm được thành viên. Giao diện này chưa bật lại được đội đã tắt vì danh sách chỉ hiện đội đang hoạt động."
          />
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
          <Button onClick={onClose} disabled={mutation.isPending}>Hủy</Button>
          <Button type="primary" htmlType="submit" loading={mutation.isPending}>
            {team ? 'Lưu thay đổi' : 'Tạo đội'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
