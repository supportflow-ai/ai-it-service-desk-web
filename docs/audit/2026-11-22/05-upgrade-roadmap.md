# GIAI ĐOẠN 5: LỘ TRÌNH NÂNG CẤP THEO ĐỒ THỊ PHỤ THUỘC (UPGRADE ROADMAP)

**Dự án**: `ai-it-service-desk-web`  
**Ngày kiểm toán**: 22/11/2026  
**Phương án lựa chọn**: **Phương án A — Tái cấu trúc Tăng dần (Pragmatic Evolution)**  
**Thư mục báo cáo**: `docs/audit/2026-11-22/`  

---

## 1. Các Thắng lợi Nhanh (Quick Wins: 1–2 ngày, Rủi ro thấp, Giảm tổn thất ngay)

1. **Vá lỗi môi trường Test runner trên Node 26 (`REL-01`)**:
   - Thêm polyfill an toàn cho `globalThis.localStorage` trong `tests/setup.ts`.
   - *Hiệu quả ngay lập tức*: Đưa toàn bộ 479 unit tests trở lại trạng thái xanh (**PASS** 100%), mở khóa lại cổng CI kiểm thử tự động.
2. **Chuẩn hóa nhãn danh mục sự cố `ACC` vs `ACCESS` (`BIZ-02`)**:
   - Cập nhật `src/features/tickets/model/ticketCategories.ts`: Đổi `ACCESS` thành "Ra vào & Thẻ từ vật lý", `ACC` thành "Tài khoản & Quyền phần mềm".
   - *Hiệu quả*: Triệt tiêu ngay lập tức tình trạng người dùng gửi nhầm loại sự cố gây sai lệch định tuyến.
3. **Bổ sung Route đón Deep Link Đặt lại Mật khẩu (`/reset-password`)**:
   - Đăng ký route `/reset-password` trong `routeConfig.ts` và tự động đọc `email`, `otpCode` từ URL search parameters.
   - *Hiệu quả*: Cải thiện trải nghiệm đăng nhập, người dùng bấm từ email là có thể nhập mật khẩu mới ngay mà không cần copy mã thủ công.
4. **Xử lý hiển thị thông báo Giới hạn Tần suất (HTTP 429) tập trung (`SEC-02`)**:
   - Bổ sung logic hiển thị thông báo đếm ngược chờ thử lại khi người dùng bị dính rate limit trong `httpError.ts` và `useTicketWrite.ts`.

---

## 2. Bảng Tổng quan Lộ trình 4 Phase (Master Upgrade Roadmap)

```mermaid
gantt
    title Lộ trình Nâng cấp Hệ thống (4 Phase)
    dateFormat  YYYY-MM-DD
    section Phase 1 (P0)
    Sửa Test Runner Node 26 (REL-01)       :done, p1_1, 2026-11-23, 1d
    Spike Chữ ký & CORS R2 (SEC-03)        :p1_2, after p1_1, 2d
    Vá lỗ hổng devDependencies (SEC-04)    :p1_3, after p1_1, 1d
    section Phase 2 (P1)
    Hợp nhất Khóa Lạc quan AI (BIZ-01)     :p2_1, after p1_1, 3d
    Hoàn tất Di chuyển R2 PUT (ARCH-01)    :p2_2, after p1_2, 3d
    Bổ sung Route Reset Password           :p2_3, after p1_1, 1d
    section Phase 3 (P1/P2)
    Giao diện Quản trị Đội nhóm (BIZ-03)   :p3_1, after p2_1, 5d
    Phân trang Server-side Users (BIZ-04)  :p3_2, after p2_1, 3d
    section Phase 4 (P2/P3)
    Chuyển Refresh sang Cookie (SEC-01)    :p4_1, after p3_2, 4d
    Dashboard Thống kê SLA                 :p4_2, after p3_1, 4d
```

