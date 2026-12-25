interface RoadmapItem {
  title: string;
  text: string;
  badge: string;
  tone: 'soon' | 'roadmap';
  note: string;
}

const roadmapItems: readonly RoadmapItem[] = [
  {
    title: 'Gợi ý phân loại bằng AI',
    text: 'Kỹ thuật viên sẽ nhận gợi ý danh mục, mức ảnh hưởng và mức khẩn cấp để xem xét. Mọi quyết định vẫn do con người duyệt.',
    badge: 'Sắp có',
    tone: 'soon',
    note: 'Tích hợp luồng kiểm duyệt AI',
  },
  {
    title: 'Kho tri thức',
    text: 'Bài viết hướng dẫn để tự tìm câu trả lời trước khi gửi yêu cầu.',
    badge: 'Sắp có',
    tone: 'soon',
    note: 'Tự phục vụ thông minh',
  },
  {
    title: 'Đính kèm tệp trực tiếp qua Cloudflare R2',
    text: 'Tải tệp trực tiếp lên kho lưu trữ đối tượng qua đường dẫn ký sẵn, tối ưu băng thông và kiểm soát truy cập.',
    badge: 'Lộ trình',
    tone: 'roadmap',
    note: 'Lưu trữ đám mây',
  },
  {
    title: 'Đăng nhập một lần SSO doanh nghiệp',
    text: 'Tích hợp xác thực tập trung SAML 2.0 / OpenID Connect cho tổ chức và trường học có nhiều thành viên.',
    badge: 'Lộ trình',
    tone: 'roadmap',
    note: 'Xác thực tập trung',
  },
];

export function RoadmapSection() {
  return (
    <section id="lo-trinh" className="lp-section" aria-labelledby="lo-trinh-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <p className="lp-kicker">Định hướng phát triển</p>
          <h2 id="lo-trinh-title">Sắp ra mắt &amp; lộ trình.</h2>
          <p className="lp-section-lead">Những hạng mục đang được hoàn thiện kết nối và mở rộng theo từng giai đoạn.</p>
        </div>

        <ol className="lp-roadmap-ledger">
          {roadmapItems.map((item) => (
            <li className={`lp-roadmap-entry lp-roadmap-entry-${item.tone}`} key={item.title}>
              <span className="lp-roadmap-marker" aria-hidden="true" />
              <div className="lp-roadmap-content">
                <div className="lp-roadmap-meta">
                  <span className={item.tone === 'soon' ? 'lp-badge-soon' : 'lp-badge-roadmap'}>
                    {item.badge}
                  </span>
                  <span className="lp-soon-note">{item.note}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
