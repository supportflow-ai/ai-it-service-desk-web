import { Alert, Card, Typography } from 'antd';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { describeLoginError } from '../lib/loginErrorMessage';
import { isRecord } from '@/shared/lib/guards';

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state: unknown = location.state;
  const fromPath = isRecord(state) && isRecord(state.from) && typeof state.from.pathname === 'string'
    && state.from.pathname.startsWith('/') && !state.from.pathname.startsWith('//') ? state.from.pathname : '/';
  const fromSearch = isRecord(state) && isRecord(state.from) && typeof state.from.search === 'string'
    && state.from.search.startsWith('?') ? state.from.search : '';
  const fromHash = isRecord(state) && isRecord(state.from) && typeof state.from.hash === 'string'
    && state.from.hash.startsWith('#') ? state.from.hash : '';
  const from = fromPath === '/' ? '/' : `${fromPath}${fromSearch}${fromHash}`;
  const loginError = auth.loginError ? describeLoginError(auth.loginError) : null;
  return (
    <Card style={{ width: 400, maxWidth: 'calc(100% - 32px)', margin: '48px auto' }}>
      <Typography.Title level={2}>Đăng nhập</Typography.Title>
      {auth.storageFailed && (
        <Alert type="warning" showIcon message="Không thể xóa phiên đã lưu. Hãy xóa dữ liệu trang trước khi dùng lại trình duyệt." />
      )}
      {auth.coordinationFailed && !loginError && (
        <Alert type="warning" showIcon message="Không thể đồng bộ phiên giữa các tab. Vui lòng đăng nhập lại." />
      )}
      {auth.sessionExpired && !loginError && (
        <Alert type="warning" showIcon message="Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục." style={{ marginBottom: 16 }} />
      )}
      {loginError && <Alert type="error" showIcon message={loginError} style={{ marginBottom: 16 }} />}
      <AuthForm pending={auth.loginPending} onSubmit={async (values) => {
        try { await auth.login(values); navigate(from, { replace: true }); }
        catch { /* The mutation error is rendered above. */ }
      }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
        <Link to="/register">Đăng ký ngay</Link>
        <Link to="/forgot-password">Quên mật khẩu?</Link>
      </div>
    </Card>
  );
}
