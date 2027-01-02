# Mẫu đại diện Ticket Workspace — Futami × Linear (chờ chủ dự án duyệt)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_5afe8a7ae85c` / `ctx_0db9cb1285eb`  
**Model / Effort:** `gemini-helium` / `high` (cấu hình và dispatch preamble khớp nhau)  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Phê duyệt nguồn:** Owner duyệt làm **một mẫu đại diện duy nhất** trên item 32 (event `e652`).  
**Git policy:** Không stage / commit / push / PR. Baseline ghi tại [`baseline-git.txt`](baseline-git.txt).

## Phạm vi và danh sách tệp đã chỉnh (Write Allowlist)

Chỉ tinh chỉnh **cách trình bày thị giác và phân cấp thông tin** của một route duy nhất `/agent-workspace/tickets/:id` bằng token S1 đã duyệt (`tokens.css`), component S2 đã review (`StatusTag`, `ActionModal`, `antTheme.ts`) và hướng thẩm mỹ S3 Landing (`sf-futami-712a.png` / `sf-ticket-4f19.png`). Không đổi hợp đồng API, phân quyền, nghiệp vụ, `allowedActions`, `revision`, `idempotencyKey`, state hay các màn hình khác. Không triển khai P5–P7.

| Tệp | Thay đổi chính |
| --- | --- |
| `src/features/tickets/pages/TicketWorkspacePage.tsx` | Đổi lưới 3 cột chật hẹp (`xl=5/13/6`) sang bố cục biên tập **2 cột thoáng** (`.tk-ws-grid`), header toàn chiều rộng nằm trên để hai cột cùng mốc ngang; đưa nội dung chính lên trước trong DOM để mobile đọc tiêu đề/mô tả ngay không phải cuộn qua sidebar. Bổ sung breadcrumb `<Link to={backPath}>` + mã ticket mono. |
| `src/features/tickets/components/workspace/TicketWorkspaceHeader.tsx` | Khối header kiểu Futami × Linear với viền nhấn trên `--action-primary`, pill mã ticket mono, `TicketStatusTag`, `TicketPriorityTag`, đường kẻ mảnh tách mô tả. |
| `src/features/tickets/components/workspace/TicketWorkspaceSidebar.tsx` | Chuyển `<dl>` thành ledger 2 cột gọn gàng trên nền `--surface-subtle`, giữ nguyên cấu trúc `dt`/`dd` và chỉ hiển thị dữ liệu thật backend trả. |
| `src/features/tickets/components/sla/TicketSlaSection.tsx` | Hai đồng hồ SLA (`Phản hồi đầu tiên`, `Giải quyết`) bố trí cạnh nhau trong thẻ lồng `.tk-sla-clock`, dùng `tabular-nums`, giữ nguyên `role="region"` và các trạng thái biên. |
| `src/features/tickets/components/assignment/TicketAssignmentView.tsx` | Bố trí gọn phần đội hỗ trợ (`--status-info-bg/text`, viền dịu) và người phụ trách, giữ nguyên mọi nút thao tác theo `allowedActions`. |
| `src/features/tickets/styles.css` | Toàn bộ CSS mới được khoanh vùng dưới `.tk-workspace` (không ảnh hưởng `TicketDetailPage` hay màn hình khác), dùng 100% biến S1 (0 literal hex mới). Khắc phục **caveat S2**: `.tk-ws-alert` dùng CSS Grid để nội dung cảnh báo luôn chiếm trọn bề rộng và nút `Phân tích lại` xuống dòng gọn phía dưới. Tạo thanh thao tác ngang gọn ở desktop, trục timeline có chấm tròn phân biệt công khai/nội bộ, nhấn vàng ấm khi tab `Ghi chú nội bộ` đang mở, sửa wrapping header `Tệp đính kèm (N)` và tab composer trên mobile 360/390px, hỗ trợ `prefers-reduced-motion`. |
| `src/features/ai-assistance/components/review/AgentReviewPanel.tsx` | Gắn `.tk-ai-review-card`, `.tk-ws-alert` và class dòng gợi ý để làm nổi bật khung gợi ý AI human-in-the-loop tông vàng ấm Futami (`--accent` / `--accent-soft` / `--noteb`) tách biệt với dữ liệu sự kiện của phiếu. |
| `src/features/ai-assistance/components/review/AnalysisDecisionCard.tsx` | Gắn `.tk-ai-decision-card` và `.tk-ws-alert` đồng bộ nền lồng `--surface-subtle`. |
| `src/features/ai-assistance/components/rag/RagEvidencePanel.tsx` | Gắn `.tk-ai-rag-card` đồng bộ viền mảnh và nền với toàn workspace. |

## Không thay đổi

