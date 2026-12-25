import {
  FormOutlined,
  LockOutlined,
  PaperClipOutlined,
  RightOutlined,
  RobotOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';

interface FeatureRowItem {
  icon: ReactNode;
  title: string;
  text: string;
  tag: string;
  tone: 'info' | 'primary' | 'warning' | 'success';
}

const featureRows: readonly FeatureRowItem[] = [
  {
    icon: <RobotOutlined />,
    title: 'Trợ lý AI gợi ý phân loại',
    text: 'Đề xuất danh mục và mức độ ưu tiên theo nội dung sự cố. Mọi cập nhật đều do nhân viên IT kiểm duyệt trước khi áp dụng.',
    tag: 'Human-in-the-loop',
    tone: 'info',
  },
  {
    icon: <UnorderedListOutlined />,
    title: 'Hàng đợi tập trung cho kỹ thuật viên',
    text: 'Lọc theo trạng thái, danh mục và mức độ khẩn cấp. Nhận xử lý, phân công và chuyển nhóm tiếp nhận rõ ràng.',
    tag: 'Điều phối',
    tone: 'primary',
  },
  {
    icon: <LockOutlined />,
    title: 'Trao đổi và ghi chú nội bộ',
    text: 'Tách biệt bình luận công khai với người yêu cầu và ghi chú nội bộ chỉ kỹ thuật viên, quản trị viên nhìn thấy.',
    tag: 'Bảo mật',
    tone: 'warning',
  },
  {
    icon: <PaperClipOutlined />,
    title: 'Tệp đính kèm rõ ràng',
    text: 'Gửi ảnh chụp màn hình, tài liệu hoặc nhật ký sự cố (PDF, PNG, JPG, DOCX, TXT, ZIP tối đa 10 MB) ngay trên yêu cầu.',
    tag: 'Minh chứng',
    tone: 'success',
  },
];

export function FeaturesSection() {
  return (
    <section id="tinh-nang" className="lp-section" aria-labelledby="tinh-nang-title">
      <div className="lp-container">
        <div className="lp-section-head">
          <p className="lp-kicker">Nền tảng cốt lõi</p>
          <h2 id="tinh-nang-title">Mọi thứ cho một vòng đời yêu cầu.</h2>
          <p className="lp-section-lead">Thiết kế tinh gọn, tập trung vào tác vụ thật của đội ngũ hỗ trợ IT nội bộ.</p>
        </div>

        <div className="lp-features-editorial">
          <article className="lp-feature-spotlight">
            <div className="lp-card-top">
              <span className="lp-icon-box lp-tone-primary" aria-hidden="true">
                <FormOutlined />
              </span>
              <span className="lp-meta-tag">Cốt lõi</span>
            </div>

            <h3>Quản lý yêu cầu đa vai trò &amp; Theo dõi tiến trình</h3>
            <p>
              Tự phục vụ gửi yêu cầu và theo dõi trạng thái từ lúc tiếp nhận đến khi giải quyết xong. Phân định rõ ràng
              giữa Người yêu cầu, Kỹ thuật viên và Quản trị viên.
            </p>

            <div className="lp-spotlight-lifecycle" aria-hidden="true">
              <div className="lp-flow-strip">
                <span className="lp-flow-pill">1. Đã gửi</span>
                <RightOutlined className="lp-flow-sep" />
                <span className="lp-flow-pill lp-flow-pill-info">2. Kiểm tra</span>
                <RightOutlined className="lp-flow-sep" />
                <span className="lp-flow-pill lp-flow-pill-ok">3. Hoàn tất</span>
              </div>
              <dl className="lp-spotlight-facts">
                <div>
                  <dt>Tập trung</dt>
                  <dd>Một luồng trao đổi xuyên suốt cho từng sự cố</dd>
                </div>
                <div>
                  <dt>Kiểm soát</dt>
                  <dd>Mỗi bước chuyển trạng thái đều lưu vết lịch sử</dd>
                </div>
              </dl>
            </div>
          </article>

          <ul className="lp-feature-rows">
            {featureRows.map((feature) => (
              <li className="lp-feature-row" key={feature.title}>
                <span className={`lp-icon-box lp-tone-${feature.tone}`} aria-hidden="true">
                  {feature.icon}
                </span>
                <div className="lp-feature-row-body">
                  <div className="lp-feature-row-head">
                    <h3>{feature.title}</h3>
                    <span className={`lp-meta-tag lp-meta-tag-${feature.tone}`}>{feature.tag}</span>
                  </div>
                  <p>{feature.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
