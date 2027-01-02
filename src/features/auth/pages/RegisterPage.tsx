import { Alert, Typography } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { AuthShell } from '../components/AuthShell';
import { useRegister } from '../hooks/useAuthMutations';
import { describeRegisterError } from '../lib/registerErrorMessage';

export function RegisterPage() {
  const register = useRegister();
  const navigate = useNavigate();

  return (
    <AuthShell mode="register">
      <span className="sf-auth-eyebrow">SupportFlow</span>
      <Typography.Title level={2} className="sf-auth-title">
        Đăng ký tài khoản
      </Typography.Title>
      <Typography.Paragraph className="sf-auth-subtitle">
        Tạo tài khoản mới để bắt đầu gửi yêu cầu hỗ trợ IT.
      </Typography.Paragraph>
      {register.error && <Alert className="sf-auth-alert" type="error" showIcon message={describeRegisterError(register.error)} />}
      <AuthForm register pending={register.isPending} onSubmit={async (values) => {
        if (!values.fullName) return;
        try {
          const result = await register.mutateAsync({ email: values.email, password: values.password, fullName: values.fullName });
          if (result.status === 'email-verification-required') {
            navigate('/verify-email', { replace: true, state: { email: values.email.trim() } });
          } else {
            navigate('/login', { replace: true });
          }
        } catch { /* The mutation error is rendered above. */ }
      }} />
      <div className="sf-auth-footer sf-auth-footer--center">
        <Link to="/login">Đăng nhập ngay</Link>
      </div>
    </AuthShell>
  );
}
