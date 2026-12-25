import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Form, Input, Typography } from 'antd';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { useForgotPassword, useResetPassword } from '../hooks/useAuthMutations';
import { normalizeError } from '@/shared/api/httpError';
import { PASSWORD_POLICY_MESSAGE } from '../lib/registerErrorMessage';

const resetSteps: { key: 'request' | 'reset' | 'success'; label: string }[] = [
  { key: 'request', label: '1. Email' },
  { key: 'reset', label: '2. Mã OTP' },
  { key: 'success', label: '3. Hoàn tất' },
];

export function ForgotPasswordPage() {
  // Opened from the reset link in the OTP email: email and otpCode arrive as search parameters.
  const [searchParams] = useSearchParams();
  const linkEmail = searchParams.get('email')?.trim() ?? '';
  const linkOtpCode = searchParams.get('otpCode')?.trim() ?? '';
  const [step, setStep] = useState<'request' | 'reset' | 'success'>(linkEmail ? 'reset' : 'request');
  const [email, setEmail] = useState(linkEmail);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const prevLinkRef = useRef({ email: linkEmail, otpCode: linkOtpCode });
  const navigate = useNavigate();

  useEffect(() => {
    const prev = prevLinkRef.current;
    if (prev.email === linkEmail && prev.otpCode === linkOtpCode) return;
    prevLinkRef.current = { email: linkEmail, otpCode: linkOtpCode };
    setErrorMessage(null);
    if (linkEmail) {
      setEmail(linkEmail);
      setStep('reset');
    } else {
      setEmail('');
      setStep('request');
    }
  }, [linkEmail, linkOtpCode]);

  const forgotPasswordMutation = useForgotPassword();
  const resetPasswordMutation = useResetPassword();
  const activeStepIndex = resetSteps.findIndex((item) => item.key === step);

  const handleRequestOtp = async (values: { email: string }) => {
    setErrorMessage(null);
    try {
      await forgotPasswordMutation.mutateAsync({ email: values.email });
      setEmail(values.email);
      setStep('reset');
    } catch (err: unknown) {
      setErrorMessage(normalizeError(err).message);
    }
  };

  const handleResetPassword = async (values: { otpCode: string; newPassword: string; confirmPassword: string }) => {
    if (values.newPassword !== values.confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }
    setErrorMessage(null);
    try {
      await resetPasswordMutation.mutateAsync({ email, otpCode: values.otpCode, newPassword: values.newPassword });
      setStep('success');
    } catch (err: unknown) {
      setErrorMessage(normalizeError(err).message);
    }
  };

  return (
    <AuthShell mode="forgot">
      <span className="sf-auth-eyebrow">SupportFlow</span>
      <Typography.Title level={2} className="sf-auth-title">
        Quên mật khẩu
      </Typography.Title>
      <ol className="sf-auth-steps" aria-label="Tiến độ đặt lại mật khẩu">
        {resetSteps.map((item, index) => {
          const done = index < activeStepIndex;
          const current = index === activeStepIndex;
          const stepClass = current
            ? 'sf-auth-step sf-auth-step--current'
            : done
              ? 'sf-auth-step sf-auth-step--done'
              : 'sf-auth-step';
          return (
            <li key={item.key} aria-current={current ? 'step' : undefined} className={stepClass}>
              {item.label}
            </li>
          );
        })}
      </ol>
      {errorMessage && <Alert className="sf-auth-alert" type="error" showIcon message={errorMessage} />}

      {step === 'request' && (
        <Form onFinish={handleRequestOtp} layout="vertical" scrollToFirstError={{ focus: true }}>
          <Typography.Paragraph className="sf-auth-subtitle">
            Nhập email tài khoản của bạn để nhận mã OTP đặt lại mật khẩu.
          </Typography.Paragraph>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email.' },
              { type: 'email', message: 'Email không đúng định dạng.' },
            ]}
          >
            <Input placeholder="example@domain.com" autoComplete="email" inputMode="email" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={forgotPasswordMutation.isPending} block className="sf-auth-submit">
            Gửi mã OTP
          </Button>
        </Form>
      )}

      {step === 'reset' && (
        <Form
          key={`${email}:${linkOtpCode}`}
          onFinish={handleResetPassword}
          layout="vertical"
          scrollToFirstError={{ focus: true }}
          initialValues={{ otpCode: linkOtpCode }}
        >
          <Typography.Paragraph className="sf-auth-subtitle" style={{ overflowWrap: 'anywhere' }}>
            Mã OTP đã được gửi đến <b style={{ color: 'var(--text-primary)' }}>{email}</b>. Vui lòng nhập mã OTP và mật khẩu mới.
          </Typography.Paragraph>
          <Form.Item
            name="otpCode"
            label="Mã OTP"
            rules={[{ required: true, message: 'Vui lòng nhập mã OTP.' }]}
          >
            <Input placeholder="Nhập mã OTP gồm 6 chữ số" autoComplete="one-time-code" inputMode="numeric" />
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
          <Button type="primary" htmlType="submit" loading={resetPasswordMutation.isPending} block className="sf-auth-submit">
            Đặt lại mật khẩu
          </Button>
        </Form>
      )}

      {step === 'success' && (
        <div>
          <Alert
            className="sf-auth-alert"
            type="success"
            showIcon
            message="Đặt lại mật khẩu thành công"
            description="Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ."
          />
          <Button type="primary" block className="sf-auth-submit" onClick={() => navigate('/login')}>
            Đăng nhập ngay
          </Button>
        </div>
      )}

      <div className="sf-auth-footer sf-auth-footer--center">
        <Link to="/login">Quay lại đăng nhập</Link>
      </div>
    </AuthShell>
  );
}
