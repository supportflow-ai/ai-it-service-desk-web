# P5B — Kết quả triển khai lazy route imports (`src/app/router/AppRouter.tsx`)

- **Ngày:** 2026-12-23 (Asia/Bangkok)
- **Repo:** `ai-it-service-desk-web`
- **Nhánh / HEAD:** `p0-dev-integration` / `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- **Runtime thực thi:** Node.js portable `v22.24.0` (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)
- **Model / Effort cấu hình:** `gemini-helium` / `high`
- **Phạm vi mã nguồn đã sửa:** Chỉ `src/app/router/AppRouter.tsx`. Không sửa `vite.config.ts`, không thêm `manualChunks`, không sửa ngưỡng `e2e/route-budget.spec.ts`, không sửa `src/app/router/ProtectedRoute.test.tsx`, auth/API/roles hay tệp nguồn ngoài phạm vi. Không stage, commit hoặc push.
- **Trạng thái:** **ĐẠT** theo tiêu chí P5B (4/4 ngân sách không đổi và pass, JS tải ban đầu giảm đo được trên cả 4 tuyến, `lint`/`typecheck`/`unit`/`build`/`route-budget`/`flows`/`session`/`knowledge` và kiểm tra fallback lỗi tải chunk + `RELEASE_ASSET_BASE` đều đạt), kèm giới hạn về độ lớn giảm tải do ràng buộc phạm vi.

---

## 1. Thay đổi đã chốt (`src/app/router/AppRouter.tsx`)

1. Chuyển `HomePage`, `WorkspaceAiPanels` và `CreateTicketAiPanel` từ import đồng bộ sang `React.lazy(() => import(...))`.
2. Chuyển import 6 trang `@/features/knowledge` (`KnowledgeAdminPage`, `NewArticlePage`, `EditArticlePage`, `ArticleDetailPage`, `KnowledgeSearchPage`, `PublishedArticlePage`) sang dynamic import qua public barrel `@/features/knowledge`. Vì `features/knowledge/index.ts` đã export sẵn component `React.lazy`, mỗi wrapper trả `{ default: (props) => <Page {...props} /> }` (tránh lỗi React 19 khi `lazy()` resolve trực tiếp một `REACT_LAZY_TYPE`).
3. Bọc hai slot AI tùy chọn (`CreateTicketAiPanel` và `WorkspaceAiPanels`) bằng `<ErrorBoundary compact fallbackTitle="..."><Suspense fallback={null}>...</Suspense></ErrorBoundary>` để:
   - Không làm chớp `PageLoader` toàn trang khi tải panel AI phụ;
   - Nếu chunk của panel AI lỗi tải, form tạo phiếu và workspace kỹ thuật viên vẫn dùng bình thường thay vì sập toàn trang.
4. Giữ đồng bộ `MainLayout`, `@/features/tickets`, `ProtectedRoute`, `RootRoute`, `ForbiddenPage` và `NotFoundPage` để không phá trần số request JS của `route-budget.spec.ts`.

---

## 2. Bảng đối chiếu Trước / Sau (số đo thực Chromium + `dist/assets/` với Node `v22.24.0`)

| Chỉ số | Before (`run-before`) | After (`run-after`) | Chênh lệch | Trần P5B | Kết quả |
|---|---:|---:|---:|---|---|
| Entry `index-*.js` raw (B) | `783.376` | **`779.053`** | **`-4.323` B (-0,55%)** | Cảnh báo Vite > 500 kB (không tăng ngưỡng) | Giảm đo được |
| Entry `index-*.js` gzip mức 9 (B) | `252.092` | **`250.295`** | **`-1.797` B (-0,71%)** | — | Giảm đo được |
| `react-*.js` raw / gzip (B) | `235.177` / `75.269` | `235.177` / `75.269` | `0` | — | Không đổi |
| CSS `index-*.css` raw / gzip (B) | `156.068` / `21.376` | `156.068` / `21.376` | `0` | Ngoài phạm vi JS budget | Không đổi |
| Tổng tệp `.js` trong `dist/assets/` | `57` | `61` | `+4` chunk lazy | — | Không tăng request trên 4 tuyến |
| Tổng JS toàn app raw / gzip (B) | `1.861.985` / `616.419` | `1.866.483` / `618.928` | `+4.498` / `+2.509` | — | Overhead wrapper/chunk tách |
| **`/` decoded JS (B) / transfer (B) / req** | `1.052.199` / `341.068` / `7` | **`1.047.870` / `339.260` / `7`** | **`-4.329` / `-1.808` / `0`** | `≤ 1.100.000` B / `≤ 8` req | **PASS** |
| **`/login` decoded JS (B) / transfer (B) / req** | `1.024.451` / `332.690` / `6` | **`1.020.127` / `330.893` / `6`** | **`-4.324` / `-1.797` / `0`** | `≤ 1.100.000` B / `≤ 6` req | **PASS** |
| **`/requester-dashboard/tickets` decoded JS / transfer / req** | `1.291.775` / `419.824` / `8` | **`1.287.468` / `418.051` / `8`** | **`-4.307` / `-1.773` / `0`** | `≤ 1.350.000` B / `≤ 11` req | **PASS** |
| **`/requester-dashboard/tickets/:id` decoded JS / transfer / req** | `1.177.817` / `389.385` / `15` | **`1.173.482` / `387.587` / `15`** | **`-4.335` / `-1.798` / `0`** | `≤ 1.250.000` B / `≤ 18` req | **PASS** |

*4 chunk mới tách khỏi entry (tổng raw `8.410` B, chỉ tải khi vào tuyến tương ứng):*
- `articleExcerpt-vJA8w07b.js` (`5.211` B raw / `2.236` B gz)
- `WorkspaceAiPanels-YzRtkiNm.js` (`1.439` B raw / `780` B gz)
- `CreateTicketAiPanel-Bus0H5q3.js` (`947` B raw / `553` B gz)
- `HomePage-BO82p2-o.js` (`813` B raw / `503` B gz)

---

## 3. Các phương án đã thử nghiệm và lý do loại bỏ (đều lưu bằng chứng đầy đủ)

| Thư mục bằng chứng | Phương án | Entry raw / gz (B) | `jsCount` | `route-budget` (req thực / trần) | Lý do loại / giữ |
|---|---|---:|---:|---|---|
| `run-after-c1-all4/` | Lazy cả `MainLayout`, `HomePage`, `WorkspaceAiPanels`, `CreateTicketAiPanel` | `666.771` / `216.852` (`-116.605` B) | `79` (`+22`) | **0/4 PASS**: `/` `13/8`, `/login` `11/6`, `tickets` `25/11`, `:id` `32/18` | Loại: Rollup tách Antd `Form`/`Input`/`Button`/`Modal` dùng chung giữa `MainLayout` và `LoginPage` thành 22 micro-chunk làm nổ số request JS. |
| `run-after-c2-no-layout/` | Giữ `MainLayout` tĩnh; lazy `HomePage`, `WorkspaceAiPanels`, `CreateTicketAiPanel` | `780.867` / `251.225` (`-2.509` B) | `62` (`+5`) | 4/4 PASS (`7/8`, `6/6`, `8/11`, `15/18`) | Thay bằng phương án 5 giảm sâu hơn mà không tăng request. |
| `run-after-c3-lazy-barrels/` | Giữ `MainLayout` tĩnh; lazy `HomePage`, AI panels, `@/features/tickets` và `@/features/knowledge` (không bọc function) | `711.130` / `229.911` (`-72.246` B) | `67` (`+10`) | **2/4 PASS** (`/` `979.947` B/`7` req, `/login` `952.208` B/`6` req); 2 tuyến ticket lỗi hiển thị | Loại: lỗi React 19 khi `lazy()` bọc chồng lên component đã là `React.lazy` trong barrel feature. |
| `run-after-c4-lazy-barrels-wrapped/` | Giống C3 nhưng bọc function component đúng chuẩn | `712.078` / `230.073` (`-71.298` B) | `67` (`+10`) | **2/4 PASS** (`/` `980.895`/`7`, `/login` `953.156`/`6`); `tickets` `14/11`, `:id` `21/18` | Loại: dynamic import barrel `@/features/tickets` buộc mọi tuyến ticket tải kèm `RequesterDashboard` (`15.832` B) + chunk Antd `47.428` B + helper, đẩy request vượt trần. |
| **`run-after/` (đã chốt)** | Giữ `MainLayout` và `@/features/tickets` tĩnh; lazy `HomePage`, AI panels và `@/features/knowledge` (bọc function) | **`779.053` / `250.295` (`-4.323` B)** | **`61` (`+4`)** | **4/4 PASS** (`7/8`, `6/6`, `8/11`, `15/18`) | **Giữ:** giảm đo được trên cả 4 tuyến, 0 request tăng thêm, 100% pass. |

---

## 4. Kết quả kiểm chứng sau sửa (`run-after/`, Node `v22.24.0`)

| Lệnh / Bộ kiểm thử | Exit | Thời lượng | Ghi chú / Bằng chứng |
|---|---:|---:|---|
| `npm run lint` (`eslint --max-warnings=0` + `arch:check`) | `0` | `8.448 ms` | `run-after/lint.{stdout,stderr}.log`, `.meta.json` |
| `npm run typecheck` (`tsc -b`, test, contracts) | `0` | `17.707 ms` | `run-after/typecheck.{stdout,stderr}.log`, `.meta.json` |
| Vitest `src/app/router/ProtectedRoute.test.tsx` | `0` | `5.418 ms` | **3/3 passed** — `run-after/unit-route.{stdout,stderr}.log`, `.meta.json` |
| `npm run build` | `0` | `15.516 ms` | `run-after/build.{stdout,stderr}.log`, `.meta.json`, `dist-stats.json` |
| Playwright `e2e/route-budget.spec.ts` (`--workers=1`) | `0` | `8.296 ms` | **4/4 passed** — `run-after/route-budget.{stdout,stderr}.log`, `.playwright.json` |
| Playwright `e2e/flows.spec.ts` + `e2e/session.spec.ts` (`--workers=2`) | `0` | `30.276 ms` | **47/47 passed** — `run-after/flows-session.{stdout,stderr}.log`, `.playwright.json` |
| Playwright `e2e/knowledge.spec.ts` + `e2e/knowledge-reader.spec.ts` (`--workers=2`) | `0` | `11.815 ms` | **9/9 passed** — `run-after/knowledge-e2e.{stdout,stderr}.log`, `.playwright.json` |
| Kiểm tra bổ sung (`deep link`, `reload`, `back/forward`, lỗi tải chunk) | `0` | `8.528 ms` | **8/8 passed**, `pageErrors: []` — `run-after/extra-route-checks.json` |
| Build tạm `RELEASE_ASSET_BASE=/supportflow/` (`--outDir` scratch) | `0` | `8.564 ms` | `index.html` có prefix `/supportflow/` cho JS, modulepreload, CSS, favicon; `SupportFlowMascot-*.js` dùng `src:"/supportflow/supportflow-mascot.svg"` — `run-after/release-asset-base-check.json` |

Chi tiết kiểm tra lỗi tải chunk (`extra-route-checks.json`):
- Chặn `**/assets/HomePage-*.js` trên `/`: `ErrorBoundary` hiện `"Ứng dụng vừa được cập nhật"` + nút `"Tải lại trang"`.
- Chặn `**/assets/CreateTicketAiPanel-*.js` trên `/tickets/new`: `ErrorBoundary` gọn hiện `"Ứng dụng vừa được cập nhật"`, form tạo phiếu vẫn hiển thị và dùng được (`formUsable: true`).
- Chặn `**/assets/WorkspaceAiPanels-*.js` trên `/agent-workspace/tickets/:id`: tiêu đề phiếu vẫn hiển thị, `ErrorBoundary` gọn hiện `"Ứng dụng vừa được cập nhật"`.
- Điều hướng `/` → `/knowledge` (cumulative `12` req, `1.137.429` B) → Back `/` → Forward `/knowledge` hoạt động ổn định, `pageErrors: []`.

---

## 5. Giới hạn và đề xuất hướng xử lý lớn hơn (ngoài phạm vi P5B hiện tại)

1. **Cảnh báo Vite `> 500 kB` vẫn còn (`779,05 kB` raw / `250,61 kB` gz):** Chỉ sửa `src/app/router/AppRouter.tsx` không thể đưa entry xuống dưới 500 kB hoặc tách `RequesterDashboard` (`15,8 kB`) + Antd `Card`/`Row`/`Col`/`Empty` (`47,4 kB`) khỏi entry mà không vượt trần request JS của `route-budget.spec.ts`.
   - Nguyên nhân gốc: (a) `src/features/tickets/index.ts` gộp cả trang `lazy()` lẫn component `RequesterDashboard`; (b) `MainLayout` nhập `Form`/`Modal`/`Input`/`Alert` qua `ChangePasswordModal` (tĩnh) và dùng chung với `LoginPage`.
   - Hướng cải thiện lớn hơn nếu chủ dự án duyệt mở rộng phạm vi sau: tách `ChangePasswordModal` thành `lazy()` bên trong `MainLayout.tsx`; cân nhắc tách entry public cho trang và component nghiệp vụ (không phá boundary `arch:check`), đồng thời xem xét lại có giữ nguyên trần request HTTP/1.1 hay chuyển đo theo transfer/HTTP/2.
2. **CSS không nằm trong `route-budget.spec.ts`:** `index-BSipDRfT.css` hiện là `156.068` B raw / `21.376` B gz (chứa CSS của tất cả feature). Việc tách CSS nằm ngoài phạm vi P5B.
3. **E2E dùng fixture loopback:** Toàn bộ số đo `route-budget`, `flows`, `session`, `knowledge` và kiểm tra lỗi tải chunk chạy trên `vite preview` với API giả; không thay thế nghiệm thu stack thật.
4. **Chưa chạy full Vitest toàn repo hoặc full E2E toàn bộ specs:** Theo phạm vi P5B, đã chạy `ProtectedRoute.test.tsx`, `route-budget`, `flows`, `session`, `knowledge`, `knowledge-reader` và bộ kiểm tra bổ sung.
