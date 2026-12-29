# P5B Preflight — Phân tích tĩnh nguyên nhân bundle & đồ thị import

- **Ngày:** 2026-12-23 (Asia/Bangkok)
- **Repo:** `ai-it-service-desk-web`
- **Nhánh / HEAD (chỉ đọc):** `p0-dev-integration` / `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- **Môi trường shell:** Node `v26.13.0` (chỉ chạy script đọc tĩnh; **chưa** chạy `build`, `Vitest`, `Playwright`, không chỉnh mã, không ghi Git). Node chuẩn khi đo chính thức ở lượt triển khai là `v22.24.0`.
- **Trạng thái:** Chỉ phân tích tĩnh đợt 1 (preflight), **chưa** triển khai P5B, **không** chạm P6/P7.
- **Model / Effort cấu hình:** `gemini-helium` / `high`

---

## 1. Tóm tắt kết luận

1. **Nguyên nhân chính của cảnh báo chunk lớn `index-D0_EqGjb.js` (783.376 B raw / 252.102 B gzip)** không phải do thiếu lazy-loading ở các trang nghiệp vụ (`tickets`, `knowledge`, `auth`, `users`, `support-teams`, `reports`, `LandingPage` đều đã tách chunk riêng), mà do **63 tệp nội bộ và 21 thành phần/helper Ant Design + 17 icon `@ant-design/icons` + `antd/locale/vi_VN` + `axios` + `@tanstack/react-query` bị kéo tĩnh vào entry** từ `src/main.tsx → App.tsx → AppProviders.tsx + AppRouter.tsx`.
2. **Thủ phạm lớn nhất có thể tách ngay trong phạm vi `src/app/router/`** là `src/app/router/AppRouter.tsx` đang import đồng bộ:
   - `MainLayout` (`Layout`, `Menu`, `Input`, `Button`, `Typography`, 13 icon, `ThemeSwitch` + `Dropdown` + 3 icon, và `ChangePasswordModal` kéo `Modal`, `Form`, `Input`, `Alert`, `App`);
   - `HomePage` (kéo tĩnh `RequesterDashboard` → `Card`, `Col`, `Row`, `Empty`, `Skeleton`, `Button`, `Typography`, `PlusOutlined`, `ticketCoreApi`/`ticketCommentApi`/`ticketQueries`, `TicketStatusTag` → `StatusTag` → `Tooltip`);
   - `WorkspaceAiPanels` (`Space`, `articleExcerpt`, `publishedSectionLink` kéo theo `knowledgePaths`, `knowledgeSearch`, `articleId`, `articleList`) và `CreateTicketAiPanel`.
   Tất cả bị tải ngay cả cho khách chưa đăng nhập trên `/` và `/login`.
3. **Bẫy ngân sách request (`e2e/route-budget.spec.ts`):**
   - `/login` đang ước tính sát trần **6 / 6 request JS (dư 0 request)** và `/` đang **7 / 8 request JS (dư 1 request)**.
   - Vì vậy, **tách thêm vendor chunk bằng `manualChunks` trong `vite.config.ts` (như tách `antd`, `icons`, `query`, `axios`) sẽ KHÔNG giảm tổng `decodedBodySize` trên `/` hay `/login` mà sẽ làm `/login` (và có thể `/`) VƯỢT trần số request JS.**
4. **Phát hiện ngoài JS budget:** `dist/assets/index-BSipDRfT.css` đã tăng từ **32,23 kB** (`baseline-before-d89bcabc`) / **44,05 kB** (`s0-independent-acceptance`) lên **156,07 kB** raw (**21,38 kB** gzip) do CSS toàn cục của S1–S6 (`tickets/styles.css` 62,6 kB, `landing.css` 37,9 kB, `layout.css` 30,3 kB, v.v.). `route-budget.spec.ts` chỉ đo `.js` nên không bắt được biến động CSS này.
5. **Độ mới của `dist/`:** `dist/index.html` được build lúc `2026-12-23 12:59:03 +07:00`, **trước** lần sửa `src/shared/brand/SupportFlowMascot.tsx` lúc `2026-12-23 13:24:31 +07:00` (bản sửa contract TS2339). Vì thế số liệu từ `dist/` hiện có là **bằng chứng preflight tham khảo**, cần build lại ở mốc ổn định sau P5A để khóa số đo trước sửa.

---

## 2. Cấu hình build và bằng chứng sẵn có

### 2.1. `vite.config.ts` (dòng 1–35)
- `base: process.env.RELEASE_ASSET_BASE || '/'`
- `plugins: [react()]`
- `resolve.alias`: `'@'` trỏ tới `./src`
- `build.rollupOptions.output.manualChunks`: chỉ tách `react`, `react-dom`, `react-router`, `react-router-dom`, `scheduler` vào chunk `react` (`react-SndBAfd_.js`: **235.177 B raw / 75.269 B gzip**).
- Chưa cấu hình `chunkSizeWarningLimit` (mặc định Vite 500 kB; kế hoạch P5B cấm tăng ngưỡng để ẩn cảnh báo) và chưa có visualizer/sourcemap.

### 2.2. Đối chiếu lịch sử build & `route-budget` sẵn có

| Mốc bằng chứng | Tệp log | Entry `index-*.js` | CSS `index-*.css` | Kết quả `route-budget.spec.ts` |
|---|---|---|---|---|
| Baseline trước `d89bcabc` | `docs/design/baseline-before-d89bcabc/build.txt`, `route-budget.txt` | `780,62 kB` (gz `250,95 kB`) | `32,23 kB` (gz `6,60 kB`) | **4/4 PASS** (không lưu số byte JSON đính kèm) |
| P0–P4 Round 2 | `docs/design/p0-p4-final-evidence-round2/build.log`, `route-budget.log` | `783,13 kB` (gz `252,46 kB`) | `44,04 kB` (gz `8,23 kB`) | **4/4 PASS** (không lưu JSON đính kèm) |
| S0 Independent Acceptance | `docs/design/s0-independent-acceptance-evidence-2026-12-23/build.log`, `e2e-route-budget.log`, `summary.json` | `783,13 kB` (gz `252,45 kB`) | `44,05 kB` (gz `8,23 kB`) | **4/4 PASS** (không lưu JSON đính kèm) |
| `dist/` hiện tại (`12:59:03`) | `dist/assets/*` (đọc tĩnh trực tiếp) | `783.376 B` (gz `252.102 B`) | `156.068 B` (gz `21.376 B`) | Chưa chạy lại ở preflight (bị cấm theo task) |

Lưu ý: Các lượt `route-budget` cũ đều PASS nhưng **không lưu tệp JSON attachment** (`route-budget`) vào `docs/design/`, nên preflight chưa thể đối chiếu số `decodedBodySize` / `transferSize` / `count` thực đo từ Chromium trước đây.

### 2.3. Tổng tài nguyên `dist/assets/` hiện tại
- **JS:** `1.861.985 B` raw (`616.504 B` gzip mức 9) trên **57 tệp**.
- **CSS:** `156.068 B` raw (`21.376 B` gzip mức 9) trên **1 tệp** (`index-BSipDRfT.css`). Trong đó 24 block `@font-face` chiếm `9.498 B` (6,1%), CSS không phải font chiếm `146.564 B` (93,9%).
- **Fonts:** `526.216 B` trên **48 tệp** `.woff`/`.woff2` (Be Vietnam Pro 400–700 + IBM Plex Mono 400–500).
- **Source maps (`.map`):** `0` tệp.

---

## 3. Đồ thị chunk hiện tại (`dist/assets/*.js`)

### 3.1. Các chunk lớn nhất (từ `dist/assets/`)

| Chunk | Raw (B) | Gzip (B) | Vai trò / nguồn chính |
|---|---:|---:|---|
| `index-D0_EqGjb.js` | 783.376 | 252.102 | Entry: `AppProviders`, `AppRouter`, `MainLayout`, `HomePage`, `RequesterDashboard`, `ChangePasswordModal`, `WorkspaceAiPanels`, `CreateTicketAiPanel`, 21 antd components/helpers, 17 icons, `antd/locale/vi_VN`, `axios`, `@tanstack/react-query` |
| `react-SndBAfd_.js` | 235.177 | 75.269 | `manualChunks`: `react`, `react-dom`, `react-router`, `react-router-dom`, `scheduler` |
| `MarkdownPreview-T3z7m6nJ.js` | 165.827 | 50.570 | Lazy chunk `react-markdown` + `remark-gfm` (chỉ dùng ở các trang Knowledge đọc/soạn) |
| `Table-MOmc2HN3.js` | 157.302 | 51.057 | Antd `Table` dùng chung cho danh sách ticket, hàng đợi, Knowledge Admin, Users, Departments, Support Teams, Reports |
| `index-BnEx7S2f.js` | 130.585 | 42.677 | Lazy chunk `ReportsPage` (`DatePicker.RangePicker`, `dayjs`, `Dropdown`, `reportsApi`) |
| `index-DuLgoOIW.js` | 77.424 | 25.652 | Shared `rc-select` + `rc-virtual-list` (Antd `Select`) |
| `LandingPage-B3PCDgUe.js` | 30.749 | 8.739 | Lazy chunk trang chủ khách |
| `useTicketAttachments-aNeoCy4l.js` | 26.109 | 9.675 | Shared attachment hook/UI (tickets) |
| `index-DIftOAWY.js` | 25.673 | 8.561 | Lazy chunk `ai-assistance` (`WorkspaceTriagePanel`, `WorkspaceRagPanel`, `RequesterDraftTriagePanel`) |
| `Pagination-gWsbOxTf.js` | 24.184 | 7.282 | Shared Antd `Pagination` |
| `ArticleDetailPage-gTFILctN.js` | 22.266 | 8.621 | Lazy page quản trị xem bài viết |
| `TicketErrorState-DVbGl-O7.js` | 22.151 | 7.496 | Shared ticket error/detail helpers |
| `TicketWorkspacePage-9cVxVcE-.js` | 18.395 | 6.705 | Lazy page workspace kỹ thuật viên |
| `index-CX4VY-FX.js` | 16.760 | 6.028 | Lazy chunk `TeamManagementPage` |
| `index-CUHpRB5o.js` | 12.018 | 4.156 | Shared `rc-checkbox` |
| `index-61NPtddJ.js` | 11.935 | 4.207 | Lazy chunk `AdminUsersPage` + `DepartmentsPage` |
| `index-hk8C9BYF.js` | 9.637 | 3.288 | Shared Antd helper chunk |
| `index-C-G5w4iK.js` | 5.618 | 2.196 | Shared Antd helper chunk (`tagPaddingHorizontal` / style token helper) |
| `index-FivITmKM.js` | 2.134 | 1.120 | Lazy chunk `KnowledgeDashboardCard` |

### 3.2. Closure tải tĩnh theo tuyến (ước tính từ static import graph của `dist/assets/*.js`)

> Lưu ý: Đây là **ước tính tĩnh** = `index-D0_EqGjb.js` + static closure của route chunk. Số `decodedBodySize` và `count` thực trên Chromium (gồm dynamic import con như AI panel khi mount) phải đo lại bằng `e2e/route-budget.spec.ts` sau P5A.

| Tuyến | Raw (B) | Gzip (B) | Request JS | Trần P5B (B / req) | Headroom |
|---|---:|---:|---:|---:|---|
| **`/`** | **1.052.199** | 338.010 | **7** | 1.100.000 / 8 | 47.801 B (95,7%) · **1 req** |
| **`/login`** | **1.024.451** | 330.419 | **6** | 1.100.000 / 6 | 75.549 B (93,1%) · **0 req** |
| `/register` | 1.023.337 | 329.963 | 6 | — | — |
| `/forgot-password` | 1.024.561 | 330.036 | 5 | — | — |
| **`/requester-dashboard/tickets`** | **1.291.775** | 416.828 | **8** | 1.350.000 / 11 | 58.225 B (95,7%) · **3 req** |
| **`/requester-dashboard/tickets/:id`** | **1.177.817** | 383.812 | **15** | 1.250.000 / 18 | 72.183 B (94,2%) · **3 req** |
| `/tickets/new` | 1.129.802 | 366.741 | 8 | — | (chưa tính lazy `CreateTicketAiPanel`) |
| `/agent-workspace` | 1.306.402 | 422.692 | 11 | — | — |
| `/agent-workspace/tickets/:id` | 1.208.625 | 395.502 | 20 | — | +2 req khi tải `index-DIftOAWY.js` AI (`1.235.052 B`, 22 req) |
| `/knowledge` | 1.133.481 | 365.904 | 9 | — | — |
| `/knowledge/:id` | 1.200.154 | 385.285 | 11 | — | — |
| `/knowledge/manage` | 1.322.156 | 429.462 | 17 | — | — |
| `/knowledge/manage/new` | 1.279.129 | 411.735 | 12 | — | — |
| `/knowledge/manage/:id` | 1.313.269 | 424.894 | 17 | — | — |
| `/knowledge/manage/:id/edit` | 1.298.095 | 419.826 | 17 | — | — |
| `/admin-panel` | 1.305.971 | 421.228 | 8 | — | — |
| `/departments` | 1.305.971 | 421.228 | 8 | — | — |
| `/support-teams` | 1.331.306 | 431.172 | 13 | — | — |
| `/reports` | 1.422.911 | 459.482 | 9 | — | — |

Ghi chú thêm: `src/app/router/AppRouter.tsx` và `src/features/*` **đã tách lazy tốt** cho toàn bộ trang nghiệp vụ và `MarkdownPreview` / `Table` / `DatePicker` đều **không** nằm trong entry.

---

## 4. Phân tích đồ thị import tĩnh từ `src/main.tsx` (63 tệp nội bộ eager)

| Nguồn import đồng bộ | Kéo theo vào `index-D0_EqGjb.js` | Ảnh hưởng |
|---|---|---|
| `src/app/router/AppRouter.tsx` → `MainLayout` (`src/app/layouts/MainLayout.tsx`) | `Layout`, `Menu`, `Input`, `Button`, `Typography`, 13 `@ant-design/icons`, `ThemeSwitch` (`Dropdown`, 3 icons), `ChangePasswordModal` (`Modal`, `Form`, `Input`, `Alert`, `App`) | Mọi khách ở `/`, `/login`, `/register`, `/forgot-password` phải tải cả shell sau đăng nhập và form đổi mật khẩu |
| `src/app/router/AppRouter.tsx` → `HomePage` (`src/app/pages/HomePage.tsx`) | `RequesterDashboard` (`Card`, `Col`, `Row`, `Empty`, `Skeleton`, `Button`, `Typography`, `PlusOutlined`), `TicketStatusTag` (`StatusTag` → `Tooltip`), `ticketCoreApi`, `ticketCommentApi`, `ticketQueries`, `useTicketQueries`, `ticketStatus`, `ticketId` | Kéo Antd layout/card/skeleton/empty và API ticket vào entry cho mọi tuyến |
| `src/app/router/AppRouter.tsx` → `WorkspaceAiPanels` (`src/app/compositions/WorkspaceAiPanels.tsx`) | `Space`, `articleExcerpt`, `publishedSectionLink` → `knowledgePaths`, `knowledgeSearch`, `articleId`, `articleList` | Nhỏ nhưng không cần thiết trên `/`, `/login` |
| `src/app/router/AppRouter.tsx` → `CreateTicketAiPanel` | Wrapper `lazy()` nhỏ + `ErrorBoundary` | Nhỏ nhưng chỉ dùng ở `/tickets/new` |
| `src/app/providers/AppProviders.tsx` + `antTheme.ts` | `ConfigProvider`, `App as AntApp`, `antd/locale/vi_VN`, `@ant-design/v5-patch-for-react-19`, `theme`, `@tanstack/react-query`, `ErrorBoundary` (`Button`, `Result`, `Space`), `AuthProvider` (`axios`) | Bắt buộc trên mọi tuyến (cần giữ vì theme, locale, query client, session) |
| `src/app/router/ProtectedRoute.tsx` | `Button`, `ErrorState` (`Alert`, `Button`), `PageLoader` (`Spin`) | Cần cho guard tuyến và fallback `Suspense` |
| `src/main.tsx` | 6 tệp `@fontsource/*/*.css` (Be Vietnam Pro 400–700, IBM Plex Mono 400–500) | Được đóng gói vào `index-BSipDRfT.css` + 48 tệp font `.woff`/`.woff2` (trình duyệt chỉ tải subset matching `unicode-range`) |

### Tình trạng dynamic import hiện có (`23` điểm `import(...)` trong `src/`)
- `src/features/auth/pages/lazyPages.ts`: `LoginPage`, `RegisterPage`, `ForgotPasswordPage`
- `src/features/knowledge/pages/lazyPages.ts`: 6 trang knowledge
- `src/features/tickets/pages/lazyPages.ts`: 5 trang tickets
- `src/app/router/AppRouter.tsx`: `AdminUsersPage`, `DepartmentsPage`, `TeamManagementPage`, `ReportsPage`
- `src/app/router/RootRoute.tsx`: `LandingPage`
- `src/app/pages/HomePage.tsx`: `KnowledgeDashboardCard`
- `src/app/compositions/CreateTicketAiPanel.tsx`: `RequesterDraftTriagePanel`
- `src/app/compositions/WorkspaceAiPanels.tsx`: `WorkspaceTriagePanel`, `WorkspaceRagPanel`

### Kiểm tra `RELEASE_ASSET_BASE`, `ErrorBoundary`, và `architecture.mjs`
- **`RELEASE_ASSET_BASE`:**
  - `vite.config.ts:6` dùng `base: process.env.RELEASE_ASSET_BASE || '/'`.
  - `src/shared/brand/SupportFlowMascot.tsx:10` dùng `import.meta.env.BASE_URL + 'supportflow-mascot.svg'` (đúng; cần kiểm chứng nếu truyền base thiếu dấu `/` cuối).
  - `index.html:9` dùng `<link rel="icon" type="image/svg+xml" sizes="any" href="/supportflow-favicon.svg" />`. Cần kiểm chứng trực tiếp tệp `dist/index.html` khi build với `RELEASE_ASSET_BASE=/subpath/` xem Vite 6 có rewrite đường dẫn favicon đúng không.
- **Fallback lỗi tải chunk:** `src/shared/ui/ErrorBoundary.tsx` nhận diện `Failed to fetch dynamically imported module`, `ChunkLoadError`, `Importing a module script failed` và hiện `"Ứng dụng vừa được cập nhật"` + nút `"Tải lại trang"`. Bên trong `MainLayout`, `<ErrorBoundary key={location.pathname}>` reset khi đổi tuyến. Ngoài `MainLayout` (bọc ở `AppProviders`), lỗi tải `LandingPage` / `LoginPage` / `MainLayout` vẫn hiện UI fallback và nút reload (không có nút quay lại).
- **Quy tắc kiến trúc (`tools/architecture.mjs`):** `src/app/router/AppRouter.tsx` hiện có 87 dòng (trần khuyến nghị 300), thư mục `src/app/router/` có 4 tệp nguồn không phải test (trần 8). Đổi import tĩnh sang `lazy()` trong `src/app/router/AppRouter.tsx` hoàn toàn hợp lệ với `arch:check` và `ESLint`.

---

## 5. Phân loại tệp nguồn CSS (ngoài phạm vi P5B, ghi nhận để minh bạch)

Tổng nguồn CSS được `@import` trong `src/app/styles.css` là **183.806 B** (minify thành `156.068 B` raw / `21.376 B` gzip):

| Tệp CSS | Dung lượng nguồn (B) | Dòng |
|---|---:|---:|
| `src/features/tickets/styles.css` | 62.613 | 2.386 |
| `src/app/pages/landing/landing.css` | 37.934 | 1.809 |
| `src/app/styles/layout.css` | 30.290 | 1.158 |
| `src/features/knowledge/styles.css` | 14.863 | 511 |
| `src/features/reports/styles.css` | 10.487 | 381 |
| `src/features/users/styles.css` | 9.131 | 328 |
| `src/features/support-teams/styles.css` | 8.628 | 323 |
| `src/app/styles/tokens.css` | 6.605 | 213 |
| `src/app/styles/base.css` | 2.292 | 107 |
| `src/shared/brand/brand.css` | 963 | 48 |

Ghi chú: Không đưa việc tách CSS vào phạm vi P5B hiện tại vì `src/app/styles.css` và `src/features/*/styles.css` nằm ngoài phạm vi ghi P5B (`vite.config.ts` + `src/app/router/*`).

---

## 6. Danh sách tệp và đề xuất phạm vi triển khai P5B

### 6.1. Tệp thuộc phạm vi ghi P5B được phép (`docs/design/P5-P7-PLAN.md`)
| Tệp | Hành động đề xuất ở đợt triển khai P5B | Lý do / Tác động kỳ vọng |
|---|---|---|
| `src/app/router/AppRouter.tsx` | **Ứng viên chính:** chuyển `MainLayout`, `HomePage`, `WorkspaceAiPanels`, `CreateTicketAiPanel` sang `lazy(() => import(...))` (dùng `<Suspense fallback={<PageLoader />}>` sẵn có). Cân nhắc giữ `ForbiddenPage` và `NotFoundPage` tĩnh vì rất nhỏ. | Loại Antd `Layout`/`Menu`/`Form`/`Modal`/`Card`/`Row`/`Col`/`Empty`/`Skeleton`/`Tooltip`, 13+1 icons và ticket/knowledge helpers khỏi entry chunk mà **không** tăng số request trên `/` và `/login`. Cần đo thật trên 4 tuyến `route-budget` (đặc biệt `/requester-dashboard/tickets` đang 8/11 và `:id` đang 15/18). |
| `vite.config.ts` | **Giữ nguyên** ở bước đầu (không tách thêm `manualChunks` khi chưa có bằng chứng giảm request/bytes). Chỉ cân nhắc thay đổi nếu phép đo sau bước trên vẫn thiếu headroom và không phá trần 6 req của `/login` hay 8 req của `/`. | Tách `antd`/`icons`/`query`/`axios` thành vendor chunk mới làm tăng số request JS trên `/login` (6/6 → >6) và có nguy cơ fail `route-budget.spec.ts`. |

### 6.2. Tệp chỉ đọc / không sửa trong P5B
- `e2e/route-budget.spec.ts`, `playwright.config.ts`, `e2e/session.spec.ts`, `e2e/flows.spec.ts` (giữ nguyên ngưỡng và assertions)
- `src/app/router/routeConfig.ts`, `src/app/router/ProtectedRoute.tsx`, `src/app/router/RootRoute.tsx` (không đổi URL, guard, public API)
- `src/features/*/index.ts` (không đổi public API feature)
- `src/app/providers/AppProviders.tsx`, `src/app/providers/antTheme.ts`, `src/app/layouts/MainLayout.tsx`, `src/app/pages/HomePage.tsx`, `src/app/styles.css`, `src/features/*/styles.css`, `index.html`, `src/shared/brand/SupportFlowMascot.tsx` (nằm ngoài phạm vi ghi P5B)

### 6.3. Phương án bị loại bỏ / hoãn ngoài phạm vi P5B
- **Loại bỏ `manualChunks` tách `antd` / `@ant-design/icons` / `axios` / `@tanstack/react-query`:** không giảm `decodedBodySize`, làm `/login` (6/6) vượt trần số request JS.
- **Loại bỏ tăng `chunkSizeWarningLimit`:** bị cấm theo P5B.
- **Hoãn (chỉ đề xuất nếu chủ dự án mở rộng phạm vi sau):**
  1. Tách `ChangePasswordModal` thành `lazy()` bên trong `MainLayout.tsx` (chỉ tải khi bấm nút "Đổi mật khẩu" → bỏ `Form`/`Modal`/`Alert` khỏi tải lần đầu sau đăng nhập).
  2. Tách CSS theo feature/route thay vì gộp toàn bộ 183,8 kB nguồn vào `src/app/styles.css` (giảm CSS từ ~156 kB trên `/`, `/login`).
  3. Chuyển các icon không dùng trong `MainLayout` hoặc thay `antd` nặng nếu thực đo sourcemap cho thấy chi phí lớn.

---

## 7. Giới hạn và rủi ro của bản preflight

1. **Không có source maps** trong `dist/assets/`, nên báo cáo chưa quy được số byte **chính xác từng thư viện** bên trong `index-D0_EqGjb.js` (cần build tạo sourcemap tạm ngoài repo hoặc visualizer ở lượt đo sau P5A).
2. **`dist/` hơi cũ so với source:** `dist/index.html` (`12:59:03`) cũ hơn `src/shared/brand/SupportFlowMascot.tsx` (`13:24:31`). Mặc dù sửa đổi đó chỉ thêm kiểu cho `import.meta.env.BASE_URL`, vẫn phải build mới sau khi P5A chốt trước khi đo.
3. **Không chạy build / Vitest / Playwright** trong đợt 1 theo đúng lệnh cấm (coordinator đang chạy full suite), nên số byte/request theo tuyến ở §3.2 là **ước tính từ đồ thị static import của `dist/`**, chưa phải số đo `PerformanceResourceTiming` trực tiếp từ Chromium.
4. **Rủi ro của phương án `lazy(MainLayout)` & `lazy(HomePage)`:**
   - Số request JS trên `/requester-dashboard/tickets` (8/11) và `/requester-dashboard/tickets/:id` (15/18) **có thể tăng thêm 1–3 request** vì Rollup tạo thêm chunk cho `MainLayout`, `RequesterDashboard` và phần code dùng chung giữa `RequesterDashboard` với `TicketListPage`. Nếu vượt 11 hoặc 18 request hoặc không giảm có ý nghĩa, phải **hoàn tác về mã cũ** và ghi nguyên nhân theo đúng tiêu chí P5B.
   - Đổi `MainLayout` sang `lazy()` cần kiểm tra thêm: deep link, reload, back/forward, chuyển trang giữa tuyến công khai và tuyến bảo vệ, và trạng thái lỗi tải chunk (`ErrorBoundary`).
   - Lưu ý khi kiểm thử: trong `dist/index.html`, `react-SndBAfd_.js` được `<link rel="modulepreload">`; kiểm tra xem Vite có thêm `modulepreload` không mong muốn sau khi tách `AppRouter`.
5. **Chênh lệch Node:** Shell preflight chạy `v26.13.0`; khi đo chính thức ở lượt triển khai phải dùng `v22.24.0` theo kế hoạch.
6. **Không sửa `SupportFlowMascot.tsx` hay `index.html`** trong P5B; chỉ ghi nhận kiểm chứng `RELEASE_ASSET_BASE` trên bản build tạm.
