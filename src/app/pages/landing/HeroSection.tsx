import { ArrowDownOutlined, RobotOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { SupportFlowMascot } from '@/shared/brand';
import { routeConfig } from '../../router/routeConfig';

const previewStages = [
  { key: 'processing', label: 'Đang xử lý', tone: 'info', lineWide: '78%', lineNarrow: '42%' },
  { key: 'submitted', label: 'Đã gửi', tone: 'neutral', lineWide: '66%', lineNarrow: '36%' },
  { key: 'resolved', label: 'Đã giải quyết', tone: 'ok', lineWide: '72%', lineNarrow: '48%' },
] as const;

/** Static decorative layout illustration pairing the Futami mascot with an abstract queue preview (no sample ticket data). */
function HeroPreview() {
  return (
    <div className="lp-hero-stage" aria-hidden="true">
      <div className="lp-mascot-plate">
        <SupportFlowMascot decorative className="lp-mascot" />
      </div>

      <div className="lp-preview">
        <div className="lp-preview-bar">
          <span className="lp-preview-title">Hàng đợi xử lý</span>
          <span className="lp-preview-tag">Minh họa bố cục</span>
        </div>

        <div className="lp-preview-body">
          <div className="lp-preview-list">
            {previewStages.map((stage) => (
              <div className="lp-preview-row" key={stage.key}>
                <div className="lp-preview-row-main">
                  <span className="lp-skeleton-bar lp-skeleton-bar-title" style={{ width: stage.lineWide }} />
                  <span className="lp-skeleton-bar lp-skeleton-bar-meta" style={{ width: stage.lineNarrow }} />
                </div>
                <span className={`lp-chip lp-chip-${stage.tone}`}>{stage.label}</span>
              </div>
            ))}
          </div>

          <div className="lp-preview-ai">
            <div className="lp-preview-ai-head">
              <span className="lp-preview-ai-label">
                <RobotOutlined />
                <span>Vùng gợi ý phân loại AI</span>
              </span>
              <span className="lp-preview-ai-state">Chờ IT duyệt</span>
            </div>
            <div className="lp-preview-ai-grid">
              <span><strong>Danh mục:</strong> Theo nội dung yêu cầu</span>
              <span><strong>Quyết định:</strong> Kỹ thuật viên xác nhận</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="lp-hero" aria-labelledby="hero-title">
      <div className="lp-container lp-hero-inner">
        <div className="lp-hero-copy">
          <p className="lp-kicker">SupportFlow · IT Service Desk</p>
          <h1 id="hero-title">
            Gửi yêu cầu IT một lần,{' '}
            <em className="lp-h1-accent">
              theo dõi đến khi xong
              <svg className="lp-underline" viewBox="0 0 320 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d="M4 11Q112 -1 316 6" fill="none" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </em>
          </h1>
          <p className="lp-lead">
            Mô tả sự cố một lần và theo dõi trọn vẹn quá trình xử lý. AI gợi ý phân loại, kỹ thuật viên kiểm duyệt và chọn nhóm tiếp nhận.
          </p>
          <div className="lp-cta">
            <Link to={routeConfig.create.path} className="lp-btn lp-btn-accent">
              Tạo yêu cầu hỗ trợ <span className="lp-btn-arrow" aria-hidden="true">→</span>
            </Link>
            <Link to={routeConfig.tickets.path} className="lp-btn lp-btn-secondary">
              Tra cứu phiếu của tôi
            </Link>
          </div>
          <div className="lp-hero-links">
            <Link to="/login" className="lp-text-link">Đăng nhập</Link>
            <span className="lp-dot-sep" aria-hidden="true">·</span>
            <Link to="/register" className="lp-text-link lp-hide-narrow">Tạo tài khoản</Link>
            <span className="lp-dot-sep lp-hide-narrow" aria-hidden="true">·</span>
            <a href="#quy-trinh" className="lp-text-link lp-hide-narrow">
              Xem quy trình <ArrowDownOutlined className="lp-inline-icon" aria-hidden="true" />
            </a>
          </div>
          <p className="lp-note">Mọi tài khoản mới đăng ký đều có quyền Người yêu cầu.</p>
        </div>

        <div className="lp-hero-visual">
          <HeroPreview />
          <p className="lp-caption">Minh họa bố cục giao diện — không chứa dữ liệu ticket thật</p>
        </div>
      </div>
    </section>
  );
}
