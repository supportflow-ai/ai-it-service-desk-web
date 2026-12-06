# GIAI ĐOẠN 2: PHẢN BIỆN NGHIỆP VỤ & ĐỐI CHIẾU THỊ TRƯỜNG (CRITICAL BUSINESS AUDIT)

**Dự án**: `ai-it-service-desk-web`  
**Ngày kiểm toán**: 22/11/2026  
**Thư mục báo cáo**: `docs/audit/2026-11-22/`  

---

## 1. Thẩm định Tiền đề & Đối chiếu Thị trường (Premise & Benchmark Interrogation)

### 1.1. Thẩm định Tiền đề Dự án
- **Mô hình**: B2B Internal IT Service Desk phục vụ nội bộ doanh nghiệp (Requesters: nhân viên nội bộ, Agents: đội ngũ IT Support, Admins: quản trị viên CNTT).
- **Giai đoạn**: Early Production / Pilot chuẩn bị mở rộng quy mô (Target 12 tháng: 5.000–10.000 users, peak 50–100 req/s).
- **Ràng buộc**: Đội ngũ phát triển mỏng (2–3 devs), hạ tầng Docker Compose + NGINX, backend .NET 10 tách biệt.
- **Xác minh mâu thuẫn**:
  - *Mâu thuẫn 1*: Kiến trúc Frontend đang theo đuổi sự hoàn hảo của Domain-Driven Design và Modular Boundaries, nhưng quy trình nghiệp vụ cốt lõi của ITSM (Quản lý Đội ngũ SupportTeam theo ADR-016) lại chưa có màn hình giao diện tương ứng.
  - *Mâu thuẫn 2*: Đã tích hợp các panel AI tiên tiến (RAG trích dẫn bằng chứng, phân loại tự động) nhưng khâu quản trị người dùng cơ bản (`AdminUsersPage`) lại đang dùng cơ chế gộp client-side không có phân trang.

### 1.2. Danh mục Sản phẩm Đối chiếu (Benchmarks)
1. **Jira Service Management (Atlassian)**: Chuẩn mực công nghiệp về quản trị dịch vụ CNTT (ITSM), quản lý hàng đợi theo SLA và cổng tự phục vụ (Self-service Portal).
2. **Zendesk / Freshservice**: Tiêu chuẩn về phân luồng vé theo đội (Team Routing), phân biệt ghi chú nội bộ (Private notes) và phản hồi người dùng (Public replies).
3. **Zammad (Open Source Helpdesk)**: Tiêu chuẩn mã nguồn mở về cơ chế khóa cộng tác (Collision detection / Optimistic locking) và hàng đợi thông minh.

---

## 2. Ma trận Đối chiếu có chọn lọc (Selective Benchmark Matrix)

| Nhóm nghiệp vụ | Hiện trạng code Web | Jira Service Management | Zendesk | Zammad | Phán quyết |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Cổng tạo phiếu** | Form đơn giản kèm tệp đính kèm | Portal đa dịch vụ, động theo biểu mẫu | Tự động gợi ý bài viết khi gõ tiêu đề | Tạo nhanh, gắn tag | **Đủ cho MVP** (Đã có gợi ý tri thức khi tạo). |
| **Theo dõi SLA** | Lọc AtRisk/Breached, hiển thị đồng hồ đếm ngược | Đồng hồ SLA đa điều kiện, báo cáo vi phạm | Bảng mục tiêu SLA theo P1-P4 | Báo cáo SLA theo thời gian thực | **Đủ** trên từng phiếu; **Thiếu** Dashboard tổng hợp. |
| **Phân quyền Đội ngũ** | Gán trực tiếp cá nhân Agent toàn hệ thống | Phân bổ theo Hàng đợi dự án & Đội nhóm | Phân nhóm (Groups / Teams), chuyển nhóm | Phân nhóm hỗ trợ (Groups) | **Hổng bất biến (Thiếu ADR-016)**. |
| **Cộng tác & Trao đổi** | Tách riêng Bình luận công khai và Ghi chú nội bộ | Public reply vs Internal note | Public reply vs Internal note | Public message vs Internal note | **Đạt chuẩn công nghiệp**. |
| **Hỗ trợ AI** | Gợi ý phân loại + RAG trích dẫn bài viết | Tóm tắt sự cố, sinh câu trả lời | AI Macros gợi ý phản hồi | Chưa tích hợp sâu RAG | **Tiên tiến** (Có kiểm soát Human-in-the-loop). |
| **Quản trị người dùng** | Đổi role cho Agent/Admin | Quản lý người dùng, nhóm, phân quyền linh hoạt | Quản lý User, phân tổ chức | Quản trị tài khoản, phân quyền vai trò | **Thiếu Must-have** (Thiếu phân trang, tìm kiếm). |

