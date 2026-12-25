# Bằng chứng triển khai S6 — Quản trị đội/người dùng, Kho tri thức và Báo cáo

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_2cebb7f2e559` / `ctx_8f4561ef6205`  
**Model / Effort:** `gemini-helium` / `high` (đã xác minh theo cấu hình phiên và preamble)  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64`)  
**Cơ sở thiết kế:** Mẫu Ticket Workspace `e685` đã duyệt (Soft UI Evolution × Futami S1) + token S1 + component chuẩn hóa S2 + ngôn ngữ biên tập S3.  
**Chính sách Git:** Không stage / commit / push / PR / thao tác ghi Git. Baseline lưu tại [`baseline-git.txt`](baseline-git.txt); allowlist tại [`allowlist.md`](allowlist.md).

## 1. Phạm vi S6 đã thực hiện

Áp dụng kiến trúc token 3 lớp khoanh vùng theo feature (**0 literal hex mới**, toàn bộ màu và bề mặt dẫn xuất từ token S1 bằng `color-mix()`), thang bo góc phân cấp (`20px` sheet, `22px 14px 20px 12px` hero hữu cơ bất đối xứng, `15px 22px 13px 20px` dải AI Performance vàng ấm, `16px` panel, `12px` dải công cụ/KPI âm tông, `10px` điều khiển, `8px` tag mềm), bảng mềm không kẻ dọc gắt, `prefers-reduced-motion: reduce` và `focus-visible` 2px/2px.

| Phân hệ / Route | Tệp đã tạo / sửa | Thay đổi chính |
| --- | --- | --- |
| **Support Teams** (`/support-teams`) | `src/features/support-teams/styles.css` *(mới)*, `TeamManagementPage.tsx`, `SupportTeamCard.tsx` | Hero hữu cơ có gạch đầu dòng xanh Futami, callout thông tin không viền, card đội mềm, mã code pill không viền, bảng thành viên mềm, dải thêm thành viên âm tông `.st-add-member`, sửa tương phản `.ant-table-placeholder`. |
| **Users & Departments** (`/admin-panel`, `/departments`) | `src/features/users/styles.css` *(mới)*, `AdminUsersPage.tsx`, `AdminUsersToolbar.tsx`, `AdminUserModals.tsx`, `DepartmentsPage.tsx` | Hero hữu cơ, sheet bảng mềm `.ua-sheet`, thanh tìm kiếm & lọc vai trò âm tông `.ua-toolbar`, badge mã phòng ban `.ua-code-pill`, modal portal khoanh vùng `.ua-modal`. |
| **Knowledge Base** (`/knowledge`, `/knowledge/:id`, `/knowledge/manage`, `/knowledge/manage/new`, `/knowledge/manage/:id`, `/knowledge/manage/:id/edit`) | `src/features/knowledge/styles.css` *(mở rộng `.kb-page`, giữ nguyên `.kb-markdown`)*, `KnowledgeAdminPage.tsx`, `KnowledgeToolbar.tsx`, `KnowledgeSearchPage.tsx`, `PublishedArticleCard.tsx`, `PublishedArticlePage.tsx`, `ArticleDetailPage.tsx`, `NewArticlePage.tsx`, `EditArticlePage.tsx`, `ArticlePageHeader.tsx`, `ArticleDraftEditor.tsx`, `ArticlePreview.tsx`, `ArticleVersionHistory.tsx`, `RepublishArticleModal.tsx` | Hero tìm kiếm/quản trị hữu cơ, thanh tab trạng thái dạng pill trong dải âm tông `.kb-toolbar-band`, card kết quả mềm có hover dịu, trang đọc chuẩn `72ch`, dải CTA hỗ trợ cuối bài không viền `.kb-help-band`, accordion lịch sử phiên bản mềm `.kb-versions`, modal tái xuất bản `.kb-modal`. |
| **Reports** (`/reports`) | `src/features/reports/styles.css` *(mới)*, `ReportsPage.tsx`, `ReportSections.tsx` | Hero hữu cơ, dải lọc ngày/đội âm tông `.rp-filter-bar`, 8 ô KPI SLA âm tông (`.rp-kpi--breached` ánh đỏ dịu khi có vi phạm), bảng phân bổ trong vùng `.rp-subtable`, dải **Hiệu quả AI (HITL)** nền chuyển sắc vàng ấm Futami bất đối xứng (`.rp-ai-card`) đồng bộ với thẻ gợi ý AI của Ticket Workspace. |
| **Điểm nạp CSS** *(ngoại lệ kỹ thuật theo quy ước repo)* | `src/app/styles.css` | Chỉ thêm đúng 3 dòng `@import` cho `support-teams/styles.css`, `users/styles.css`, `reports/styles.css` vì `tools/architecture.mjs` từ chối import `.css` trực tiếp từ `.tsx`. |

**Không chỉnh sửa / giữ nguyên tuyệt đối:** API, contract, model, hook, lib, validation, phân quyền, Ticket Workspace sample, các màn ticket/AI khác, shell/auth/routing/HomePage, Landing, `tokens.css`, `antTheme.ts`, `base.css`, `layout.css`, `src/shared/*`, `KnowledgeDashboardCard.tsx` và `SemanticResultCard.tsx`.

## 2. Lỗi thật phát hiện và đã khắc phục trong S6

