import { Alert, Checkbox, Input, Modal, Space, Typography } from 'antd';
import type { Role } from '@/features/auth';
import type { AdminUserRow } from '../model/user.types';

const ALL_ROLES: { label: string; value: Role }[] = [
  { label: 'Người yêu cầu (Requester)', value: 'Requester' },
  { label: 'Kỹ thuật viên (Agent)', value: 'Agent' },
  { label: 'Quản trị viên (Admin)', value: 'Admin' },
];

interface RoleAssignmentModalProps {
  user: AdminUserRow | null;
  selectedRoles: Role[];
  onRolesChange: (roles: Role[]) => void;
  error: string | null;
  canSave: boolean;
  confirmLoading: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export function RoleAssignmentModal({
  user,
  selectedRoles,
  onRolesChange,
  error,
  canSave,
  confirmLoading,
  onSave,
  onCancel,
}: RoleAssignmentModalProps) {
  return (
    <Modal
      title="Phân quyền người dùng"
      open={Boolean(user)}
      onCancel={onCancel}
      onOk={onSave}
      okButtonProps={{ disabled: !canSave }}
      confirmLoading={confirmLoading}
      okText="Lưu vai trò"
      cancelText="Hủy"
      destroyOnHidden
    >
      {user && (
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="middle">
          {error && <Alert type="error" showIcon message={error} />}
          <div>
            <Typography.Text type="secondary">Người dùng: </Typography.Text>
            <Typography.Text strong>{user.fullName || user.email || user.userId}</Typography.Text>
          </div>
          <div>
            <Typography.Text style={{ display: 'block', marginBottom: 8 }}>
              Chọn các vai trò áp dụng:
            </Typography.Text>
            <Checkbox.Group
              options={ALL_ROLES}
              value={selectedRoles}
              onChange={(values) => onRolesChange(values as Role[])}
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            />
          </div>
        </Space>
      )}
    </Modal>
  );
}

interface UserStatusModalProps {
  target: { user: AdminUserRow; nextActive: boolean } | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  error: string | null;
  confirmLoading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function UserStatusModal({
  target,
  reason,
  onReasonChange,
  error,
  confirmLoading,
  onConfirm,
  onCancel,
}: UserStatusModalProps) {
  return (
    <Modal
      title={target?.nextActive ? 'Kích hoạt tài khoản' : 'Khóa tài khoản'}
      open={Boolean(target)}
      onCancel={onCancel}
      onOk={onConfirm}
      okButtonProps={{ danger: !target?.nextActive }}
      confirmLoading={confirmLoading}
      okText={target?.nextActive ? 'Xác nhận kích hoạt' : 'Xác nhận khóa'}
      cancelText="Hủy"
      destroyOnHidden
    >
      {target && (
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="middle">
          {error && <Alert type="error" showIcon message={error} />}
          <Typography.Text>
            {target.nextActive
              ? 'Bạn có chắc chắn muốn kích hoạt lại tài khoản '
              : 'Bạn có chắc chắn muốn khóa tài khoản '}
            <Typography.Text strong>
              {target.user.email || target.user.fullName || target.user.userId}
            </Typography.Text>
            ?
          </Typography.Text>
          {!target.nextActive && (
            <div>
              <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                Lý do (tùy chọn):
              </Typography.Text>
              <Input.TextArea
                rows={3}
                value={reason}
                onChange={(e) => onReasonChange(e.target.value)}
                placeholder="Nhập lý do khóa tài khoản..."
                maxLength={300}
              />
            </div>
          )}
        </Space>
      )}
    </Modal>
  );
}
