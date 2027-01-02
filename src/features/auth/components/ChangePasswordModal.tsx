import { useState } from 'react';
import { Alert, Form, Input, Modal, App as AntApp } from 'antd';
import { useChangePassword } from '../hooks/useAuthMutations';
import { normalizeError } from '@/shared/api/httpError';
import { PASSWORD_POLICY_MESSAGE } from '../lib/registerErrorMessage';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const { message } = AntApp.useApp();
  const [form] = Form.useForm();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const changePasswordMutation = useChangePassword();

  const handleSubmit = async (values: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }
    setErrorMessage(null);
    try {
      const res = await changePasswordMutation.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success(res.message || 'Đổi mật khẩu thành công.');
      form.resetFields();
      onClose();
    } catch (err: unknown) {
      setErrorMessage(normalizeError(err).message);
    }
  };

  return (
    <Modal
      className="sf-pwd-modal"
      title="Đổi mật khẩu"
      open={open}
      onCancel={() => {
        form.resetFields();
        setErrorMessage(null);
        onClose();
      }}
      okText="Lưu mật khẩu"
      cancelText="Hủy"
      confirmLoading={changePasswordMutation.isPending}
      onOk={() => form.submit()}
      destroyOnHidden
      style={{ maxWidth: 'calc(100vw - 32px)' }}
      styles={{ body: { paddingTop: 8 } }}
    >
      {errorMessage && <Alert type="error" showIcon message={errorMessage} style={{ marginBottom: 16 }} />}
      <Form form={form} layout="vertical" onFinish={handleSubmit} scrollToFirstError={{ focus: true }}>
        <Form.Item
          name="currentPassword"
          label="Mật khẩu hiện tại"
          rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại.' }]}
        >
          <Input.Password placeholder="Nhập mật khẩu hiện tại" autoComplete="current-password" />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label="Mật khẩu mới"
          rules={[
            { required: true, message: 'Vui lòng nhập mật khẩu mới.' },
            { pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/, message: PASSWORD_POLICY_MESSAGE },
          ]}
        >
          <Input.Password placeholder="Tối thiểu 8 ký tự" autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="confirmPassword"
          label="Xác nhận mật khẩu mới"
          rules={[{ required: true, message: 'Vui lòng xác nhận mật khẩu mới.' }]}
        >
          <Input.Password placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