| Task ID | Loại | Hạng mục công việc | RC & Finding IDs | Phase & Phụ thuộc | Độ phức tạp |
| :--- | :---: | :--- | :--- | :---: | :---: |
| **TSK-01** | `FIX` | Polyfill `localStorage` trong `tests/setup.ts` cho Node 26 | `RC-01` (`REL-01`) | **Phase 1 (P0)** — Độc lập | **S** |
| **TSK-02** | `SPIKE`| Kiểm chứng thực tế Chữ ký, TTL & CORS của Cloudflare R2 | `RC-04` (`SEC-03`, `REL-03`)| **Phase 1 (P0)** — Độc lập | **M** |
| **TSK-03** | `FIX` | Nâng cấp bản vá bảo mật `vite` và các gói `devDependencies` | `RC-01` (`SEC-04`) | **Phase 1 (P0)** — Độc lập | **S** |
| **TSK-04** | `FIX` | Tích hợp Quyết định Duyệt AI vào pipeline `useTicketWrite` | `RC-05` (`BIZ-01`, `ARCH-03`)| **Phase 2 (P1)** — Sau TSK-01 | **M** |
| **TSK-05** | `FEAT`| Refactor `uploadClient.ts` sang thuần R2 Presigned PUT | `RC-04` (`ARCH-01`, `SEC-03`)| **Phase 2 (P1)** — Sau TSK-02 | **M** |
| **TSK-06** | `FEAT`| Bổ sung màn hình `/reset-password` hỗ trợ token từ URL | `RC-06` | **Phase 2 (P1)** — Sau TSK-01 | **S** |
| **TSK-07** | `FEAT`| Xây dựng UI Quản lý Đội nhóm và Điều phối chuyển đội (ADR-016) | `RC-07` (`BIZ-03`) | **Phase 3 (P1)** — Sau TSK-04 | **L** |
| **TSK-08** | `FEAT`| Triển khai Server-side Pagination & Tìm kiếm cho Admin Users | `RC-08` (`BIZ-04`, `PERF-01`)| **Phase 3 (P2)** — Sau TSK-01 | **M** |
| **TSK-09** | `ARCH`| Chuyển Refresh Token sang HttpOnly Cookie + In-Memory Token | `RC-02` (`SEC-01`, `ARCH-02`)| **Phase 4 (P2)** — Sau TSK-08 | **L** |
| **TSK-10** | `FEAT`| Xây dựng Dashboard Báo cáo Hiệu suất và Thống kê SLA | `RC-07` | **Phase 4 (P3)** — Sau TSK-07 | **M** |

---

## 3. Thẻ Đặc tả Chi tiết cho các Nhiệm vụ P0 và P1

### [TSK-01] Sửa lỗi môi trường Test runner tương thích Node 26 (`REL-01`)
- **Phạm vi tác động**: `tests/setup.ts`, `tests/testUtils.tsx`.
- **Chiến lược triển khai & Rollback**:
  - Gán polyfill an toàn trước khi chạy các mock:
    ```typescript
    if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.clear) {
      Object.defineProperty(globalThis, 'localStorage', {
        value: window.localStorage,
        writable: true,
        configurable: true,
      });
    }
    ```
  - Rollback: Revert tệp `tests/setup.ts` nếu có xung đột trên môi trường CI chạy Node cũ.
- **Hệ quả bậc hai**: Không ảnh hưởng mã nguồn production (chỉ nằm trong thư mục test).
- **Tiêu chí nghiệm thu (Acceptance Criteria)**: Chạy `npm test` thành công 100%, số lượng test vượt qua: **479/479 tests PASS**.

---

### [TSK-02] Spike kiểm chứng thực tế Chữ ký, TTL và CORS của Cloudflare R2 (`SEC-03`)
- **Phạm vi tác động**: Môi trường Staging, kiểm thử tương thích `storageClient`.
- **Chiến lược triển khai**: Tạo script kiểm thử tay xin grant từ Backend dev, thực hiện `PUT` tệp thật lên R2 bucket dev, kiểm tra trường hợp URL hết hạn 300s và đo đạc phản hồi CORS từ Cloudflare.
- **Tiêu chí nghiệm thu**: Báo cáo tài liệu xác nhận: Header `requiredHeaders` từ backend khớp 100% chữ ký R2; xác nhận mã lỗi trả về khi URL hết hạn để frontend có căn cứ viết bộ lọc tự động xin lại grant (`auto renew grant`).

---

### [TSK-03] Nâng cấp bản vá bảo mật `vite` và các gói `devDependencies` (`SEC-04`)
- **Phạm vi tác động**: `package.json`, `package-lock.json`.
- **Chiến lược triển khai & Rollback**: Chạy `npm update vite --save-dev` lên phiên bản `^6.4.4+`. Chạy `npm audit` đối soát lại số lượng cảnh báo. Rollback bằng cách phục hồi `package-lock.json`.
- **Tiêu chí nghiệm thu**: `npm audit` không còn lỗ hổng mức độ `High` liên quan đến `vite launch-editor`.

---

### [TSK-04] Hợp nhất Luồng Duyệt Gợi ý AI vào Pipeline Khóa Lạc quan (`BIZ-01`, `ARCH-03`)
- **Phạm vi tác động**: `src/features/ai-assistance/hooks/useSuggestionDecision.ts`, `src/features/tickets/hooks/useTicketWrite.ts`, `WorkspaceTriagePanel.tsx`.
- **Chiến lược triển khai (Expand-and-Contract)**:
  - Bổ sung hành động `'ai-decision'` vào `TicketChange` trong `ticketQueries.ts`.
  - Thay vì gọi trực tiếp `aiApi.submitSuggestionDecision`, đưa qua hook `useTicketWrite({ change: 'state', expectedRevision })`.
  - Khi backend xác nhận áp dụng gợi ý AI thành công, tự động làm mới đồng bộ cả dữ liệu phiếu, dòng thời gian lẫn panel phân tích AI.
