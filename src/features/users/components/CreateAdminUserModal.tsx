import { useEffect, useState } from 'react';
import { Alert, Checkbox, Form, Input, Modal, Radio, Select, Space } from 'antd';
import type { Role } from '@/features/auth';
import { normalizeError } from '@/shared/api/httpError';
import type { CreateAdminUserPayload, CreateAdminUserResponse, DepartmentDto } from '../model/user.types';

const ROLE_OPTIONS: { label: string; value: Role }[] = [
  { label: 'Người yêu cầu (Requester)', value: 'Requester' },
  { label: 'Kỹ thuật viên (Agent)', value: 'Agent' },
  { label: 'Quản trị viên (Admin)', value: 'Admin' },
];

type PasswordMode = 'invite' | 'initial';

interface CreateAdminUserFormValues {
  email: string;
  fullName?: string;
  phoneNumber?: string;
  departmentId?: string;
  roles: Role[];
  passwordMode: PasswordMode;
  initialPassword?: string;
}

interface CreateAdminUserModalProps {
  open: boolean;
  departments: DepartmentDto[];
  departmentsLoading?: boolean;
  confirmLoading: boolean;
  onSubmit: (payload: CreateAdminUserPayload) => Promise<CreateAdminUserResponse>;
  onCreated: (response: CreateAdminUserResponse) => void;
  onCancel: () => void;
  onAfterClose?: () => void;
}

function describeCreateError(error: unknown): string {
  const normalized = normalizeError(error);
  if (normalized.status === 409) {
    return 'Email này đã tồn tại trong hệ thống.';
  }
  if (normalized.status === 503) {
    return 'Dịch vụ gửi email lời mời tạm thời chưa sẵn sàng. Bạn có thể chọn đặt mật khẩu ban đầu.';
  }
  if (normalized.status === 403) {
    return 'Bạn không có quyền tạo tài khoản người dùng.';
  }
  if (normalized.status === 400 && normalized.serverMessages?.length) {
    return normalized.serverMessages[0] ?? normalized.message;
  }
  return normalized.message;
}

export function CreateAdminUserModal({
  open,
  departments,
  departmentsLoading,
  confirmLoading,
  onSubmit,
  onCreated,
  onCancel,
  onAfterClose,
}: CreateAdminUserModalProps) {
  const [form] = Form.useForm<CreateAdminUserFormValues>();
  const [error, setError] = useState<string | null>(null);
  const passwordMode = Form.useWatch('passwordMode', form) ?? 'invite';

  useEffect(() => {
    if (open) {
      setError(null);
      form.resetFields();
      form.setFieldsValue({
        roles: ['Requester'],
        passwordMode: 'invite',
      });
    }
  }, [open, form]);

  const handleFinish = async (values: CreateAdminUserFormValues) => {
    setError(null);
    const sendInvite = values.passwordMode === 'invite';
    const payload: CreateAdminUserPayload = {
      email: values.email.trim(),
      fullName: values.fullName?.trim() || null,
      phoneNumber: values.phoneNumber?.trim() || null,
      departmentId: values.departmentId || null,
      roles: values.roles,
      sendInvite,
      initialPassword: sendInvite ? null : values.initialPassword?.trim() || null,
    };

    try {
      const result = await onSubmit(payload);
      onCreated(result);
    } catch (err: unknown) {
      setError(describeCreateError(err));
    }
  };

  return (
    <Modal
      rootClassName="ua-modal"
      title="Tạo người dùng mới"
      open={open}
      onCancel={onCancel}
      afterClose={onAfterClose}
      onOk={() => form.submit()}
      okText="Tạo người dùng"
      cancelText="Hủy"
      confirmLoading={confirmLoading}
      width={520}
      style={{ maxWidth: 'calc(100vw - 24px)' }}
      destroyOnHidden
    >
      <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="middle">
        {error && <Alert type="error" showIcon message={error} />}
        <Form<CreateAdminUserFormValues>
          form={form}
          layout="vertical"
          onFinish={(values) => { void handleFinish(values); }}
          requiredMark="optional"
          initialValues={{ roles: ['Requester'], passwordMode: 'invite' }}
        >
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập email.' },
              { type: 'email', message: 'Email không hợp lệ.' },
              { max: 320, message: 'Email tối đa 320 ký tự.' },
            ]}
          >
            <Input placeholder="nguoidung@congty.vn" autoComplete="off" maxLength={320} />
          </Form.Item>

          <Form.Item
            label="Họ tên"
            name="fullName"
            rules={[{ max: 100, message: 'Họ tên tối đa 100 ký tự.' }]}
          >
            <Input placeholder="Nguyễn Văn A" maxLength={100} />
          </Form.Item>

          <Form.Item
            label="Số điện thoại"
            name="phoneNumber"
            rules={[{ max: 20, message: 'Số điện thoại tối đa 20 ký tự.' }]}
          >
            <Input placeholder="0901234567" maxLength={20} />
          </Form.Item>

          <Form.Item label="Phòng ban" name="departmentId">
            <Select
              allowClear
              placeholder="Chưa gán phòng ban"
              loading={departmentsLoading}
              options={departments.map((dept) => ({
                value: dept.id,
                label: `${dept.name} (${dept.code})`,
              }))}
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>

          <Form.Item
            label="Vai trò"
            name="roles"
            rules={[
              {
                validator: (_, value: Role[] | undefined) =>
                  value && value.length > 0
                    ? Promise.resolve()
                    : Promise.reject(new Error('Chọn ít nhất một vai trò.')),
              },
            ]}
          >
            <Checkbox.Group
              options={ROLE_OPTIONS}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            />
          </Form.Item>

          <Form.Item label="Cách kích hoạt tài khoản" name="passwordMode">
            <Radio.Group>
              <Radio value="invite">Gửi email mời đặt mật khẩu</Radio>
              <Radio value="initial">Đặt mật khẩu ban đầu</Radio>
            </Radio.Group>
          </Form.Item>

          {passwordMode === 'initial' && (
            <Form.Item
              label="Mật khẩu ban đầu"
              name="initialPassword"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập mật khẩu ban đầu.' },
                { min: 8, message: 'Mật khẩu tối thiểu 8 ký tự.' },
              ]}
            >
              <Input.Password
                placeholder="Nhập mật khẩu ban đầu (tối thiểu 8 ký tự)"
                autoComplete="new-password"
              />
            </Form.Item>
          )}
        </Form>
      </Space>
    </Modal>
  );
}
