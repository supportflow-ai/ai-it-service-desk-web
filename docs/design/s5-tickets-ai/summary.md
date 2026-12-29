# Triển khai S5 — Các màn hình Ticket khác & AI Assistance (Soft UI Evolution × Futami S1)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_7d047006dce2` / `ctx_98b9fae0feb1`  
**Model / Effort:** `gemini-helium` / `high` (khớp cấu hình phiên và preamble)  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Git policy:** Không stage / commit / push / PR / thao tác ghi Git (`HEAD: d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`, `STAGED: 0`).  
**Mục tiêu:** Nhân rộng ngôn ngữ thiết kế đã duyệt từ mẫu `e685` (`ticket-workspace-sample/soft-redesign/`) và token S1–S3 lên các màn hình Ticket còn lại và các thành phần AI-assistance, bảo toàn toàn bộ API, nghiệp vụ, phân quyền và giữ nguyên tuyệt đối mẫu đại diện `/agent-workspace/tickets/:id`.

## Allowlist thực tế đã chỉnh (16 tệp)

| Tệp | Phạm vi thay đổi thị giác |
| --- | --- |
| `src/features/tickets/styles.css` | Giữ nguyên toàn bộ khối `.tk-workspace` (dòng 1–1154). Bổ sung khối CSS S5 khoanh vùng dưới `.tk-page`, `.tk-ai-draft-card`, `.tk-ai-citation-card`, `.tk-ai-alert`; **0 literal hex mới**, kế thừa 100% từ token ngữ nghĩa S1 bằng `color-mix()`. |
| `src/features/tickets/components/queue/RequesterDashboard.tsx` | Áp dụng `.tk-page.tk-dashboard`, gạch đầu dòng Futami (`24px × 3px`), 3 thẻ thống kê phân tầng sắc độ (`waiting` / `progress` / `resolved`, `tabular-nums`), bảng gần đây nổi mềm, hover êm và liên kết mã vé mono. |
| `src/features/tickets/pages/TicketListPage.tsx` | Áp dụng `.tk-page.tk-list-page`, header Futami, nút `.tk-list-cta` bo mềm `10px` có focus-visible rõ ràng, khung bảng nổi mềm `.tk-sheet-card`. |
| `src/features/tickets/components/queue/TicketTable.tsx` | Gắn lớp `.tk-data-table`, mã ticket mono `.tk-ticket-link`, tiêu đề dễ đọc. |
| `src/features/tickets/pages/AgentQueuePage.tsx` | Áp dụng `.tk-page.tk-queue-page`, header Futami, alert mềm `.tk-alert`, khung bảng nổi mềm `.tk-sheet-card`. |
| `src/features/tickets/components/queue/AgentQueueToolbar.tsx` | Bọc `.tk-queue-toolbar`, đánh dấu `.tk-queue-tab--active` (chỉ tạo kiểu lại dưới `.tk-queue-page` để không chạm tab soạn phản hồi trong `.tk-workspace`). |
| `src/features/tickets/components/queue/AgentQueueTable.tsx` | Gắn lớp `.tk-data-table.tk-queue-table`, mã vé mono, SLA xếp dọc gọn, ngày tạo `tabular-nums`. |
| `src/features/tickets/pages/CreateTicketPage.tsx` | Áp dụng `.tk-page.tk-create-page`, header Futami, form sheet `.tk-form-card`, dải tiến trình tải tệp `.tk-upload-progress`. |
| `src/features/tickets/components/forms/CreateTicketForm.tsx` | Tách class `.tk-form-hint`, `.tk-form-actions`, `.tk-form-submit` gọn gàng trên mobile và desktop. |
| `src/features/tickets/components/attachments/AttachmentPicker.tsx` | Chuyển các dòng tệp sang bề mặt chìm không viền `.tk-picker-row`, hover mềm, cảnh báo `.tk-alert`. |
| `src/features/tickets/pages/TicketDetailPage.tsx` | Áp dụng `.tk-page.tk-detail-page`, breadcrumb dịu mắt, hero hữu cơ `.tk-detail-header-card`, phân vùng lệnh/tệp/timeline/soạn phản hồi đồng bộ mẫu đã duyệt. |
| `src/features/tickets/components/details/TicketHeader.tsx` | Căn chỉnh hero header với gạch đầu dòng Futami, mã vé không viền `.tk-detail-ticket-pill` và heading rõ phân cấp. |
| `src/features/tickets/components/details/TicketMetadata.tsx` | Thay `Descriptions bordered` cứng bằng sổ cái chìm không viền `.tk-detail-meta-grid` và phần mô tả editorial (`max-width: 72ch`). |
| `src/features/ai-assistance/components/triage/RequesterAIPanel.tsx` | Thay `cardStyle` viền đậm bằng bề mặt hữu cơ vàng ấm `.tk-ai-draft-card` (đồng bộ `AgentReviewPanel`), vùng gợi ý chìm `.tk-ai-draft-well`, alert mềm `.tk-ai-alert`. |
| `src/features/ai-assistance/components/rag/RagCitationList.tsx` | Thay viền cứng `--border-strong` bằng thẻ chìm mềm `.tk-ai-citation-card`. |
| `src/features/ai-assistance/components/rag/RagFallbackNotice.tsx` | Thêm `.tk-ai-alert` cho trạng thái `unavailable` và `no-evidence` (giữ nguyên nhánh `not-enabled` để mẫu `/agent-workspace/tickets/:id` không đổi). |

