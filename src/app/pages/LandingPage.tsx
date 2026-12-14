import { HeroSection } from './landing/HeroSection';
import { FeaturesSection } from './landing/FeaturesSection';
import { RoadmapSection } from './landing/RoadmapSection';
import { WorkflowSection } from './landing/WorkflowSection';
import { RolesSection } from './landing/RolesSection';
import { FaqSection } from './landing/FaqSection';
import { RightOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { ThemeSwitch } from '../layouts/ThemeSwitch';

export function LandingPage() {
  const { status } = useAuth();
  const isAuthenticated = status === 'authenticated';

  return (
    <div className="lp">
      <a className="lp-skip" href="#noi-dung">Bỏ qua tới nội dung</a>

      <header className="lp-header">
        <div className="lp-container lp-header-inner">
          <Link to="/" className="lp-brand" aria-label="SupportFlow — IT Service Desk">
            <span className="lp-brand-name">Support<span>Flow</span> <span className="lp-brand-ai">AI</span></span>
            <span className="lp-brand-sub">IT Service Desk</span>
          </Link>
          <nav className="lp-nav" aria-label="Các phần của trang">
            <a href="#tinh-nang">Tính năng</a>
            <a href="#lo-trinh">Lộ trình</a>
            <a href="#quy-trinh">Quy trình</a>
            <a href="#vai-tro">Vai trò</a>
            <a href="#faq">Hỏi đáp</a>
          </nav>
          <div className="lp-actions">
            <ThemeSwitch />
            {isAuthenticated ? (
              <Link to="/tickets" className="lp-btn lp-btn-primary">
                Vào ứng dụng <RightOutlined style={{ fontSize: 12, marginLeft: 6 }} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="lp-btn lp-btn-secondary">Đăng nhập</Link>
                <Link to="/register" className="lp-btn lp-btn-primary lp-hide-narrow">Đăng ký</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="noi-dung">
        <HeroSection />
        <FeaturesSection />
        <RoadmapSection />
        <WorkflowSection />
        <RolesSection />
        <FaqSection />
        <section className="lp-final" aria-labelledby="bat-dau-title">
          <div className="lp-container lp-final-inner">
            <span className="lp-pill"><ThunderboltOutlined /> Khởi đầu dễ dàng</span>
            <h2 id="bat-dau-title">Bắt đầu gửi yêu cầu đầu tiên</h2>
            <p className="lp-final-lead">
              Gia nhập hệ thống để trải nghiệm quy trình dịch vụ IT tinh gọn, minh bạch và có kiểm duyệt.
            </p>
            <div className="lp-cta lp-cta-center">
              <Link to="/tickets/new" className="lp-btn lp-btn-primary">Tạo yêu cầu ngay</Link>
              <Link to="/register" className="lp-btn lp-btn-secondary">Tạo tài khoản</Link>
              <Link to="/login" className="lp-btn lp-btn-ghost">Đăng nhập</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-left">
            <span className="lp-footer-brand">SupportFlow AI</span>
            <span className="lp-footer-sub">Hệ thống IT Service Desk nội bộ</span>
          </div>
          <div className="lp-footer-links">
            <a href="#tinh-nang">Tính năng</a>
            <a href="#lo-trinh">Lộ trình</a>
            <a href="#quy-trinh">Quy trình</a>
            <a href="#vai-tro">Vai trò</a>
            <a href="#faq">Hỏi đáp</a>
            <Link to="/tickets">Phiếu hỗ trợ</Link>
            <Link to="/login">Đăng nhập</Link>
            <Link to="/register">Đăng ký</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
