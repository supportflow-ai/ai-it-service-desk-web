const faqs = [
  {
    q: 'Tôi có cần biết lỗi thuộc nhóm nào trước khi gửi?',
    a: 'Không cần. Bạn chỉ cần mô tả điều đang xảy ra, thiết bị và thời điểm gặp lỗi. Đội IT sẽ kiểm tra gợi ý phân loại và chuyển yêu cầu đến nhóm phù hợp.',
  },
  {
    q: 'AI có tự quyết định chuyển ticket không?',
    a: 'Không. AI chỉ đóng vai trò gợi ý danh mục và mức độ ưu tiên. Nhân viên IT luôn kiểm duyệt và là người quyết định nhóm tiếp nhận cuối cùng.',
  },
  {
    q: 'Tài khoản mới đăng ký có quyền gì?',
    a: 'Mọi tài khoản mới đăng ký mặc định là Người yêu cầu, có thể tạo và theo dõi tiến độ các yêu cầu của chính mình. Quyền Kỹ thuật viên hoặc Quản trị viên do người quản trị hệ thống phân công.',
  },
  {
    q: 'Hệ thống có yêu cầu cài đặt phần mềm không?',
    a: 'Không cần cài đặt. SupportFlow chạy trực tiếp trên trình duyệt web, hỗ trợ mượt mà từ màn hình điện thoại đến máy tính để bàn.',
  },
] as const;

export function FaqSection() {
  return (
    <section id="faq" className="lp-section lp-section-tinted" aria-labelledby="faq-title">
      <div className="lp-container lp-faq-layout">
        <div className="lp-faq-intro">
          <p className="lp-kicker">Giải đáp</p>
          <h2 id="faq-title">Bạn muốn biết thêm?</h2>
          <p className="lp-section-lead">Những câu hỏi phổ biến khi bắt đầu sử dụng SupportFlow.</p>
        </div>

        <div className="lp-faq-list">
          {faqs.map((faq, index) => (
            <details className="lp-faq-item" key={faq.q} open={index === 0}>
              <summary className="lp-faq-summary">{faq.q}</summary>
              <div className="lp-faq-body">
                <p>{faq.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