### 2.1. Tính năng đối thủ có nhưng KHUYÊN TỪ CHỐI làm lúc này (Explicit Non-Goals)
1. **Quy trình phê duyệt nhiều cấp (Multi-tier Approval Workflows của Jira)**:
   - *Lý do từ chối*: Độ phức tạp triển khai cực cao (cần xây dựng State Machine động cho quy trình phê duyệt). Ở quy mô 2–3 devs và giai đoạn Pilot, việc giải quyết sự cố CNTT nội bộ cần tinh gọn và nhanh chóng.
2. **Tích hợp kênh đa nền tảng (Omnichannel: WhatsApp, Zalo, Voice của Zendesk)**:
   - *Lý do từ chối*: Hệ thống là IT Service Desk nội bộ doanh nghiệp, kênh giao tiếp chính là Web Portal và Email thông báo. Tránh dàn trải tài nguyên vận hành.
3. **Cơ chế Custom Scripting / Webhook Automation Builder**:
   - *Lý do từ chối*: Dễ gây mất ổn định và tiềm ẩn nguy cơ bảo mật. Các tự động hóa nên được code cứng bằng worker backend thay vì cho phép cấu hình động ngoài giao diện.

---

## 3. Phá vỡ Bất biến Nghiệp vụ trong Code (`BIZ-xx`)

### BIZ-01: Lỗ hổng Bất biến Đồng thời khi Kỹ thuật viên Duyệt Gợi ý AI
- **Trạng thái**: `[CONFIRMED]` | **Mức độ**: `High`
- **Vị trí**: `src/features/ai-assistance/hooks/useSuggestionDecision.ts:22`
  ```typescript
  // src/features/ai-assistance/hooks/useSuggestionDecision.ts
  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: SuggestionDecisionRequest }) => {
      if (onDecision) return onDecision(id, request);
      return aiApi.submitSuggestionDecision(id, request);
    },
    retry: false,
    onSuccess: () => {
      if (ticketId) {
        void queryClient.invalidateQueries({ queryKey: aiQueryKeys.ticketAnalysis(ticketId) });
      }
      onDecided?.();
    },
  });
  ```
- **Kiểm chứng phản biện**: Đã kiểm tra `useTicketWrite.ts`. Trong khi mọi thay đổi trạng thái phiếu đều bắt buộc truyền `expectedRevision` để khóa lạc quan (`xmin`), việc submit quyết định AI qua `useSuggestionDecision` lại gọi độc lập tới `aiApi.submitSuggestionDecision` mà không gửi kèm `expectedRevision` của phiếu.
- **Kịch bản phá vỡ bất biến**:
  1. Agent A đang mở phiếu (Revision 5) và xem gợi ý AI: Phân loại đề xuất là `HW`.
  2. Agent B ở tab khác cập nhật tiêu đề phiếu sang sự cố phần mềm (Revision nhảy lên 6).
  3. Agent A nhấn nút "Chấp nhận" gợi ý AI (`Accept`). Request được gửi lên và áp dụng giá trị `HW` vào phiếu mà không bị chặn xung đột, vô tình ghi đè dữ liệu mới của Agent B.
