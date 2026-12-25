# Thiết kế lại mềm mại — Ticket Workspace Sample (Soft UI Evolution × Futami S1)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_9f3d7bfb8f04` / `ctx_29876c1befcc`  
**Model / Effort:** `gemini-helium` / `high` (khớp cấu hình phiên và preamble)  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Git policy:** Không stage / commit / push / PR / thao tác ghi Git.  
**Trạng thái:** **Dừng sau 1 mẫu đại diện**, chờ chủ dự án duyệt thị giác trước khi nhân rộng.

## Cơ sở thiết kế & lý do thay đổi

Chủ dự án phản hồi bản mẫu trước có cảm giác **cứng và đồng loạt một kiểu bo góc chữ nhật** (mọi thẻ cha, thẻ con, cảnh báo, dòng tệp đính kèm, tin nhắn đều dùng cùng bo góc `6px–8px` và viền đậm `1px`).

Áp dụng hai skill đã được chỉ định:

1. **`ui-ux-pro-max` (`Soft UI Evolution`):** Chiều sâu nhẹ hơn flat nhưng rõ ràng và dễ tiếp cận hơn neumorphism; phân cấp bề mặt bằng lớp màu ấm và bóng khuếch tán rất nhẹ; giữ tương phản `>= 4.5:1`, `focus-visible`, bàn phím, phản hồi đa màn hình và `prefers-reduced-motion`. **Không** dùng bảng màu pastel mặc định từ kết quả tìm kiếm mà **giữ nguyên 100% bảng màu Futami đã duyệt từ S1** (`tokens.css`).
2. **`design-system` (kiến trúc token 3 lớp):** Định nghĩa nhóm biến component khoanh vùng trong `.tk-workspace` (ánh xạ từ token ngữ nghĩa S1 bằng `color-mix()`), **0 literal hex mới**.

## Các quyết định thị giác chính (Trước → Sau)

| Khu vực | Trước (`before/`) | Sau (`after/`) | Lý do |
| --- | --- | --- | --- |
| **Thang bo góc phân cấp** | Đồng loạt `8px` / `6px` / `4px` | `--tk-r-surface: 20px`, `--tk-r-panel: 16px`, `--tk-r-inset: 12px`, `--tk-r-control: 10px`, `--tk-r-soft-tag: 8px`, `--tk-r-micro: 6px` | Tạo nhịp điệu hình khối rõ vai trò, tránh mọi khối đều giống một chiếc hộp giống hệt nhau. |
| **Bất đối xứng hữu cơ có chọn lọc** | Không có (toàn hình chữ nhật cứng) | Chỉ áp dụng cho **2 bề mặt biên tập chủ đạo**: Header hero (`22px 14px 20px 12px`) và thẻ Gợi ý AI (`15px 22px 13px 20px`) | Tạo cảm giác giấy bút ấm áp đúng tinh thần Futami mà không biến giao diện thành "bong bóng" hay mất căn chỉnh lưới. |
| **Ticket Header** | Viền trên đặc `3px solid` sắc cạnh | Bề mặt chuyển sắc kem ấm `--tk-surface-hero`, gạch đầu dòng mảnh `--action-primary` `20px × 3px` đồng bộ ngôn ngữ S3 Landing, mã ticket không viền | Dịu mắt hơn, bỏ cảm giác thanh ngang bị cắt bởi góc bo. |
| **Thanh thao tác (`Thao tác xử lý`)** | Thẻ có viền & tiêu đề tách kẻ | Dải âm tông màu không viền (`--tk-surface-nest`, `12px`, không bóng) | Hạ trọng lượng thị giác của thanh công cụ để mắt tập trung vào nội dung chính. |
| **Hoạt động & Trao đổi** | Card trắng viền đậm chứa các mini-card viền đậm | Tờ đọc nổi chính (`20px`, bóng khuếch tán nhẹ `--tk-shadow-float`); tin nhắn **không viền** dạng hội thoại (`6px 14px 14px 14px`), trục dọc `2px` dịu + chấm tròn có vòng sáng | Giảm mạnh cảm giác "hộp lồng hộp", tăng độ dễ đọc hội thoại. |
| **Ghi chú nội bộ** | Viền đậm màu nâu vàng | Nền giấy ấm `--tk-surface-warm`, viền mảnh `--tk-border-warm` (đã bỏ nét trái `3px` dày sau rà soát ảnh để không tạo vệt cong ở góc bo) | Vẫn phân biệt tức thì với phản hồi công khai mà êm và sạch góc. |
| **Tệp đính kèm** | Các ô xanh nhạt có viền 4 cạnh | Panel yên tĩnh không bóng; dòng tệp **không viền** (`--tk-surface-row`, hover `--surface-hover`) | Biến thành danh sách mở gọn gàng thay vì thẻ lồng thẻ. |
| **Gợi ý AI (`AgentReviewPanel`)** | Khung viền nâu vàng dày, header vàng đặc cắt kẻ ngang, alert viền đậm, quyết định đóng khung | Chuyển sắc vàng ấm mượt `--tk-surface-ai-wash` liền mạch không kẻ cắt header, viền mảnh `--tk-border-warm`, vùng `Quyết định của kỹ thuật viên` chìm **không viền** (`--tk-surface-nest`), nút `Phân tích lại` hài hòa viền vàng ấm | Giữ vai trò *AI human-in-the-loop* nổi bật nhưng bình tĩnh và tin cậy hơn hẳn. |
| **Nhãn ngữ cảnh & pill** | Toàn bộ tag dạng viên thuốc tròn kín | Giữ pill tròn cho trạng thái chính ở header; làm dịu `teamTag` (không viền, bo `8px`) và `.status-tag` trong metadata/gợi ý AI (bo `8px`) | Tránh lạm dụng hình viên thuốc dày đặc trong cột phải. |
| **Thông tin ticket & SLA & RAG** | 3 card đồng dạng có viền | Metadata thành **sổ cái không viền không bóng** (`--tk-surface-nest`); đồng hồ SLA **không viền** đặt trong sheet nhẹ; RAG **không bóng** với hộp thông báo xanh không viền | Mỗi khối mang đúng trọng số ngữ nghĩa: tham chiếu / số liệu / điều khiển. |
| **Nhịp thở (spacing)** | Stack gap `16px`, padding chặt | Stack gap `20px`, grid gap `24px`, padding rộng rãi hơn trên desktop; thu gọn hợp lý trên `<= 575.98px` | Đỡ ngột ngạt, mắt quét mạch lạc từ trên xuống. |

