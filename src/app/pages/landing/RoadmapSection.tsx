import { RobotOutlined } from '@ant-design/icons';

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

export function RoadmapSection() {
  return (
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
  );
}
