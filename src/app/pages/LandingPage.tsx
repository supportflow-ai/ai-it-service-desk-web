import { ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { SupportFlowBrand } from '@/shared/brand';
import { ThemeSwitch } from '../layouts/ThemeSwitch';
import { routeConfig } from '../router/routeConfig';
import { HeroSection } from './landing/HeroSection';
import { WorkflowSection } from './landing/WorkflowSection';
import { FeaturesSection } from './landing/FeaturesSection';
import { RolesSection } from './landing/RolesSection';
import { RoadmapSection } from './landing/RoadmapSection';
import { FaqSection } from './landing/FaqSection';

export function LandingPage() {
  const { status } = useAuth();
  const isAuthenticated = status === 'authenticated';
  const ticketsPath = routeConfig.tickets.path;
  const createPath = routeConfig.create.path;

  return (
    <div className="lp">
      <a className="lp-skip" href="#noi-dung">Bỏ qua tới nội dung</a>

      <header className="lp-header">
        <div className="lp-container lp-header-inner">
          <Link to="/" className="lp-brand" aria-label="SupportFlow — Trang chủ">
            <SupportFlowBrand />
            <span className="lp-brand-tag">IT Desk</span>
          </Link>

          <nav className="lp-nav" aria-label="Các phần của trang">
            <a href="#quy-trinh">Quy trình</a>
            <a href="#tinh-nang">Tính năng</a>
            <a href="#vai-tro">Vai trò</a>
            <a href="#lo-trinh">Lộ trình</a>
            <a href="#faq">Hỏi đáp</a>
          </nav>

          <div className="lp-actions">
            <ThemeSwitch />
            {isAuthenticated ? (
              <Link to={ticketsPath} className="lp-btn lp-btn-primary">
                Vào ứng dụng <ArrowRightOutlined className="lp-btn-icon" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-outline">Đăng nhập</Link>
                <Link to="/register" className="lp-btn lp-btn-primary lp-hide-narrow">Đăng ký</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="noi-dung">
        <HeroSection />
        <WorkflowSection />
        <FeaturesSection />
        <RolesSection />
        <RoadmapSection />
        <FaqSection />

        <section className="lp-final" aria-labelledby="bat-dau-title">
          <div className="lp-container lp-final-inner">
            <span className="lp-final-kicker">Bắt đầu ngay</span>
            <h2 id="bat-dau-title">Gửi yêu cầu đầu tiên của bạn.</h2>
            <p className="lp-final-lead">
              Mở một yêu cầu hỗ trợ IT, theo dõi tiến trình minh bạch và xác nhận khi sự cố đã được xử lý xong.
            </p>
            <div className="lp-cta lp-cta-center">
              <Link to={createPath} className="lp-btn lp-btn-accent">
                Tạo yêu cầu ngay <span className="lp-btn-arrow" aria-hidden="true">→</span>
              </Link>
              <Link to="/register" className="lp-btn lp-btn-final-outline">Tạo tài khoản</Link>
              <Link to="/login" className="lp-btn lp-btn-final-ghost">Đăng nhập</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-left">
            <Link to="/" className="lp-footer-brand" aria-label="SupportFlow — Về đầu trang">
              <SupportFlowBrand />
            </Link>
            <span className="lp-footer-sub">Hệ thống IT Service Desk nội bộ</span>
          </div>
          <div className="lp-footer-links">
            <a href="#quy-trinh">Quy trình</a>
            <a href="#tinh-nang">Tính năng</a>
            <a href="#vai-tro">Vai trò</a>
            <a href="#lo-trinh">Lộ trình</a>
            <a href="#faq">Hỏi đáp</a>
            <Link to={ticketsPath}>Phiếu hỗ trợ</Link>
            <Link to="/login">Đăng nhập</Link>
            <Link to="/register">Đăng ký</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
