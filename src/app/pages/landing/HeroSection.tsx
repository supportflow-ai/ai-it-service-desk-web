import { RightOutlined, RobotOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';

/** Static preview of the queue and AI suggestion widget. Hidden from assistive technology. */
function QueuePreview() {
  const rows = [
    { id: '#TK-1042', title: 'Lỗi cấu hình truy cập mạng nội bộ văn phòng', label: 'Đang xử lý', tone: 'info', time: '10 phút trước' },
    { id: '#TK-1041', title: 'Cấp quyền truy cập phần mềm kế toán', label: 'Đã gửi', tone: 'neutral', time: '30 phút trước' },
    { id: '#TK-1039', title: 'Thay thế chuột không dây cho phòng họp 2', label: 'Đã giải quyết', tone: 'ok', time: '2 giờ trước' },
  ] as const;

  return (
    <div className="lp-preview" aria-hidden="true">
      <div className="lp-preview-bar">
        <div className="lp-preview-dots">
          <span className="lp-dot-red" />
          <span className="lp-dot-yellow" />
          <span className="lp-dot-green" />
        </div>
        <span className="lp-preview-bar-title">SupportFlow · Hàng đợi & Trợ lý</span>
        <span className="lp-preview-live-tag">Minh họa trải nghiệm thực tế</span>
      </div>

      <div className="lp-preview-body">
        <div className="lp-preview-list">
          {rows.map((row) => (
            <div className="lp-preview-row" key={row.id}>
              <div className="lp-preview-lines">
                <div className="lp-preview-item-top">
                  <span className="lp-preview-id">{row.id}</span>
                  <span className="lp-preview-item-title">{row.title}</span>
                </div>
                <span className="lp-preview-time">{row.time}</span>
              </div>
              <span className={`lp-chip lp-chip-${row.tone}`}>{row.label}</span>
            </div>
          ))}
        </div>

        {/* AI Human-in-the-loop Suggestion Card */}
        <div className="lp-preview-ai-card">
          <div className="lp-preview-ai-header">
            <span className="lp-preview-ai-tag">
              <RobotOutlined className="lp-ai-icon" />
              <span>Gợi ý từ Trợ lý AI</span>
            </span>
            <span className="lp-preview-ai-badge">Chờ duyệt (Human-in-the-loop)</span>
          </div>
          <div className="lp-preview-ai-content">
            <div className="lp-preview-ai-prop">
              <span className="lp-prop-label">Phân loại:</span>
              <span className="lp-prop-val">Mạng & Kết nối nội bộ</span>
            </div>
            <div className="lp-preview-ai-prop">
              <span className="lp-prop-label">Mức ưu tiên:</span>
              <span className="lp-prop-val lp-prop-high">Cao (P2)</span>
            </div>
          </div>
          <div className="lp-preview-ai-actions">
            <span className="lp-ai-btn lp-ai-btn-approve">Duyệt áp dụng</span>
            <span className="lp-ai-btn lp-ai-btn-edit">Chỉnh sửa</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="lp-hero">
      <div className="lp-container lp-hero-inner">
        <div className="lp-hero-copy">
          <div className="lp-badge">
            <span className="lp-badge-dot" />
            <span>SupportFlow AI · v0.1.0 MVP</span>
          </div>
          <h1>Gửi yêu cầu IT một lần, theo dõi đến khi xong</h1>
          <p className="lp-tagline">
            Tinh gọn mọi quy trình hỗ trợ IT. Đột phá với trí tuệ nhân tạo có kiểm duyệt.
          </p>
          <p className="lp-lead">
            Cổng dịch vụ IT Service Desk thông minh: kết nối người yêu cầu với kỹ thuật viên, tích hợp trợ lý AI phân tích và đề xuất giải pháp theo cơ chế người kiểm duyệt (Human-in-the-loop).
          </p>
          <div className="lp-cta">
            <Link to="/tickets/new" className="lp-btn lp-btn-primary">Tạo yêu cầu hỗ trợ</Link>
            <Link to="/tickets" className="lp-btn lp-btn-secondary">Tra cứu phiếu của tôi</Link>
            <Link to="/login" className="lp-btn lp-btn-ghost">Đăng nhập</Link>
            <Link to="/register" className="lp-btn lp-btn-ghost lp-hide-narrow">Tạo tài khoản</Link>
            <a href="#quy-trinh" className="lp-btn lp-btn-ghost lp-hide-narrow">
              Khám phá quy trình <RightOutlined style={{ fontSize: 12, marginLeft: 4 }} />
            </a>
          </div>
          <p className="lp-note">Mọi tài khoản mới đăng ký đều có quyền Người yêu cầu.</p>
        </div>
        <div className="lp-hero-visual">
          <QueuePreview />
          <p className="lp-caption">Minh họa trải nghiệm thực tế</p>
        </div>
      </div>
    </section>
  );
}
