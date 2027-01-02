import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Form, Input, Typography } from 'antd';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { useForgotPassword, useResetPassword } from '../hooks/useAuthMutations';
import { normalizeError } from '@/shared/api/httpError';
import { PASSWORD_POLICY_MESSAGE } from '../lib/registerErrorMessage';

const resetSteps: { key: 'request' | 'reset' | 'success'; label: string }[] = [
  { key: 'request', label: '1. Email' },
  { key: 'reset', label: '2. Mã OTP' },
  { key: 'success', label: '3. Hoàn tất' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PATTERN = /^\d{6}$/;

interface ResetLink {
  email: string;
  otpCode: string;
}

/**
 * Reads the reset link's query without treating a literal `+` in the email as a space.
 * `URLSearchParams` decodes `+` to a space, so escape it before parsing.
 */
function parseResetLink(rawQuery: string): ResetLink {
  if (!rawQuery) return { email: '', otpCode: '' };
  const params = new URLSearchParams(rawQuery.replace(/\+/g, '%2B'));
  const email = params.get('email')?.trim() ?? '';
  const otpCode = params.get('otpCode')?.trim() ?? '';
  return {
    email: EMAIL_PATTERN.test(email) ? email : '',
    otpCode: OTP_PATTERN.test(otpCode) ? otpCode : '',
  };
}

export function ForgotPasswordPage() {
  // Opened from the reset link in the OTP email: email and otpCode arrive as search parameters.
  const location = useLocation();
  const navigate = useNavigate();
  const rawQuery = location.search.replace(/^\?/, '');
  const initialLink = useMemo(() => parseResetLink(rawQuery), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState<'request' | 'reset' | 'success'>(initialLink.email ? 'reset' : 'request');
  const [email, setEmail] = useState(initialLink.email);
  const [linkOtpCode, setLinkOtpCode] = useState(initialLink.otpCode);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lastQueryRef = useRef(rawQuery);

  useEffect(() => {
    if (!rawQuery) {
      lastQueryRef.current = '';
      return;
    }
    if (lastQueryRef.current !== rawQuery) {
      lastQueryRef.current = rawQuery;
      const link = parseResetLink(rawQuery);
      setErrorMessage(null);
      if (link.email) {
        setEmail(link.email);
        setLinkOtpCode(link.otpCode);
        setStep('reset');
      } else {
        setEmail('');
        setLinkOtpCode('');
        setStep('request');
      }
    }
    // The credentials were read into memory: drop them from the address bar and history.
    navigate({ pathname: location.pathname, hash: location.hash }, { replace: true });
  }, [rawQuery, location.pathname, location.hash, navigate]);

  const forgotPasswordMutation = useForgotPassword();
  const resetPasswordMutation = useResetPassword();
  const activeStepIndex = resetSteps.findIndex((item) => item.key === step);

  const handleRequestOtp = async (values: { email: string }) => {
    if (forgotPasswordMutation.isPending) return;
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
    if (resetPasswordMutation.isPending) return;
    if (!EMAIL_PATTERN.test(email)) {
      setErrorMessage('Email không đúng định dạng.');
      return;
    }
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
        <Form onFinish={handleRequestOtp} layout="vertical" scrollToFirstError={{ focus: true }} initialValues={{ email }}>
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
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập mã OTP.' },
              { pattern: OTP_PATTERN, message: 'Mã OTP gồm đúng 6 chữ số.' },
            ]}
          >
            <Input placeholder="Nhập mã OTP gồm 6 chữ số" autoComplete="one-time-code" inputMode="numeric" maxLength={6} />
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
          <Button
            type="link"
            block
            style={{ marginTop: 8 }}
            onClick={() => { setErrorMessage(null); setLinkOtpCode(''); setStep('request'); }}
          >
            Dùng email khác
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
