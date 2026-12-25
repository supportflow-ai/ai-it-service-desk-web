# Nhận diện SupportFlow

Import từ `@/shared/brand`. Logo mặc định gồm dấu ba nét chéo và chữ SupportFlow bằng Be Vietnam Pro. Dùng `compact` khi chỉ đủ chỗ cho biểu trưng. Cả hai phiên bản giữ tên SupportFlow cho trình đọc màn hình.

```tsx
import { SupportFlowBrand, SupportFlowMascot } from '@/shared/brand';

<SupportFlowBrand />
<SupportFlowBrand compact />
<SupportFlowMascot />
<SupportFlowMascot decorative />
```

Đặt logo vào liên kết nếu cả khối cần điều hướng. Thêm tên truy cập cho liên kết nếu cần nói rõ đích, ví dụ `aria-label="SupportFlow — Trang chủ"`.

Mascot mặc định có văn bản thay thế tiếng Việt. Truyền `decorative` khi ảnh chỉ trang trí hoặc nội dung bên cạnh đã mô tả ảnh. Thuộc tính `className` cho phép chỉnh kích thước từ bố cục sử dụng ảnh. Mascot dịch nhẹ khi xuất hiện, dùng `--motion-base` và `--ease-standard`. Chuyển động chạy một lần và tắt theo `prefers-reduced-motion`.

Logo dùng `--text-primary` và `--action-primary` từ giao diện hiện hành. Favicon dùng nền xanh cố định và dấu trắng để dễ nhận ở 16 px. Giữ hình học ba nét của favicon đồng nhất với biểu trưng trong component.
