import { FormOutlined, LockOutlined, PaperClipOutlined, RightOutlined, RobotOutlined, ThunderboltOutlined, UnorderedListOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';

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

export function FeaturesSection() {
  return (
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
  );
}
