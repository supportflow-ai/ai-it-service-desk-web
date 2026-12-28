# Bằng chứng thực hiện S2 — Chuẩn hóa Shared Components (Phương án A)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_ed5c270c3dd0` / `ctx_3a870873593d`  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Model / Effort:** `gemini-helium` / `high` (admitted theo dispatch preamble)  
**Git HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49` (`p0-dev-integration`). Không stage/commit/push/PR; không thay đổi Git.

## Phạm vi S2 (tách biệt khỏi S3 / Landing / Ticket Workspace redesign)

Chỉ chuẩn hóa các component dùng chung và Ant Design theme consumers đang lệch tokens (buttons, inputs, tags/status, cards, focus, spacing/radius). Giữ nguyên toàn bộ alias CSS trong `tokens.css`, không sửa nghiệp vụ/API/routing/auth/CSP, không chạm Landing page và không redesign Ticket Workspace.

| Tệp | Thay đổi S2 |
| --- | --- |
| `src/app/providers/antTheme.ts` | Đồng bộ `controlHeight: 36` cho `Button`, `Input`, `Select`, `DatePicker`, `Radio`; bổ sung `DatePicker: field`; cấu hình `Tag` (`defaultBg: palette.subtle`, `defaultColor: palette.muted`, `colorBorder: palette.divider`, `borderRadiusSM: 4`); cấu hình `Card` (`borderRadiusLG: 8`, `colorBorderSecondary: palette.divider`, `headerBg: 'transparent'`); cấu hình `Modal` (`borderRadiusLG: 8`, `contentBg/headerBg: palette.elevated`, `titleColor: palette.text`); đồng bộ `Radio` button solid checked (`buttonSolidCheckedColor/Bg/HoverBg/ActiveBg`). |
| `src/app/styles/base.css` | Bổ sung `:is(button, a).ant-btn:not(:disabled):focus-visible` để đạt đúng `--focus-width: 2px` và `--focus-offset: 2px` (thắng quy tắc `outline-offset: 1px` mặc định của AntD 5 mà không dùng `!important`); gom quy tắc hiển thị `.status-tag` (`vertical-align: middle`, `line-height: var(--line-height-compact)`, `max-inline-size: 100%`, `white-space: nowrap`; chỉ cho phép wrap ở `@media (max-width: 420px)`). |
| `src/shared/ui/StatusTag.tsx` | Bỏ inline `whiteSpace: 'normal'` đang ghi đè `.status-tag` (xử lý caveat #3 từ S1), bỏ khoảng trắng thừa trên class neutral. Giữ nguyên API (`tone`, `label`, `tooltip`). |
| `src/shared/ui/ActionModal.tsx` | Bỏ inline `borderRadius: 'var(--radius-base)'` thừa trên `<Button>` trong `DialogActions` để kế thừa `antTheme.ts`. |
| `src/features/ai-assistance/components/review/ReviewHintTag.tsx` | Đổi `<Tag color="warning|default">` sang `<StatusTag tone="warning|neutral" tooltip={hint.detail} />` (giữ nguyên hợp đồng model `triageDisplay.ts`, hỗ trợ focus/tooltip bàn phím). |
| `src/features/ai-assistance/components/review/AnalysisDecisionCard.tsx` | Ánh xạ `status.color` sang `<StatusTag>` semantic tones (`gold→warning`, `green→success`, `blue→info`, `red→danger`, mặc định `neutral`), giữ nguyên hợp đồng `suggestionDecision.ts`. |
| `src/features/ai-assistance/components/rag/RagEvidencePanel.tsx` | Đổi `<Tag color="green">Có nguồn</Tag>` sang `<StatusTag tone="success" label="Có nguồn" />`. |
| `src/features/ai-assistance/components/review/AgentReviewPanel.tsx` | Đổi `<Tag color="red">Gợi ý cũ</Tag>` sang `<StatusTag tone="danger" label="Gợi ý cũ" />`. |
| `src/features/ai-assistance/components/triage/RequesterAIPanel.tsx` | Đổi `<Tag color="processing">` và `<Tag color="success">` sang `<StatusTag tone="info">` / `<StatusTag tone="success">`. |
| `src/features/tickets/components/assignment/TicketTransferDialog.tsx` | Đổi `<Tag color="cyan">` sang `<StatusTag tone="info">`; bỏ `color="default"` trên `<Tag>` đội hiện tại để kế thừa token trung tính của `antTheme.ts`. |
| `src/features/knowledge/components/admin/ArticleLifecycleActions.tsx` | Bỏ inline `borderRadius: 6` thừa trên 2 `<Button>`. |
| `src/features/knowledge/components/editor/ArticleEditorForm.tsx` | Bỏ inline `borderRadius: 'var(--radius-base)'` thừa trên `<Button>` (giữ `minWidth: 120`). |
| `src/features/knowledge/pages/KnowledgeAdminPage.tsx` | Bỏ inline `borderRadius: 'var(--radius-base)'` thừa trên `<Button>`. |
| `src/features/tickets/components/attachments/AttachmentPicker.tsx` | Bỏ inline `borderRadius: 6` thừa trên `<Button>`. |
| `src/features/tickets/components/attachments/TicketAttachmentView.tsx` | Bỏ inline `borderRadius: 6` thừa trên `<Button>`. |
| `src/features/tickets/components/forms/CreateTicketForm.tsx` | Bỏ inline `borderRadius: 6` / `fontWeight: 500` thừa trên 2 `<Button>` (giữ `minWidth: 120`). |
| `src/features/tickets/components/queue/RequesterDashboard.tsx` | Bỏ inline `borderRadius: 6, fontWeight: 500` thừa trên `<Button>` lớn (giữ `flexShrink: 0`). |
| `src/features/tickets/components/workspace/TicketCommentComposer.tsx` | Bỏ inline `borderRadius: 6` / `'var(--radius-base)'` thừa trên `<Input.TextArea>` và 2 `<Button>` (không redesign layout workspace). |
| `src/app/providers/antTheme.test.tsx` | Mở rộng kiểm tra `Button`, `Input`, `Select`, `DatePicker`, `Radio`, `Tag`, `Card`, `Modal` tokens và tương phản `Radio.Button` solid / `Tag` mặc định ở light & dark. |
| `src/shared/ui/uiPrimitives.test.tsx` | Khẳng định `StatusTag` không gán inline `whiteSpace` và không để dư khoảng trắng trên class neutral. |

Không chỉnh sửa: `src/app/styles/tokens.css` (giữ 100% aliases), `src/app/pages/LandingPage.tsx`, `src/app/pages/landing/*`, các API adapter, logic phân quyền hay bố cục Ticket Workspace.

## So sánh Before vs After (Playwright Audit)

| Thành phần / Chỉ số | Before | After |
| --- | --- | --- |
| `Button` default height (`/login`, `/support-teams`, `/knowledge/manage`, `/reports`) | `34px` | **`36px`** (`r=6px`) — đồng bộ với `Input`, `Select`, `DatePicker`, `Radio` |
| `Button` large radius (`RequesterDashboard`) | `6px` (hardcoded) | **`8px`** (`--radius-lg` từ AntD theme) |
| `DatePicker` height (`/reports`) | `32px` | **`36px`** (`r=6px`) — thẳng hàng với `Select` |
| `Radio.Button` height (`/admin-panel`) | `32px` | **`36px`** (`r=6px 0 0 6px`) — thẳng hàng với `Input.Search` |
| `Tag` mặc định light (`NET`, `APP`, `vpn`, `mang`, `ssl`) | `rgb(251, 251, 251)` / `rgb(32, 36, 33)` | **`rgb(244, 248, 237)` / `rgb(73, 83, 76)`**, viền `rgb(212, 221, 211)` |
| `Tag` mặc định dark | `rgb(31, 35, 32)` / `rgb(240, 242, 238)` | **`rgb(34, 40, 36)` / `rgb(188, 196, 188)`**, viền `rgb(47, 56, 50)` |
| `StatusTag` wrap (`requester-1366-light` & toàn bộ 19 scenario) | S1 ghi nhận `• Đang xử lý` xuống 2 dòng | **`wrapped=0`** trên cả 19 scenario (desktop 1366 & mobile 390) |
| `Button:focus-visible` (`/login`) | `outline-offset: 1px` | **`outline: rgb(33, 102, 71) solid 2px`, `outline-offset: 2px`** |
| Tương phản WCAG AA (19 scenario) | 0 lỗi | **0 lỗi** (min `5.99:1` light, `6.86:1` dark) |
| Reduced motion (`/admin-panel` dark) | `--motion-fast/base: 0ms` | **`0ms / 0ms`, `transitionDuration: 0s`, `animationName: none`** |
| Cuộn ngang (19 scenario desktop/mobile) | `overflow=false` | **`overflow=false`** |

## Kết quả kiểm chứng (Node v22.24.0 portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm run lint` (`eslint . --max-warnings=0 && npm run arch:check`) | **PASS** | 0 lỗi, 0 cảnh báo; `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` | **PASS** | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` |
| Vitest liên quan (lượt 1: 17 file) | **PASS (158/158)** | `antTheme`, `ThemeModeProvider`, `MainLayout`, `uiPrimitives`, `ai-assistance`, `NewArticlePage`, `KnowledgeAdminPage`, `TicketWorkspacePage`, `AgentQueuePage`, `TeamManagementPage`, `AdminUsersPage`, `DepartmentsPage` |
| Vitest liên quan (lượt 2: 15 file) | **PASS (133/133)** | `TicketCommandPanel`, `CreateTicketPage`, `TicketTransferDialog`, `TicketDetailPage`, `TicketEditDialog`, `TicketAssignmentPanel`, `RequesterDashboard`, `RepublishAndVersions`, `ArticleLifecycleActions`, `KnowledgeDashboardCard`, `TicketAttachmentSection`, `SemanticResultList`, `TicketCommandView`, `TicketSlaSection`, `MarkdownPreview` |
| `npm run build` | **PASS** | Build trong 9,10s (`index-1yx8OtVh.js` 783,44 kB — cảnh báo chunk > 500 kB có sẵn từ baseline) |
| Playwright `s2-audit.mjs after` | **PASS (19/19)** | `contrastFails=0`, `wrapped=0`, `overflow=false`, focus `2px/2px`, reduced-motion `0ms/0s/none` |
| Playwright `e2e/responsive.spec.ts` | **PASS (35/35)** | Laptop/tablet/mobile light & dark, 0 console errors/warnings |
| Playwright `e2e/route-budget.spec.ts` | **PASS (4/4)** | Đạt toàn bộ ngưỡng JS decoded & request |
| Playwright `e2e/flows.spec.ts` | **PASS (39/39)** | Gồm login, RBAC, workspace commands, SLA, AI triage stale/decision, admin conflict |

## Lưu ý / Caveats (chuyển tiếp S3, ngoài phạm vi S2)

1. **Ticket Workspace Alert hẹp ở sidebar phải (`agent-ticket-tags-1366-light/dark.png`):** Khi `<Alert type="warning" action={<Button>Phân tích lại</Button>}>` nằm trong cột phải hẹp, phần nội dung cảnh báo bị ép hẹp theo chiều dọc. Đây là bố cục Ticket Workspace — thuộc S3, không sửa trong S2.
2. **Mock `before/` cho ticket endpoints & `/reports/*`:** Trong `before/measurements.json`, mock ban đầu thiếu `sla.evaluatedAt`/`isBreached` và dùng mảng `allowedActions` nên `requester-*`/`agent-*` hiện thông báo schema không hợp lệ (đã sửa trong `after/` để hiển thị đủ 3–11 `StatusTag` thật). Hai scenario `reports-1366-light/dark` trong script audit trả `501` nên ghi nhận 3 `consoleErrors` mạng giả lập (không phải lỗi runtime; `e2e/responsive.spec.ts`, `route-budget.spec.ts` và `flows.spec.ts` đều 0 lỗi console).
3. **Cảnh báo có sẵn từ S1/baseline:**
   - Vite cảnh báo chunk `index-1yx8OtVh.js` 783,44 kB > 500 kB (ngoài scope S2).
   - Không chèn inline `<script>` zero-FOUC do CSP `script-src 'self'`.
   - `src/app/pages/landing/landing.css:388` vẫn giữ literal `#e7f3e7` cho `.lp-mascot-plate` dark (ngoài scope S2).
   - Cột `SLA` trong bảng hàng đợi ở viewport 1366px vẫn cuộn ngang cục bộ bên trong bảng (trang ngoài không tràn ngang).
4. **Dừng sau S2:** Chưa chạy full toàn bộ 93 tệp Vitest (chỉ chạy 32 tệp/291 test chịu ảnh hưởng trực tiếp) và chưa chạy các suite E2E live/backend thật. Không thực hiện S3 hoặc thao tác Git.
