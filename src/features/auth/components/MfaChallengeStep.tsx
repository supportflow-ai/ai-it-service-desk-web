import { useState } from 'react';
import { Alert, Button, Form, Input, Space, Typography } from 'antd';
import { describeMfaLoginError } from '../lib/loginErrorMessage';

interface MfaChallengeStepProps {
  expiresInSeconds?: number;
  pending: boolean;
  error: unknown;
  onSubmit: (payload: { code: string; useRecoveryCode: boolean }) => Promise<void>;
  onCancel: () => void;
}

export function MfaChallengeStep({
  expiresInSeconds,
  pending,
  error,
  onSubmit,
  onCancel,
}: MfaChallengeStepProps) {
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [form] = Form.useForm<{ code: string }>();
  const errorMessage = error ? describeMfaLoginError(error) : null;
  const expiryMinutes = expiresInSeconds ? Math.max(1, Math.round(expiresInSeconds / 60)) : null;

  const toggleMode = () => {
    setUseRecoveryCode((prev) => !prev);
    form.resetFields();
  };

  return (
    <div data-testid="mfa-challenge-step">
      <Alert
        className="sf-auth-alert"
        type="info"
        showIcon
        message="Yêu cầu xác thực hai lớp (MFA)"
        description={
          expiryMinutes
            ? `Phiên xác thực có hiệu lực trong khoảng ${expiryMinutes} phút.`
            : 'Nhập mã từ ứng dụng xác thực hoặc dùng mã khôi phục.'
        }
      />
      {errorMessage && (
        <Alert className="sf-auth-alert" type="error" showIcon message={errorMessage} />
      )}
      <Form<{ code: string }>
        form={form}
        layout="vertical"
        disabled={pending}
        scrollToFirstError={{ focus: true }}
        onFinish={async (values) => {
          await onSubmit({ code: values.code.trim(), useRecoveryCode });
        }}
      >
        <Form.Item
          name="code"
          label={useRecoveryCode ? 'Mã khôi phục' : 'Mã xác thực (6 chữ số)'}
          rules={
            useRecoveryCode
              ? [{ required: true, whitespace: true, message: 'Vui lòng nhập mã khôi phục.' }]
              : [
                { required: true, whitespace: true, message: 'Vui lòng nhập mã xác thực.' },
                { pattern: /^\d{6}$/, message: 'Mã TOTP gồm đúng 6 chữ số.' },
              ]
          }
        >
          <Input
            autoFocus
            autoComplete={useRecoveryCode ? 'off' : 'one-time-code'}
            inputMode={useRecoveryCode ? 'text' : 'numeric'}
            placeholder={useRecoveryCode ? 'Nhập mã khôi phục' : '000000'}
            maxLength={useRecoveryCode ? 64 : 6}
          />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={pending} className="sf-auth-submit">
          Xác nhận đăng nhập
        </Button>
      </Form>
      <Space direction="vertical" size={8} style={{ width: '100%', marginTop: 12 }}>
        <Button type="link" block disabled={pending} onClick={toggleMode}>
          {useRecoveryCode ? 'Dùng mã xác thực 6 chữ số (TOTP)' : 'Sử dụng mã khôi phục'}
        </Button>
        <Button type="text" block disabled={pending} onClick={onCancel}>
          <Typography.Text type="secondary">Quay lại đăng nhập</Typography.Text>
        </Button>
      </Space>
    </div>
  );
}
