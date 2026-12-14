import { CheckCircleOutlined } from '@ant-design/icons';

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

export function WorkflowSection() {
  return (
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
  );
}
