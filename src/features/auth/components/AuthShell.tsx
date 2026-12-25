import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SupportFlowBrand, SupportFlowMascot } from '@/shared/brand';

export type AuthShellMode = 'login' | 'register' | 'forgot';

const copyByMode: Record<AuthShellMode, { lead: string; highlight: string; caption: string }> = {
  login: {
    lead: 'Hỗ trợ IT,',
    highlight: 'ngay khi cần.',
    caption: 'Xem tiến độ, đọc phản hồi và theo dõi kết quả xử lý ngay trong từng yêu cầu.',
  },
  register: {
    lead: 'Bắt đầu từ',
    highlight: 'một yêu cầu.',
    caption: 'Tạo tài khoản để gửi sự cố đầu tiên và theo dõi đến khi đội IT hoàn tất.',
  },
  forgot: {
    lead: 'Cùng bạn',
    highlight: 'trở lại.',
    caption: 'Xác thực qua mã OTP gửi đến email đã đăng ký để đặt lại mật khẩu an toàn.',
  },
};

interface AuthShellProps {
  mode: AuthShellMode;
  children: ReactNode;
}

/** Shared soft editorial frame for public authentication routes (login, register, OTP reset). */
export function AuthShell({ mode, children }: AuthShellProps) {
  const story = copyByMode[mode];

  return (
    <main className="sf-auth">
      <aside className="sf-auth-aside">
        <Link to="/" className="sf-auth-brand" aria-label="SupportFlow – Trang chủ">
          <SupportFlowBrand />
        </Link>

        <div className="sf-auth-story">
          <p className="sf-auth-headline">
            {story.lead}
            <br />
            <span className="sf-auth-highlight">{story.highlight}</span>
          </p>
          <div className="sf-auth-mascot-wrap" aria-hidden="true">
            <SupportFlowMascot className="sf-auth-mascot" decorative />
          </div>
        </div>

        <p className="sf-auth-caption">{story.caption}</p>
      </aside>

      <section className="sf-auth-main">
        <div className="sf-auth-sheet">
          <nav className="sf-auth-tabs" aria-label="Tài khoản">
            <Link
              to="/login"
              aria-current={mode === 'login' ? 'page' : undefined}
              className={mode === 'login' ? 'sf-auth-tab sf-auth-tab--active' : 'sf-auth-tab'}
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              aria-current={mode === 'register' ? 'page' : undefined}
              className={mode === 'register' ? 'sf-auth-tab sf-auth-tab--active' : 'sf-auth-tab'}
            >
              Đăng ký
            </Link>
          </nav>

          <div className="sf-auth-card">{children}</div>
        </div>
      </section>
    </main>
  );
}
