import { useState } from 'react';
import { Alert, Button, Space, Typography } from 'antd';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { AuthShell } from '../components/AuthShell';
import { MfaChallengeStep } from '../components/MfaChallengeStep';
import { useAuth } from '../hooks/useAuth';
import { useResendVerification } from '../hooks/useAuthMutations';
import {
  describeLoginError,
  EMAIL_NOT_VERIFIED_MESSAGE,
  RESEND_VERIFICATION_SENT_MESSAGE,
} from '../lib/loginErrorMessage';
import { normalizeError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const resendMutation = useResendVerification();
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  const state: unknown = location.state;
  const passwordChanged = isRecord(state) && state.passwordChanged === true;
  const fromPath = isRecord(state) && isRecord(state.from) && typeof state.from.pathname === 'string'
    && state.from.pathname.startsWith('/') && !state.from.pathname.startsWith('//') ? state.from.pathname : '/';
  const fromSearch = isRecord(state) && isRecord(state.from) && typeof state.from.search === 'string'
    && state.from.search.startsWith('?') ? state.from.search : '';
  const fromHash = isRecord(state) && isRecord(state.from) && typeof state.from.hash === 'string'
    && state.from.hash.startsWith('#') ? state.from.hash : '';
  const from = fromPath === '/' ? '/' : `${fromPath}${fromSearch}${fromHash}`;
  const loginError = unverifiedEmail
    ? EMAIL_NOT_VERIFIED_MESSAGE
    : auth.loginError ? describeLoginError(auth.loginError) : null;

  const handleResend = async () => {
    if (!unverifiedEmail) return;
    setResendMessage(null);
    setResendError(null);
    try {
      await resendMutation.mutateAsync({ email: unverifiedEmail });
      setResendMessage(RESEND_VERIFICATION_SENT_MESSAGE);
    } catch (error) {
      setResendError(normalizeError(error).message);
    }
  };

  return (
    <AuthShell mode="login">
      <span className="sf-auth-eyebrow">SupportFlow</span>
      <Typography.Title level={2} className="sf-auth-title">
        Đăng nhập
      </Typography.Title>
      <Typography.Paragraph className="sf-auth-subtitle">
        {auth.mfaChallenge
          ? 'Hoàn tất xác thực hai lớp để vào hệ thống.'
          : 'Đăng nhập để gửi và theo dõi yêu cầu hỗ trợ IT.'}
      </Typography.Paragraph>
      {passwordChanged && !loginError && !auth.mfaChallenge && (
        <Alert
          className="sf-auth-alert"
          type="success"
          showIcon
          message="Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới."
        />
      )}
      {auth.storageFailed && (
        <Alert className="sf-auth-alert" type="warning" showIcon message="Không thể xóa phiên đã lưu. Hãy xóa dữ liệu trang trước khi dùng lại trình duyệt." />
      )}
      {auth.coordinationFailed && !loginError && (
        <Alert className="sf-auth-alert" type="warning" showIcon message="Không thể đồng bộ phiên giữa các tab. Vui lòng đăng nhập lại." />
      )}
      {auth.sessionExpired && !loginError && !auth.mfaChallenge && (
        <Alert className="sf-auth-alert" type="warning" showIcon message="Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục." />
      )}
      {auth.mfaChallenge ? (
        <MfaChallengeStep
          expiresInSeconds={auth.mfaChallenge.expiresInSeconds}
          expiresAt={auth.mfaDeadline}
          pending={auth.mfaPending}
          error={auth.mfaError}
          onCancel={() => auth.clearMfaChallenge()}
          onSubmit={async (payload) => {
            try {
              await auth.loginWithMfa(payload);
              navigate(from, { replace: true });
            } catch { /* The mutation error is rendered inside MfaChallengeStep. */ }
          }}
        />
      ) : (
        <>
          {loginError && (
            <Alert
              className="sf-auth-alert"
              type={unverifiedEmail ? 'warning' : 'error'}
              showIcon
              message={loginError}
              description={unverifiedEmail ? (
                <Space wrap size={8} style={{ marginTop: 8 }}>
                  <Button
                    size="small"
                    type="primary"
                    loading={resendMutation.isPending}
                    onClick={() => { void handleResend(); }}
                  >
                    Gửi lại mã xác minh
                  </Button>
                  <Button
                    size="small"
                    onClick={() => navigate('/verify-email', { state: { email: unverifiedEmail } })}
                  >
                    Nhập mã xác minh
                  </Button>
                </Space>
              ) : undefined}
            />
          )}
          {resendMessage && <Alert className="sf-auth-alert" type="success" showIcon message={resendMessage} />}
          {resendError && <Alert className="sf-auth-alert" type="error" showIcon message={resendError} />}
          <AuthForm pending={auth.loginPending} onSubmit={async (values) => {
            setUnverifiedEmail(null);
            setResendMessage(null);
            setResendError(null);
            try {
              const result = await auth.startLogin(values);
              if (result.status === 'authenticated') {
                navigate(from, { replace: true });
              } else if (result.status === 'email-verification-required') {
                setUnverifiedEmail(values.email.trim());
              }
            } catch { /* The mutation error is rendered above. */ }
          }} />
          <div className="sf-auth-footer">
            <Link to="/register">Đăng ký ngay</Link>
            <Link to="/forgot-password">Quên mật khẩu?</Link>
          </div>
        </>
      )}
    </AuthShell>
  );
}