- **Hệ quả bậc hai**: Cần cập nhật các bài test của `WorkspaceTriagePanel.test.tsx` để truyền mock `expectedRevision`.
- **Tiêu chí nghiệm thu**: Viết bài test giả lập trường hợp 2 user cùng mở 1 phiếu; user B sửa phiếu trước $\to$ user A duyệt gợi ý AI phải nhận về lỗi `409 Conflict` và giao diện yêu cầu tải lại phiếu.

---

### [TSK-05] Refactor Hoàn tất Di chuyển sang Cloudflare R2 Presigned PUT (`ARCH-01`, `SEC-03`)
- **Phạm vi tác động**: `src/shared/api/uploadClient.ts`, `src/features/tickets/lib/uploadAttachment.ts`, `tests/uploadClient.test.ts`.
- **Chiến lược triển khai**:
  - Gỡ bỏ hoàn toàn nhánh `if (formData)` và đối tượng `FormData`.
  - Luôn sử dụng `storageClient.put(uploadUrl, file, { headers: requiredHeaders })`.
  - Bổ sung cơ chế: Nếu upload bị gián đoạn hoặc gặp lỗi mạng do hết hạn URL, tự động gọi lại bước xin cấp grant mới và thực hiện PUT lại mà không bắt người dùng chọn lại tệp.
- **Tiêu chí nghiệm thu**: 100% các bài test upload tệp chuyển sang nhánh PUT; E2E upload tệp vượt qua với API giả lập PUT.

---

### [TSK-07] Xây dựng Giao diện Quản trị Đội nhóm và Điều phối Chuyển đội theo ADR-016 (`BIZ-03`)
- **Phạm vi tác động**: `src/features/tickets/pages/`, `src/app/router/routeConfig.ts`, `src/features/tickets/components/TicketReRouteModal.tsx`.
- **Chiến lược triển khai**:
  - Tạo route mới `/admin/teams` cho phép Admin quản lý danh sách đội hỗ trợ, thêm/bớt Agent.
  - Tại trang xử lý phiếu `TicketWorkspacePage.tsx`, bổ sung nút "Chuyển giao đội" (`Transfer Team`) hiển thị cho Team Lead/Admin, mở Modal chọn đội tiếp nhận và bắt buộc nhập lý do chuyển giao.
  - Phân quyền gán phiếu (`canAssignTicket`): Chỉ cho phép gán trong phạm vi các Agent cùng thuộc đội đang xử lý phiếu.
- **Tiêu chí nghiệm thu**: Có bài test kiểm chứng: Agent không thể gán phiếu cho nhân sự ngoài đội nếu không phải là Admin/Lead.

---

## 4. Danh sách CỐ TÌNH HOÃN LẠI (Explicit Non-Goals & Triggers)

| Hạng mục hoãn lại | Lý do tạm hoãn ở thời điểm hiện tại | Ngưỡng định lượng kích hoạt (Activation Triggers) |
| :--- | :--- | :--- |
| **Chuyển đổi sang Next.js** | Tốn kém tài nguyên, phá vỡ ranh giới module, không cần thiết cho ứng dụng nội bộ B2B. | Khi doanh nghiệp yêu cầu mở cổng Kho tri thức ra công cộng cần SEO Google với traffic $> 100.000$ visits/tháng. |
| **Quy trình Phê duyệt Nhiều cấp (Approval Engine)** | Làm phức tạp hóa quy trình xử lý sự cố CNTT nội bộ trong giai đoạn Pilot. | Khi có trên 3 phòng ban nghiệp vụ yêu cầu luồng duyệt ngân sách trước khi mua sắm thiết bị thay thế. |
| **Tích hợp Kênh Chat Đa kênh (Omnichannel Zalo/Slack)** | Dàn trải nguồn lực, web portal và email hiện tại là đủ cho giai đoạn đầu. | Khi số lượng phiếu yêu cầu hỗ trợ qua kênh chat thời gian thực chiếm $> 30\%$ tổng khối lượng sự cố. |
| **Ảo hóa Dòng thời gian (Timeline Virtualization)** | Hiện tại số lượng bình luận trên một phiếu sự cố CNTT nội bộ trung bình $< 20$ entries. | Khi phát sinh $> 10\%$ số phiếu có trên 100 bình luận/tệp đính kèm gây giật lag giao diện. |

<!-- PHASE_COMPLETE -->
