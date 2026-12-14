import { DownOutlined, QuestionCircleOutlined } from '@ant-design/icons';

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

export function FaqSection() {
  return (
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
  );
}