1. **Tương phản nút `Tìm kiếm` ở `/knowledge` (phát hiện qua ảnh `after/kb-search-1440-light.png`):** Selector `.kb-page .ant-btn-default:not(:disabled)` vô tình đè nền trắng lên nút `Input.Search enterButton` (chữ trắng trên nền trắng, ratio `1.01` sáng / `1.12` tối). Đã thu hẹp selector ở cả 4 stylesheet thành `.ant-btn-default:not(.ant-btn-primary):not(.ant-btn-variant-solid):not(.ant-btn-dangerous):not(:disabled)`.
2. **Tương phản trạng thái bảng rỗng `Đội chưa có thành viên.` (phát hiện từ baseline `before/`):** Ant Design mặc định đặt màu placeholder `rgba(..., 0.25)` (`1.68:1` sáng / `2.15:1` tối). Đã đặt `.ant-table-wrapper .ant-table-placeholder` và `.ant-empty-description` về `var(--text-subtle)` trong cả 4 stylesheet, nâng tương phản toàn bộ 35 scenario lên **0 lỗi**.
3. **Mock DTO trong `audit-s6.mjs`:** Đã bổ sung `totalPages` cho `/knowledge/articles*` và `publishedById` cho `/versions` để ảnh chụp & kiểm chứng tương phản bao phủ đầy đủ bảng, thẻ bài viết và lịch sử phiên bản thật.

## 3. Kết quả kiểm chứng (Node `v22.24.0` portable)

| Cổng kiểm tra | Kết quả | Chi tiết |
| --- | --- | --- |
| Kiểm tra raw hex trong 4 stylesheet S6 | **PASS (0)** | Không có mã màu hex cứng nào |
| `npm run lint` (`eslint . --max-warnings=0`) | **PASS** | 0 lỗi, 0 cảnh báo |
| `npm run arch:check` | **PASS** | `Architecture boundaries and dependency graph: PASS` |
| `tsc -b` & `tsc -p tsconfig.test.json` | **PASS (exit 0)** | Toàn bộ mã ứng dụng và test pass |
| `tsc -p tests/contracts/tsconfig.json` | **Lỗi nền ngoài phạm vi S6** | `src/shared/brand/SupportFlowMascot.tsx(10,27): TS2339 Property 'env' does not exist on type 'ImportMeta'` (có sẵn từ `12/22/2026`, do `AuthShell.tsx` / `shared/brand` nằm ngoài allowlist S6 và `tests/contracts/tsconfig.json` đặt `types: []`) |
| Vitest ảnh hưởng trực tiếp (29 tệp) | **PASS (177/177)** | Lượt đầu 28/29 file (176/177); 1 test `TeamManagementPage.test.tsx > removes a member after confirmation` timeout 30s do chạy song song với `tsc`/`eslint`/`build`, chạy lại riêng **PASS 7/7** |
| `npm run build` | **PASS** | Build trong `13.96s`; còn cảnh báo chunk sẵn có `index-D0_EqGjb.js` (`783.38 kB > 500 kB`) |
| Playwright `audit-s6.mjs after` (35 scenario) | **PASS** | `overflows: 0`, `contrastFails: 0` (before: `5`), `consoleErrs: 0`, `lightMin: 5.98`, `darkMin: 6.42`; role guard `/reports` (Requester) và `/admin-panel` (Agent) đều về `/403`; `reducedMotion` (`0ms / 0ms`, `0s`, `none`) PASS; focus ring `rgb(33, 102, 71) solid 2px` offset `2px` PASS |
| Playwright E2E (5 suite, cổng tách biệt `4187`) | **PASS (51/51)** | `support-teams.spec.ts` (3), `knowledge.spec.ts` (4), `knowledge-reader.spec.ts` (5), `responsive.spec.ts` (35), `route-budget.spec.ts` (4). Lượt đầu có 4 lỗi trace `ENOENT` trên Windows khi chạy song song 2 worker; chạy lại riêng với `outputDir` tách biệt & `workers: 1` PASS 4/4 |

## 4. Bằng chứng đối chiếu & Caveats

- **Ảnh trước / sau:** [`before/`](before/) và [`after/`](after/) (32 ảnh PNG phủ 360/390/768/1024/1366/1440/1920, sáng/tối, modal tạo đội, tab lịch sử phiên bản).
- **Số liệu đo kiểm:** [`measurements-before.json`](measurements-before.json) và [`measurements-after.json`](measurements-after.json).
- **Script kiểm chứng tái lập:** [`audit-s6.mjs`](audit-s6.mjs), [`playwright.s6.config.ts`](playwright.s6.config.ts) (dùng cổng `4187` và `outputDir` riêng để tránh xung đột với cổng `4173` đang chạy sẵn).
- **Caveats ngoài phạm vi S6:**
  1. `tsc -p tests/contracts/tsconfig.json` lỗi ở `src/shared/brand/SupportFlowMascot.tsx(10,27)` — cần xử lý trong gói `shared/brand` / `contracts`.
  2. Trong kiểm chứng riêng `ActionModal` (`SupportTeamFormDialog`), focus ring PASS (`2px solid rgb(33, 102, 71)`, offset `2px`), nhưng nhấn `Escape` ngay sau khi mở modal chưa đóng `[role="dialog"]` trong vòng 3 giây (`closed: false`). Không sửa `src/shared/ui/ActionModal.tsx` vì nằm ngoài allowlist S6.
  3. So sánh `git status --short` với `baseline-git.txt` ghi nhận một số thay đổi song song của luồng khác ngoài S6 (`ForbiddenPage.tsx`, `NotFoundPage.tsx`, `ProtectedRoute.tsx`, `RagFallbackNotice.tsx`, `AuthForm.tsx`, `AuthShell.tsx`, `TicketHeader.tsx`, `TicketMetadata.tsx`, `TicketTable.tsx`), **0 tệp chồng lấn** với allowlist S6.
  4. Cổng `4173` đang được tiến trình `vite preview` (PID `16624`) sử dụng sẵn nên E2E S6 chạy tách biệt trên cổng `4187`.
  5. Cảnh báo Vite chunk `index-*.js > 500 kB` là cảnh báo sẵn có từ baseline.
