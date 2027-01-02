import { useEffect, useState } from 'react';
import { Alert, Button, Form, Input, Space, Typography } from 'antd';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { useResendVerification, useVerifyEmail } from '../hooks/useAuthMutations';
import { describeVerifyEmailError, RESEND_VERIFICATION_SENT_MESSAGE } from '../lib/loginErrorMessage';
import { normalizeError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [form] = Form.useForm<{ email: string; code: string }>();
  const [verified, setVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  useEffect(() => {
    const queryEmail = searchParams.get('email');
    const queryCode = searchParams.get('code') ?? searchParams.get('token');
    const stateEmail = isRecord(location.state) && typeof location.state.email === 'string'
      ? location.state.email
      : null;

    if (queryEmail || stateEmail) {
      form.setFieldValue('email', (queryEmail ?? stateEmail ?? '').trim());
    }
    if (queryCode) {
      form.setFieldValue('code', queryCode.trim());
    }
    // Strip verification tokens/codes from URL bar immediately after reading into form memory.
    if (queryCode || queryEmail) {
      navigate('/verify-email', { replace: true });
    }
  }, [form, location.state, navigate, searchParams]);

  const handleVerify = async (values: { email: string; code: string }) => {
    setErrorMessage(null);
    setResendMessage(null);
    try {
      await verifyMutation.mutateAsync({ email: values.email.trim(), code: values.code.trim() });
      form.resetFields(['code']);
      setVerified(true);
    } catch (err: unknown) {
      setErrorMessage(describeVerifyEmailError(err));
    }
  };

  const handleResend = async () => {
    setErrorMessage(null);
    setResendMessage(null);
    try {
      const { email } = await form.validateFields(['email']);
      await resendMutation.mutateAsync({ email: email.trim() });
      setResendMessage(RESEND_VERIFICATION_SENT_MESSAGE);
    } catch (err: unknown) {
      if (isRecord(err) && 'errorFields' in err) return;
      const normalized = normalizeError(err);
      setErrorMessage(normalized.message);
    }
  };

  return (
    <AuthShell mode="forgot">
      <span className="sf-auth-eyebrow">SupportFlow</span>
      <Typography.Title level={2} className="sf-auth-title">
        Xác minh email
      </Typography.Title>
      <Typography.Paragraph className="sf-auth-subtitle">
        Nhập email và mã xác minh đã gửi tới hộp thư của bạn.
      </Typography.Paragraph>
      {errorMessage && (
        <Alert className="sf-auth-alert" type="error" showIcon message={errorMessage} />
      )}
      {resendMessage && (
        <Alert className="sf-auth-alert" type="success" showIcon message={resendMessage} />
      )}
      {verified ? (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            className="sf-auth-alert"
            type="success"
            showIcon
            message="Xác minh email thành công"
            description="Bạn có thể đăng nhập bằng tài khoản của mình ngay bây giờ."
          />
          <Button type="primary" block className="sf-auth-submit" onClick={() => navigate('/login', { replace: true })}>
            Đăng nhập ngay
          </Button>
        </Space>
      ) : (
        <Form<{ email: string; code: string }>
          form={form}
          layout="vertical"
          disabled={verifyMutation.isPending}
          scrollToFirstError={{ focus: true }}
          onFinish={handleVerify}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email.' },
              { type: 'email', message: 'Email không hợp lệ.' },
            ]}
          >
            <Input autoComplete="email" inputMode="email" placeholder="example@domain.com" />
          </Form.Item>
          <Form.Item
            name="code"
            label="Mã xác minh"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập mã xác minh.' }]}
          >
            <Input autoComplete="one-time-code" placeholder="Nhập mã xác minh từ email" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={verifyMutation.isPending} className="sf-auth-submit">
            Xác minh email
          </Button>
          <Button
            type="link"
            block
            loading={resendMutation.isPending}
            onClick={() => { void handleResend(); }}
            style={{ marginTop: 8 }}
          >
            Gửi lại mã xác minh
          </Button>
        </Form>
      )}
      <div className="sf-auth-footer sf-auth-footer--center">
        <Link to="/login">Quay lại đăng nhập</Link>
      </div>
    </AuthShell>
  );
}
