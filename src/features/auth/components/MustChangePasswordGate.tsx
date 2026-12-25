import { useState } from 'react';
import { Alert, Button, Form, Input, Typography } from 'antd';
import { LockOutlined, LogoutOutlined } from '@ant-design/icons';
import { normalizeError } from '@/shared/api/httpError';
import { useAuth } from '../hooks/useAuth';
import { useChangePassword } from '../hooks/useAuthMutations';
import { PASSWORD_POLICY_MESSAGE } from '../lib/registerErrorMessage';
import { AuthShell } from './AuthShell';

interface MustChangePasswordGateProps {
  onCompleted: () => void;
}

export function MustChangePasswordGate({ onCompleted }: MustChangePasswordGateProps) {
  const { user, logout } = useAuth();
  const [form] = Form.useForm<{ currentPassword: string; newPassword: string; confirmPassword: string }>();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const changePasswordMutation = useChangePassword();

  const handleFinish = async (values: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (values.currentPassword === values.newPassword) {
      setErrorMessage('Mật khẩu mới phải khác mật khẩu hiện tại.');
      return;
    }
    setErrorMessage(null);
    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      form.resetFields();
      // Backend revokes all refresh tokens on password change; clear session and ask to sign in again.
      await logout();
      onCompleted();
    } catch (err: unknown) {
      const normalized = normalizeError(err);
      setErrorMessage(
        normalized.status === 400
          ? 'Mật khẩu hiện tại không đúng hoặc mật khẩu mới chưa đạt yêu cầu bảo mật.'
          : normalized.message,
      );
    }
  };

  return (
    <div data-testid="must-change-password-gate">
      <AuthShell mode="forgot">
        <span className="sf-auth-eyebrow">SupportFlow</span>
        <Typography.Title level={2} className="sf-auth-title">
          <LockOutlined aria-hidden style={{ marginInlineEnd: 8 }} />
          Cần đổi mật khẩu
        </Typography.Title>
        <Typography.Paragraph className="sf-auth-subtitle">
          Tài khoản <b>{user?.email}</b> cần đặt mật khẩu mới trước khi truy cập hệ thống.
        </Typography.Paragraph>
        <Alert
          className="sf-auth-alert"
          type="warning"
          showIcon
          message="Mật khẩu hiện tại là mật khẩu tạm hoặc đã được yêu cầu thay đổi."
        />
        {errorMessage && (
          <Alert className="sf-auth-alert" type="error" showIcon message={errorMessage} />
        )}
        <Form
          form={form}
          layout="vertical"
          disabled={changePasswordMutation.isPending}
          scrollToFirstError={{ focus: true }}
          onFinish={handleFinish}
        >
          <Form.Item
            name="currentPassword"
            label="Mật khẩu hiện tại"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại.' }]}
          >
            <Input.Password autoComplete="current-password" placeholder="Nhập mật khẩu tạm hoặc hiện tại" />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới.' },
              { pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/, message: PASSWORD_POLICY_MESSAGE },
            ]}
          >
            <Input.Password autoComplete="new-password" placeholder="Tối thiểu 8 ký tự" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Xác nhận mật khẩu mới"
            rules={[{ required: true, message: 'Vui lòng xác nhận mật khẩu mới.' }]}
          >
            <Input.Password autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={changePasswordMutation.isPending} className="sf-auth-submit">
            Đổi mật khẩu và tiếp tục
          </Button>
        </Form>
        <Button
          type="text"
          block
          icon={<LogoutOutlined />}
          disabled={changePasswordMutation.isPending}
          onClick={() => { void logout(); }}
          style={{ marginTop: 12 }}
        >
          Đăng xuất
        </Button>
      </AuthShell>
    </div>
  );
}