- **Tác động kinh doanh**: Sai lệch dữ liệu phân loại phiếu, phá vỡ tính toàn vẹn của mô hình khóa lạc quan.
- **Thiết kế chuẩn**: Tích hợp luồng ghi quyết định AI vào `useTicketWrite`, truyền kèm `expectedRevision` của phiếu tại thời điểm duyệt.

---

### BIZ-02: Lệch định nghĩa Danh mục Sự cố giữa Web và Domain Backend
- **Trạng thái**: `[CONFIRMED]` | **Mức độ**: `Medium`
- **Vị trí**: `src/features/tickets/model/ticketCategories.ts:1-15`
  ```typescript
  export const ticketCategoryLabels: Readonly<Record<TicketCategory, string>> = {
    [TicketCategory.Hardware]: 'Phần cứng',
    [TicketCategory.Software]: 'Phần mềm',
    [TicketCategory.Network]: 'Mạng & Kết nối',
    [TicketCategory.Account]: 'Tài khoản & Phân quyền',
    [TicketCategory.Access]: 'Cấp quyền truy cập',
    [TicketCategory.Other]: 'Khác',
  };
  ```
- **Kiểm chứng phản biện**: Đối chiếu với tài liệu `docs/architecture/api-baseline.md:20`: *"ACC trong Domain bao gồm tài khoản và quyền số. ACCESS dùng cho truy cập vật lý, còn Web hiện hiển thị 'Cấp quyền truy cập'"*.
- **Kịch bản phá vỡ**: Người dùng cần xin quyền truy cập thư mục mạng hoặc phân quyền hệ thống nhưng lại chọn nhầm `ACCESS` thay vì `ACC` vì nhãn "Cấp quyền truy cập". Khi backend kích hoạt định tuyến theo đội (ADR-016), phiếu này sẽ bị chuyển nhầm sang đội Bảo vệ / An ninh tòa nhà (thẻ từ vật lý) thay vì đội Quản trị hệ thống (SysAdmin).
- **Tác động kinh doanh**: Trì hoãn xử lý phiếu, sai lệch đo lường cam kết SLA theo danh mục.
- **Thiết kế chuẩn**: Chuẩn hóa lại nhãn: `ACC` $\to$ "Tài khoản & Quyền ứng dụng số"; `ACCESS` $\to$ "Ra vào & Thẻ từ vật lý".

---

### BIZ-03: Thiếu ràng buộc Phạm vi Đội nhóm khi Phân công Phiếu (SupportTeam Scope)
- **Trạng thái**: `[CONFIRMED]` | **Mức độ**: `High`
- **Vị trí**: `src/features/tickets/model/ticketPermissions.ts:77-80`
  ```typescript
  /** AssignTicketUseCase accepts any Agent or Admin on every ticket that has not ended. */
  export function canAssignTicket(user: User | null, ticket: Pick<TicketDto, 'status'>) {
    return isStaff(user) && !isTerminalStatus(ticket.status);
  }
  ```
- **Kiểm chứng phản biện**: Backend đã phát hành PR #64 và chốt ADR-016 về việc giới hạn quyền của Agent theo đội nhóm đang hoạt động (`active team membership`).
- **Kịch bản phá vỡ**: Một Agent thuộc Đội Phần mềm (`Software Team`) có thể tự ý gán phiếu sự cố mạng cho một Agent thuộc Đội Mạng (`Network Team`) trên giao diện, nhưng khi gọi API backend sẽ nhận về lỗi `403 Forbidden` hoặc `404 Not Found` (do phiếu nằm ngoài phạm vi xử lý của đội), gây ức chế cho người dùng.
- **Tác động kinh doanh**: Quy trình điều phối nhân sự bị gãy, vi phạm nguyên tắc bảo vệ phạm vi đội hỗ trợ đã được phê duyệt ở cấp kiến trúc backend.
- **Thiết kế chuẩn**: Tích hợp khái niệm `SupportTeam` vào danh bạ phân công; chỉ cho phép gán cho thành viên cùng đội, hoặc mở luồng "Điều chuyển đội" (Team Transfer) dành riêng cho Team Lead/Admin.

