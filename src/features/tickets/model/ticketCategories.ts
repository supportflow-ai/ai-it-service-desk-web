import type { TicketCategory } from './ticket.types';

export const ticketCategoryLabels: Record<TicketCategory, string> = {
  ACC: 'Tài khoản & Đăng nhập', NET: 'Mạng & Wi-Fi', VPN: 'VPN', MAIL: 'Email',
  SW: 'Cài đặt phần mềm', HW: 'Phần cứng', PRINT: 'Máy in', ACCESS: 'Quyền truy cập thư mục',
  EQUIP: 'Thiết bị phòng họp/văn phòng', SEC: 'Sự cố bảo mật', OTHER: 'Khác',
};
