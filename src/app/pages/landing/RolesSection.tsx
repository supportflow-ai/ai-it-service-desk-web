import { CheckCircleOutlined, SafetyCertificateOutlined } from '@ant-design/icons';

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

export function RolesSection() {
  return (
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
  );
}