---

### BIZ-04: Màn hình Quản trị Người dùng gãy khi Quy mô vượt quá 200 Users
- **Trạng thái**: `[CONFIRMED]` | **Mức độ**: `Medium`
- **Vị trí**: `src/features/auth/pages/AdminUsersPage.tsx:36-75`
  ```typescript
  const agentsQuery = useUsers('Agent');
  const adminsQuery = useUsers('Admin');
  // ...
  const users: UserTableRow[] = useMemo(() => {
    const agents = agentsQuery.data ?? [];
    const admins = adminsQuery.data ?? [];
    const map = new Map<string, UserTableRow>();
    // Merge toàn bộ dữ liệu trên RAM của trình duyệt
  ```
- **Kiểm chứng phản biện**: Đã kiểm tra API `GET /api/users`. API này chỉ nhận tham số `role=Agent` hoặc `role=Admin` và trả về mảng không có phân trang. Khi hệ thống đạt mốc mục tiêu 10.000 users hoặc hàng trăm kỹ thuật viên, client sẽ phải tải toàn bộ mảng dữ liệu về RAM để render bảng Table của Ant Design.
- **Kịch bản phá vỡ**: Khi mở trang Quản trị, trình duyệt bị đơ do render hàng trăm dòng DOM; không thể tìm kiếm hay quản trị vai trò của các tài khoản `Requester` (người dùng thông thường).
- **Tác động kinh doanh**: Admin không thể quản trị phân quyền cho nhân viên mới ở quy mô doanh nghiệp.
- **Thiết kế chuẩn**: Yêu cầu backend bổ sung endpoint `GET /api/users` hỗ trợ phân trang (`page`, `pageSize`), tìm kiếm theo từ khóa (`keyword`) và lọc role; refactor `AdminUsersPage` sang Server-side Pagination.

---

## 4. Khoảng trống Nghiệp vụ Cần bổ sung (Missing Capabilities)

### 4.1. Nhóm Bắt buộc phải có (Must-Have Gaps)
1. **Giao diện Quản trị Đội nhóm & Điều phối chuyển đội (ADR-016 Implementation)**:
   - *Tác động nếu bỏ qua*: Không thể vận hành phân chia trách nhiệm chuyên môn kỹ thuật trong doanh nghiệp.
   - *Đặc tả tối thiểu*: Màn hình danh sách đội (`/admin/teams`), thêm thành viên Agent, chỉ định Lead; Modal "Chuyển giao đội hỗ trợ" trong không gian xử lý phiếu.
2. **Trang Đặt lại Mật khẩu hỗ trợ Deep Link (`/reset-password`)**:
   - *Tác động nếu bỏ qua*: Người dùng nhấp vào link đặt lại mật khẩu từ email không thể tự động điền mã OTP/Token mà phải copy-paste thủ công trên trang Forgot Password.
   - *Đặc tả tối thiểu*: Route `/reset-password` tự động bóc tách `email` và `otpCode` từ URL search params, hiển thị form nhập mật khẩu mới.

### 4.2. Nhóm Nên có cho Tăng trưởng (Should-Have Gaps)
1. **Dashboard Phân tích Tổng hợp & Thống kê SLA (`/analytics`)**:
   - *Tác động nếu bỏ qua*: Ban quản lý không có cái nhìn tổng quan về hiệu suất giải quyết sự cố, tỷ lệ vi phạm SLA theo tuần/tháng.
   - *Đặc tả tối thiểu*: Biểu đồ tỷ lệ đúng hạn/trễ hạn, thống kê thời gian phản hồi trung bình (MTTA) và thời gian giải quyết trung bình (MTTR).
2. **Giao diện Quản trị Danh mục Dịch vụ (Service Catalog Management)**:
   - *Tác động nếu bỏ qua*: Mỗi lần muốn thêm hoặc đổi tên danh mục sự cố đều phải sửa mã nguồn frontend và redeploy.

<!-- PHASE_COMPLETE -->
