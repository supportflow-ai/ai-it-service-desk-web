import {
  CheckCircleOutlined,
  DownOutlined,
  FormOutlined,
  LockOutlined,
  PaperClipOutlined,
  QuestionCircleOutlined,
  RightOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { ThemeSwitch } from '../layouts/ThemeSwitch';

interface BentoFeature {
  icon: ReactNode;
  title: string;
  text: string;
  tag: string;
  featured?: boolean;
}

const bentoFeatures: readonly BentoFeature[] = [
  {
    icon: <FormOutlined />,
    title: 'Quản lý Ticket đa vai trò & Theo dõi tiến trình',
    text: 'Tự phục vụ gửi yêu cầu, theo dõi tiến trình trực quan từ lúc tiếp nhận đến khi xử lý dứt điểm. Phân định rõ ràng giữa Người yêu cầu, Kỹ thuật viên và Quản trị viên.',
    tag: 'Cốt lõi',
    featured: true,
  },
  {
    icon: <RobotOutlined />,
    title: 'Trợ lý AI phân loại thông minh',
    text: 'Đề xuất danh mục và mức độ ưu tiên theo ngữ cảnh. Tuyệt đối tuân thủ cơ chế con người kiểm duyệt (Human-in-the-loop) trước khi cập nhật.',
    tag: 'Human-in-the-loop',
  },
  {
    icon: <UnorderedListOutlined />,
    title: 'Không gian điều hành cho Kỹ thuật viên',
    text: 'Hàng đợi tập trung phân luồng theo danh mục và mức khẩn cấp. Tiếp nhận xử lý, chuyển tiếp và cập nhật tiến độ công việc minh bạch.',
    tag: 'Không gian làm việc',
  },
  {
    icon: <LockOutlined />,
    title: 'Trao đổi và ghi chú nội bộ',
    text: 'Bình luận công khai với người yêu cầu, tích hợp ghi chú nội bộ bảo mật chỉ kỹ thuật viên và quản trị viên nhìn thấy.',
    tag: 'Bảo mật thông tin',
  },
  {
    icon: <PaperClipOutlined />,
    title: 'Tệp đính kèm đa định dạng',
    text: 'Đính kèm ảnh chụp màn hình, tài liệu kỹ thuật hoặc nhật ký sự cố định dạng PDF, PNG, JPG, DOCX, TXT hoặc ZIP tối đa 10 MB.',
    tag: 'Minh chứng sự cố',
  },
];

interface RoadmapItem {
  title: string;
  text: string;
  badge: string;
  badgeClass: 'lp-soon' | 'lp-pill-roadmap';
  note: string;
}

const roadmapItems: readonly RoadmapItem[] = [
  {
    title: 'Gợi ý phân loại bằng AI',
    text: 'Kỹ thuật viên sẽ nhận gợi ý danh mục, mức ảnh hưởng và mức khẩn cấp để xem xét. Mọi quyết định vẫn do con người duyệt.',
    badge: 'Sắp có',
    badgeClass: 'lp-soon',
    note: 'Khung chờ backend AI-02',
  },
  {
    title: 'Kho tri thức',
    text: 'Bài viết hướng dẫn để tự tìm câu trả lời trước khi gửi yêu cầu.',
    badge: 'Sắp có',
    badgeClass: 'lp-soon',
    note: 'Tự phục vụ thông minh',
  },
  {
    title: 'Đính kèm tệp trực tiếp qua Cloudflare R2',
    text: 'Tải tệp trực tiếp lên Cloudflare R2 object storage qua presigned URL, tối ưu băng thông tải lên và bảo mật dữ liệu.',
    badge: 'Lộ trình',
    badgeClass: 'lp-pill-roadmap',
    note: 'Lưu trữ đám mây',
  },
  {
    title: 'Đăng nhập một lần SSO doanh nghiệp',
    text: 'Tích hợp xác thực tập trung SAML 2.0 / OpenID Connect cho tổ chức và trường học có nhiều thành viên.',
    badge: 'Lộ trình',
    badgeClass: 'lp-pill-roadmap',
    note: 'Xác thực tập trung',
  },
];

const steps = [
  {
    title: 'Gửi yêu cầu',
    text: 'Người yêu cầu mô tả sự cố, chọn danh mục và đính kèm tệp nếu cần.',
    hint: 'Biểu mẫu trực quan, tự động định danh người gửi',
  },
  {
    title: 'Tiếp nhận và xử lý',
    text: 'Kỹ thuật viên nhận hoặc được phân công, trao đổi và cập nhật trạng thái.',
    hint: 'Phân luồng theo mức ưu tiên, có ghi chú nội bộ bảo mật',
  },
  {
    title: 'Giải quyết và xác nhận',
    text: 'Khi đã giải quyết, người yêu cầu đóng yêu cầu, hoặc mở lại nếu vấn đề chưa ổn.',
    hint: 'Minh bạch kết quả, lưu trữ toàn bộ lịch sử trao đổi',
  },
];

const roles = [
  {
    title: 'Người yêu cầu',
    roleTag: 'Requester',
    items: [
      'Gửi và theo dõi yêu cầu của mình',
      'Bình luận và đính kèm tệp',
      'Đóng hoặc mở lại khi đã giải quyết',
    ],
  },
  {
    title: 'Kỹ thuật viên',
    roleTag: 'Agent',
    items: [
      'Xem hàng đợi, nhận xử lý hoặc phân công',
      'Trao đổi với người yêu cầu',
      'Ghi chú nội bộ và đánh dấu đã giải quyết',
    ],
  },
  {
    title: 'Quản trị viên',
    roleTag: 'Admin',
    items: [
      'Có đầy đủ quyền của kỹ thuật viên',
      'Thao tác thay chủ yêu cầu: sửa, đóng, mở lại, hủy',
    ],
  },
];

const faqs = [
  {
    q: 'SupportFlow AI giải quyết vấn đề gì cho tổ chức?',
    a: 'SupportFlow AI tập trung hóa toàn bộ yêu cầu hỗ trợ kỹ thuật nội bộ, phân loại khoa học và minh bạch tiến độ từ lúc tiếp nhận đến khi xử lý dứt điểm, loại bỏ trao đổi rời rạc qua chat hay email cá nhân.',
  },
  {
    q: 'Trợ lý AI hỗ trợ như thế nào trong quy trình?',
    a: 'AI đóng vai trò trợ lý đề xuất phân loại danh mục và mức độ ưu tiên. Với nguyên tắc Human-in-the-loop, chuyên viên kỹ thuật luôn là người kiểm duyệt và quyết định cuối cùng trước khi áp dụng thay đổi.',
  },
  {
    q: 'Tài khoản khi mới đăng ký có quyền gì?',
    a: 'Mọi tài khoản mới đăng ký mặc định là Người yêu cầu, có thể tạo và theo dõi tiến độ các yêu cầu của chính mình. Quyền Kỹ thuật viên hoặc Quản trị viên do người quản trị hệ thống phân công.',
  },
  {
    q: 'Hệ thống có yêu cầu cài đặt phần mềm không?',
    a: 'Không cần cài đặt. Toàn bộ nền tảng vận hành trên nền web hiện đại, tối ưu mượt mà cho mọi độ phân giải từ thiết bị di động đến máy tính làm việc.',
  },
];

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

        <section id="tinh-nang" className="lp-section" aria-labelledby="tinh-nang-title">
          <div className="lp-container">
            <div className="lp-section-header">
              <span className="lp-pill"><ThunderboltOutlined /> Nền tảng cốt lõi</span>
              <h2 id="tinh-nang-title">Mọi thứ cho một vòng đời yêu cầu</h2>
              <p className="lp-section-lead">Giải pháp toàn diện từ lúc gửi yêu cầu, phân loại thông minh đến khi xử lý dứt điểm.</p>
            </div>
            <ul className="lp-bento">
              {bentoFeatures.map((feature) => (
                <li
                  className={`lp-card ${feature.featured ? 'lp-bento-hero' : ''}`}
                  key={feature.title}
                >
                  <div className="lp-card-top">
                    <span className="lp-icon" aria-hidden="true">{feature.icon}</span>
                    <span className="lp-tag-label">{feature.tag}</span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                  {feature.featured && (
                    <div className="lp-bento-flow" aria-hidden="true">
                      <span className="lp-flow-step">1. Đã gửi</span>
                      <RightOutlined className="lp-flow-arrow" />
                      <span className="lp-flow-step">2. Đang xử lý</span>
                      <RightOutlined className="lp-flow-arrow" />
                      <span className="lp-flow-step lp-flow-resolved">3. Đã giải quyết</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="lo-trinh" className="lp-section lp-section-subtle" aria-labelledby="lo-trinh-title">
          <div className="lp-container">
            <div className="lp-section-header">
              <span className="lp-pill"><RobotOutlined /> Định hướng tương lai</span>
              <h2 id="lo-trinh-title">Lộ trình phát triển & Sắp ra mắt</h2>
              <p className="lp-section-lead">Những tính năng đang được hoàn thiện khung kết nối backend và tích hợp nâng cao.</p>
            </div>
            <ul className="lp-grid lp-grid-2">
              {roadmapItems.map((item) => (
                <li className="lp-card lp-card-soon" key={item.title}>
                  <div className="lp-card-top">
                    <span className={item.badgeClass}>{item.badge}</span>
                    <span className="lp-soon-note">{item.note}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="quy-trinh" className="lp-section lp-section-alt" aria-labelledby="quy-trinh-title">
          <div className="lp-container">
            <div className="lp-section-header">
              <span className="lp-pill"><CheckCircleOutlined /> Minh bạch & Tinh gọn</span>
              <h2 id="quy-trinh-title">Từ lúc gửi đến khi xong</h2>
              <p className="lp-section-lead">Ba bước chuẩn mực giúp yêu cầu được giải quyết có trình tự.</p>
            </div>
            <ol className="lp-grid lp-grid-3 lp-steps">
              {steps.map((step, index) => (
                <li className="lp-card lp-step-card" key={step.title}>
                  <div className="lp-step-top">
                    <span className="lp-step-no" aria-hidden="true">{index + 1}</span>
                    <span className="lp-step-pill">Bước {index + 1}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                  <div className="lp-step-hint">{step.hint}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="vai-tro" className="lp-section" aria-labelledby="vai-tro-title">
          <div className="lp-container">
            <div className="lp-section-header">
              <span className="lp-pill"><SafetyCertificateOutlined /> Phân quyền bảo mật</span>
              <h2 id="vai-tro-title">Mỗi vai trò làm đúng việc của mình</h2>
              <p className="lp-section-lead">Quyền hạn phân định chặt chẽ, đảm bảo tính bảo mật và chuyên môn hóa.</p>
            </div>
            <ul className="lp-grid lp-grid-3">
              {roles.map((role) => (
                <li className="lp-card lp-role-card" key={role.title}>
                  <div className="lp-role-header">
                    <h3>{role.title}</h3>
                    <span className="lp-role-badge">{role.roleTag}</span>
                  </div>
                  <ul className="lp-list">
                    {role.items.map((item) => (
                      <li key={item}>
                        <CheckCircleOutlined className="lp-list-icon" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="faq" className="lp-section lp-section-alt" aria-labelledby="faq-title">
          <div className="lp-container">
            <div className="lp-section-header">
              <span className="lp-pill"><QuestionCircleOutlined /> Giải đáp thắc mắc</span>
              <h2 id="faq-title">Hỏi đáp thường gặp</h2>
              <p className="lp-section-lead">Những câu hỏi phổ biến khi tìm hiểu và sử dụng SupportFlow AI.</p>
            </div>
            <div className="lp-faq-list">
              {faqs.map((faq, index) => (
                <details className="lp-faq-item" key={faq.q} open={index === 0}>
                  <summary className="lp-faq-summary">
                    <span>{faq.q}</span>
                    <DownOutlined className="lp-faq-arrow" />
                  </summary>
                  <div className="lp-faq-content">
                    <p>{faq.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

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