- `src/app/styles/tokens.css`, `src/app/providers/*` (S1)
- `src/shared/*` (S2)
- `src/app/pages/LandingPage*`, `src/app/pages/landing/*` (S3)
- `TicketDetailPage.tsx`, `AgentQueuePage.tsx`, `TicketListPage.tsx`, `CreateTicketPage.tsx` và các feature khác
- `TicketCommandView.tsx`, `TicketTimeline.tsx`, `TicketCommentComposer.tsx`, `TicketAttachmentView.tsx` (chỉ được định kiểu gián tiếp khi nằm trong `.tk-workspace`)

## Kết quả kiểm chứng (Node `v22.24.0` portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm run lint` (`eslint . --max-warnings=0` + `arch:check`) | **PASS** | 0 lỗi, 0 cảnh báo; `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` | **PASS** | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` |
| Vitest ảnh hưởng trực tiếp (11 tệp) | **PASS (128/128)** | `TicketWorkspacePage`, `TicketSlaSection`, `TicketAssignmentPanel`, `TicketTransferDialog`, `TicketCommandPanel`, `TicketCommandView`, `TicketAttachmentSection`, `AgentReviewPanel`, `RagEvidencePanel`, `WorkspaceRagPanel`, `TicketDetailPage` (chạy trên code JSX cuối; vòng sau chỉ sửa CSS) |
| `npm run build` | **PASS** | `index-FVK7w4ON.js` 783,44 kB (cảnh báo chunk > 500 kB có sẵn từ baseline) |
| Playwright `audit.mjs` (11 viewport/mode) | **PASS** | 360/390/768/1024/1280/1366/1440/1920 sáng/tối: `0` tràn ngang, `0` lỗi tương phản WCAG AA, `0` lỗi console/pageerror |
| Sửa caveat S2 Alert (`Phân tích lại`) | **PASS** | Desktop 1366/1440: rộng `370px`, chữ `322px / 44px` (2 dòng), nút xuống dưới sạch. Mobile 390/360: chữ `228/198px / 66px` (3 dòng), `wrappedBelow: true` |
| Loading / Empty / Error 403 / RBAC | **PASS** | `PageLoader` hiện rõ; trạng thái trống sạch không tràn; lỗi 403 giữ nguyên phiên `sd.session` và hiện `Không tìm thấy ticket`; vai trò `Requester` vào route bị chặn sang `/403` |
| Keyboard focus & Reduced motion | **PASS** | Nút `Giải quyết` có focus ring `2px solid rgb(33, 102, 71)`, offset `2px`; `prefers-reduced-motion: reduce` đưa `--motion-fast/base` về `0ms`, `transitionDuration: 0s`, `animationName: none` |
| Modal & Internal note | **PASS** | Mở và đóng bằng `Escape` với cả `Giải quyết` và `Điều phối / Chuyển đội`; tab `Ghi chú nội bộ` nổi bật màu vàng ấm ở cả sáng & tối |
| `npx playwright test e2e/responsive.spec.ts` | **PASS (35/35)** | 31,4s, gồm laptop/tablet/mobile sáng/tối |

## Ảnh bằng chứng (`docs/design/ticket-workspace-sample/screenshots/`)

- **Desktop / Tablet / Mobile (sáng & tối):** `desktop-1440-light.png`, `desktop-1440-dark.png`, `desktop-1366-light.png`, `desktop-1366-dark.png`, `tablet-768-light.png`, `mobile-390-light.png`, `mobile-390-dark.png`, `mobile-360-light.png`
- **Khắc phục caveat Alert AI cũ:** `ai-stale-desktop-1366-light.png`, `ai-stale-desktop-1366-dark.png`, `ai-stale-mobile-390-light.png`
- **Trạng thái & tương tác:** `state-loading-1366-light.png`, `state-empty-1366-light.png`, `state-error-403-1366-light.png`, `state-role-requester-403.png`, `state-focus-1366-light.png`, `state-internal-note-1366-light.png`, `state-internal-note-1366-dark.png`, `modal-resolve-1366-light.png`, `modal-resolve-1366-dark.png`, `modal-transfer-1366-light.png`
- **Số liệu DOM & đo kiểm:** [`measurements.json`](measurements.json)

## Lưu ý / Chờ duyệt

1. Mock `state-empty-1366-light.png` trả `501` cho `/triage` để mô phỏng AI chưa bật nên Playwright ghi 1 dòng log mạng `501` giả lập (không phải lỗi runtime; 11/11 scenario chính và 35/35 `e2e/responsive.spec.ts` đều `0` lỗi console).
2. Trong `audit.mjs`, `Thông tin ticket` hiển thị `Phòng ban: Chưa có thông tin` vì adapter `useDepartments` gọi đường dẫn khác `/api/departments` (hoặc payload thiếu trường khớp). Trong ứng dụng thật và test đơn vị giữ nguyên dữ liệu backend.
3. **Dừng tại 1 mẫu đại diện.** Chờ chủ dự án xem xét ảnh chụp và duyệt thị giác trước khi nhân rộng sang bất kỳ màn hình nào khác.
