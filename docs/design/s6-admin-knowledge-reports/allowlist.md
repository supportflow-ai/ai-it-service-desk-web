# Allowlist & Scope S6 — Quản trị đội/người dùng, Kho tri thức và Báo cáo

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_2cebb7f2e559` / `ctx_8f4561ef6205`  
**Model / Effort:** `gemini-helium` / `high` (khớp dispatch preamble)  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64`)  
**Cơ sở thẩm mỹ:** Mẫu Ticket Workspace `e685` (Soft UI Evolution × Futami S1) + token S1 + component chuẩn hóa S2 + ngôn ngữ biên tập S3.  
**Chính sách Git:** Không stage / commit / push / PR / thao tác ghi Git.

## Trong phạm vi (Allowlist)

### 1. Support Teams (`/support-teams` — Admin)
- `src/features/support-teams/styles.css` *(mới — token 3 lớp khoanh vùng `.st-page`, 0 literal hex)*
- `src/features/support-teams/pages/TeamManagementPage.tsx`
- `src/features/support-teams/components/SupportTeamCard.tsx`
- `src/features/support-teams/components/SupportTeamFormDialog.tsx`

### 2. Users & Departments (`/admin-panel`, `/departments` — Admin)
- `src/features/users/styles.css` *(mới — token 3 lớp khoanh vùng `.ua-page`, 0 literal hex)*
- `src/features/users/pages/AdminUsersPage.tsx`
- `src/features/users/components/AdminUsersToolbar.tsx`
- `src/features/users/components/AdminUserModals.tsx`
- `src/features/users/pages/DepartmentsPage.tsx`

### 3. Knowledge Base (`/knowledge`, `/knowledge/:id`, `/knowledge/manage`, `/knowledge/manage/new`, `/knowledge/manage/:id`, `/knowledge/manage/:id/edit`)
- `src/features/knowledge/styles.css` *(mở rộng thêm lớp khoanh vùng `.kb-page`, giữ nguyên toàn bộ `.kb-markdown`)*
- `src/features/knowledge/pages/KnowledgeAdminPage.tsx`
- `src/features/knowledge/components/admin/KnowledgeToolbar.tsx`
- `src/features/knowledge/components/admin/KnowledgeTable.tsx`
- `src/features/knowledge/components/admin/ArticleLifecycleActions.tsx`
- `src/features/knowledge/components/admin/ArticleVersionHistory.tsx`
- `src/features/knowledge/components/admin/RepublishArticleModal.tsx`
- `src/features/knowledge/pages/ArticleDetailPage.tsx`
- `src/features/knowledge/pages/NewArticlePage.tsx`
- `src/features/knowledge/pages/EditArticlePage.tsx`
- `src/features/knowledge/components/editor/ArticleDraftEditor.tsx`
- `src/features/knowledge/components/editor/ArticleEditorForm.tsx`
- `src/features/knowledge/components/editor/ArticlePreview.tsx`
- `src/features/knowledge/pages/KnowledgeSearchPage.tsx`
- `src/features/knowledge/pages/PublishedArticlePage.tsx`
- `src/features/knowledge/components/reader/ArticlePageHeader.tsx`
- `src/features/knowledge/components/reader/PublishedArticleCard.tsx`

### 4. Reports (`/reports` — Admin)
- `src/features/reports/styles.css` *(mới — token 3 lớp khoanh vùng `.rp-page`, 0 literal hex)*
- `src/features/reports/pages/ReportsPage.tsx`
- `src/features/reports/components/ReportSections.tsx`

### 5. Điểm nạp CSS tập trung (ngoại lệ kỹ thuật theo quy ước repo)
- `src/app/styles.css` *(chỉ thêm đúng 3 dòng `@import` cho `support-teams/styles.css`, `users/styles.css`, `reports/styles.css`, cùng quy ước với `tickets/styles.css` và `knowledge/styles.css`; bắt buộc vì `tools/architecture.mjs` từ chối `import '../styles.css'` trong tệp `.tsx`. Không sửa `tokens.css`, `base.css`, `layout.css` hay `landing.css`.)*

### 6. Bằng chứng kiểm chứng
- `docs/design/s6-admin-knowledge-reports/*`

## Ngoài phạm vi (Exclusions — giữ nguyên tuyệt đối)

- **Ticket Workspace sample** (`src/features/tickets/styles.css`, `src/features/tickets/pages/TicketWorkspacePage.tsx`, `docs/design/ticket-workspace-sample/*`)
- **Other ticket & AI screens** (`src/features/tickets/**`, `src/features/ai-assistance/**`, `src/app/compositions/**`)
- **Shell / Auth / Routing / Home Dashboard** (`src/app/layouts/**`, `src/app/router/**`, `src/app/pages/**`, `src/features/auth/**`)
- **Landing** (`src/app/pages/LandingPage*`, `src/app/pages/landing/**`)
- **Shared tokens & components** (`src/app/styles/**`, `src/app/providers/**`, `src/shared/**`)
- **Thành phần KB dùng chung với HomePage/AI** (`src/features/knowledge/components/admin/KnowledgeDashboardCard.tsx`, `src/features/knowledge/components/search/SemanticResultCard.tsx`, `SemanticResultList.tsx`, `SemanticNoMatch.tsx`, `RelevanceTag.tsx`)
- **Toàn bộ API / Contract / Model / Hook / Lib / Validation / Permissions** của cả 4 feature.