## Tệp loại trừ & đối chiếu SHA-256

Đối chiếu với `baseline.txt`:
- **16/16 tệp mẫu đại diện, AI workspace và token/provider dùng chung: `UNCHANGED`** (`TicketWorkspacePage.tsx`, `TicketWorkspaceHeader.tsx`, `TicketWorkspaceSidebar.tsx`, `TicketCommandView.tsx`, `TicketTimeline.tsx`, `TicketCommentComposer.tsx`, `TicketAttachmentView.tsx`, `TicketSlaSection.tsx`, `TicketAssignmentView.tsx`, `TicketTransferDialog.tsx`, `AgentReviewPanel.tsx`, `AnalysisDecisionCard.tsx`, `RagEvidencePanel.tsx`, `WorkspaceRagPanel.tsx`, `tokens.css`, `antTheme.ts`).
- Ghi nhận **1 tệp ngoài phạm vi S5** có thay đổi từ luồng song song khác trên cùng worktree: `src/app/layouts/MainLayout.tsx` (cùng nhóm `auth`, `knowledge`, `users`, `support-teams`, `reports`). Không có xung đột tệp nào trong allowlist S5.

## Kết quả kiểm chứng (Node `v22.24.0` portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| Raw hex trong CSS S5 mới | **PASS (0)** | Dòng > 1154 của `src/features/tickets/styles.css` |
| `npm run lint` (`eslint . --max-warnings=0` + `arch:check`) | **PASS (exit 0)** | `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` | **LỖI NGOÀI PHẠM VI (exit 2)** | 0 lỗi trong `tickets` / `ai-assistance`. Lỗi duy nhất: `src/shared/brand/SupportFlowMascot.tsx(10,27): TS2339 Property 'env' does not exist on type 'ImportMeta'` (không sửa vì thuộc tệp ngoài phạm vi) |
| `npx vite build --outDir .cache/s5-dist` | **PASS** | 3628 module, 10,84s (cô lập tránh xung đột luồng song song rebuild `dist/`; đã dọn `.cache/s5-dist` sau khi kiểm) |
| Vitest ảnh hưởng (`tickets`, `ai-assistance`, `app/compositions`) | **PASS (43/43 tệp, 322/322 test)** | Bao gồm cả `TicketWorkspacePage.test.tsx` (15/15), `AgentQueuePage.test.tsx` (17/17), `CreateTicketPage.test.tsx` (11/11), `TicketDetailPage.test.tsx` (10/10), `RequesterDashboard.test.tsx`, `AgentReviewPanel.test.tsx` (24/24) |
| Playwright `audit-s5.mjs --mode=after` | **PASS (40/40)** | 5 màn × 8 viewport/theme (`1440/1366/768/390/360 × light/dark`): **0 tràn ngang**, **0 lỗi tương phản** (`minLightRatio: 5.99`, `minDarkRatio: 6.86` cải thiện từ `6.55`), **0 lỗi console/pageerror** |
| Phân quyền & Trạng thái | **PASS** | `Requester` vào `/agent-workspace` bị chuyển về `/403`; Loading spinner hiển thị trên queue; lỗi `500` list giữ phiên; `403` detail hiện `"Không tìm thấy ticket"` và giữ phiên; Empty dashboard; AI low-confidence cảnh báo bảo mật (dark); AI unavailable (390px) không chặn gửi phiếu |
| Keyboard focus & Reduced motion | **PASS** | Nút `.tk-list-cta` (`Tạo yêu cầu mới`): từ `0px` (before) → `2px solid rgb(33, 102, 71)`, offset `2px` (after); Tab queue `Của tôi`: `2px solid rgb(33, 102, 71)`, offset `2px`. `prefers-reduced-motion: reduce`: `--motion-fast/base: 0ms`, `transitionDuration: 0s`, `animationName: none` |
| Sanity check mẫu loại trừ `/agent-workspace/tickets/:id` | **PASS** | `overflow: false`, `minRatio: 5.99`, `contrastFailures: 0`, `consoleErrors: 0` |

## Chỉ mục bằng chứng

- Baseline & SHA-256 trước khi chỉnh: [`baseline.txt`](baseline.txt)
- Ảnh & số liệu trước khi chỉnh: [`before/`](before/) · [`before/measurements.json`](before/measurements.json)
- Ảnh & số liệu sau khi chỉnh: [`after/`](after/) · [`after/measurements.json`](after/measurements.json)
- Script kiểm chứng tái lập: [`audit-s5.mjs`](audit-s5.mjs)

## Vấn đề còn lại (ngoài phạm vi S5)

1. `npm run typecheck` (và do đó `npm run build` chuẩn gọi `tsc -b`) đang bị chặn bởi `src/shared/brand/SupportFlowMascot.tsx(10,27)` — lỗi từ tệp shared ngoài allowlist S5. Cần chủ luồng shell/brand bổ sung `/// <reference types="vite/client" />` hoặc cấu hình tương ứng rồi chạy lại `npm run typecheck && npm run build`.
2. Trên worktree dùng chung có các thay đổi song song của shell/auth/knowledge/admin/reports (riêng `MainLayout.tsx` đổi SHA-256 so với baseline đầu phiên). Không phát hiện xung đột trong `src/features/tickets` và `src/features/ai-assistance`.
