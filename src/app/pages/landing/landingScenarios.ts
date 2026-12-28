export type RoleKey = 'requester' | 'agent' | 'admin';

export interface RoleMeta {
  key: RoleKey;
  label: string;
  tag: string;
  summary: string;
  items: readonly string[];
}

export interface ScenarioItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  requesterNote: string;
  resolutionNote: string;
  defaultTeamIndex: number;
}

export const DEMO_TEAMS = ['Hạ tầng mạng', 'Tài khoản & quyền', 'Thiết bị văn phòng'] as const;

export const DEMO_STAGES = ['Bản nháp', 'Chờ phân loại', 'Đang kiểm tra', 'Chờ xác nhận', 'Đã đóng'] as const;

export const DEMO_ROLES = [
  {
    key: 'requester',
    label: 'Người gửi',
    tag: 'Requester',
    summary: 'Tạo yêu cầu và theo dõi phản hồi ở một nơi.',
    items: [
      'Gửi và theo dõi tiến độ yêu cầu của mình',
      'Bình luận và đính kèm tệp minh chứng',
      'Xác nhận đóng hoặc mở lại khi chưa hết lỗi',
    ],
  },
  {
    key: 'agent',
    label: 'Kỹ thuật viên',
    tag: 'Agent',
    summary: 'Điều phối hàng đợi và duyệt gợi ý phân loại.',
    items: [
      'Xem hàng đợi, nhận xử lý hoặc chuyển nhóm',
      'Duyệt gợi ý AI trước khi cập nhật phiếu',
      'Ghi chú nội bộ và cập nhật cách khắc phục',
    ],
  },
  {
    key: 'admin',
    label: 'Quản trị viên',
    tag: 'Admin',
    summary: 'Quản lý quyền hạn, đội ngũ và cấu trúc tổ chức.',
    items: [
      'Có đầy đủ quyền xử lý của kỹ thuật viên',
      'Quản lý tài khoản, vai trò, đội và phòng ban',
      'Thao tác thay chủ yêu cầu khi cần thiết',
    ],
  },
] as const satisfies readonly RoleMeta[];

export const DEMO_SCENARIOS = [
  {
    id: 'vpn',
    title: 'Mất kết nối VPN',
    category: 'Mạng & kết nối',
    summary: 'Không thể truy cập máy chủ nội bộ khi làm việc từ xa trên máy tính cá nhân.',
    requesterNote: 'Yêu cầu sẽ chuyển tới hàng đợi của đội IT để kiểm tra cấu hình kết nối.',
    resolutionNote: 'IT đã cấp lại hồ sơ cấu hình VPN. Bạn thử kết nối lại và xác nhận giúp nhé.',
    defaultTeamIndex: 0,
  },
  {
    id: 'mfa',
    title: 'Đặt lại xác thực 2 bước',
    category: 'Quyền truy cập',
    summary: 'Vừa đổi điện thoại làm việc và cần xác minh lại ứng dụng bảo mật khi đăng nhập.',
    requesterNote: 'Đội IT sẽ đối chiếu thông tin người gửi trước khi cấp mã khôi phục.',
    resolutionNote: 'Đã đặt lại xác thực hai bước. Bạn có thể đăng ký thiết bị mới ở lần đăng nhập tới.',
    defaultTeamIndex: 1,
  },
  {
    id: 'printer',
    title: 'Máy in kẹt giấy khay 2',
    category: 'Phần cứng văn phòng',
    summary: 'Máy in khu vực hành chính báo lỗi nạp giấy lặp lại khi in tài liệu nhiều trang.',
    requesterNote: 'Kỹ thuật viên tại chỗ sẽ xem vị trí thiết bị và sắp xếp kiểm tra.',
    resolutionNote: 'Đã vệ sinh trục kéo giấy và in thử ổn định. Bạn vui lòng kiểm tra lại.',
    defaultTeamIndex: 2,
  },
] as const satisfies readonly ScenarioItem[];