## Phạm vi tệp đã sửa

Chỉ chỉnh đúng route mẫu Ticket Workspace hiện có và bằng chứng kiểm chứng:

| Tệp | Thay đổi |
| --- | --- |
| `src/features/tickets/pages/TicketWorkspacePage.tsx` | Tăng khoảng cách `Space size={16}` → `size={20}` ở cột chính và cột ngữ cảnh (giữ nguyên toàn bộ logic, thứ tự DOM, API, RBAC). |
| `src/features/tickets/styles.css` | Viết lại khối CSS khoanh vùng dưới `.tk-workspace` theo kiến trúc token 3 lớp Soft UI Evolution, 0 literal hex mới, bảo toàn tương phản sáng/tối, `focus-visible`, sửa lỗi Alert S2 và `prefers-reduced-motion`. |
| `docs/design/ticket-workspace-sample/soft-redesign/*` | Lưu ảnh `before/`, `after/`, script `audit-soft.mjs`, số liệu `measurements.json` và tài liệu này. |

**Không sửa:** `src/app/styles/tokens.css`, `src/app/providers/*`, `src/shared/*`, `src/app/pages/LandingPage*`, `TicketDetailPage`, `AgentQueuePage`, `TicketCommandView`, `TicketTimeline`, `TicketCommentComposer`, `TicketAttachmentView`, các feature/route khác, API, nghiệp vụ hay phân quyền.

## Kết quả kiểm chứng (Node `v22.24.0` portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm run lint` (`eslint . --max-warnings=0` + `arch:check`) | **PASS** | 0 lỗi, 0 cảnh báo; `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` | **PASS** | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` |
| Vitest ảnh hưởng trực tiếp (11 tệp) | **PASS (128/128)** | 10 tệp (127/127) + `WorkspaceRagPanel.test.tsx` (1/1); vòng sau chỉ chỉnh CSS |
| `npm run build` | **PASS** | Build thành công (`index-BnJWI-kN.css` 76,02 kB) |
| Kiểm tra raw hex trong vùng CSS mới | **PASS (0)** | 100% kế thừa từ token S1 |
| Playwright `audit-soft.mjs` (11 viewport × sáng/tối) | **PASS** | `360/390/768/1024/1280/1366/1440/1920`: `0` tràn ngang, `0` lỗi tương phản (`minRatio` sáng **5.99**, tối **6.86** — cải thiện từ `6.55`), `0` lỗi console/pageerror |
| Cảnh báo AI cũ (`Phân tích lại`) | **PASS** | Desktop 1366/1440: rộng `370px`, chữ `318px / 44px`, nút xuống dòng gọn (`wrappedBelow: true`). Mobile 390/360: `wrappedBelow: true` |
| Trạng thái & tương tác | **PASS** | Loading hiện `PageLoader`; Empty sạch không tràn (mock `501` AI giả lập); lỗi `403` giữ phiên `sd.session`; `Requester` bị chặn về `/403`; focus ring nút `Giải quyết` `2px solid rgb(33, 102, 71)`, offset `2px`; tab `Ghi chú nội bộ` rõ ràng sáng/tối; modal `Giải quyết` & `Điều phối / Chuyển đội` mở và đóng bằng `Escape`; `prefers-reduced-motion: reduce` đưa `--motion-fast/base` về `0ms`, `transitionDuration: 0s`, `animationName: none` |
| `npx playwright test e2e/responsive.spec.ts` | **PASS (35/35)** | 28,7s |

## Chỉ mục bằng chứng trước / sau

- **Trước (sao lưu nguyên trạng từ mẫu cũ):** [`before/`](before/) — gồm `desktop-1440-light.png`, `desktop-1440-dark.png`, `desktop-1366-light.png`, `desktop-1366-dark.png`, `tablet-768-light.png`, `mobile-390-light.png`, `mobile-390-dark.png`, `mobile-360-light.png`, `ai-stale-*.png`, `state-*.png`, `modal-*.png`, `measurements.json`.
- **Sau (Soft UI Evolution):** [`after/`](after/) — cùng bộ tên tệp để đối chiếu trực tiếp 1-1.
- **Số liệu đo kiểm DOM, tương phản & bo góc thực tế:** [`measurements.json`](measurements.json)
- **Script kiểm chứng tái lập:** [`audit-soft.mjs`](audit-soft.mjs)

## Lưu ý nhỏ & Bước tiếp theo

1. Đã giữ nguyên cấu trúc và dữ liệu mẫu của `audit.mjs` cũ (nên mock `state-empty` vẫn chủ ý trả `501` cho `/triage` để mô phỏng AI chưa bật).
2. **Dừng tại mẫu đại diện này.** Chờ chủ dự án xem ảnh đối chiếu `before/` vs `after/` và phản hồi trước khi quyết định có điều chỉnh thêm hoặc nhân rộng sang các màn hình khác.
