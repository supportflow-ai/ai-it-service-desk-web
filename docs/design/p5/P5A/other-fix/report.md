# SupportFlow P5A — Nhóm sửa Other (5 tệp kiểm thử)

- **Ngày thực hiện:** 2026-12-23 (Asia/Bangkok)
- **Kho:** `ai-it-service-desk-web`
- **Node.js kiểm tra:** `v22.24.0` (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)
- **Nguồn log:** `docs/design/s7-final-integration/run-20261223-162942/results.json`, `vitest-summary.md`, `retry-summary.json`, `retry-{1,3,12,19,20}/vitest.log`
- **Phạm vi sở hữu (5 tệp):**
  1. `src/app/compositions/WorkspaceAiPanels.test.tsx`
  2. `src/app/pages/HomePage.test.tsx`
  3. `src/features/reports/pages/ReportsPage.test.tsx`
  4. `src/features/knowledge/pages/NewArticlePage.test.tsx`
  5. `src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx`
- **Ràng buộc đã giữ:** Không sửa mã ứng dụng, `tests/setup.ts`, cấu hình Vitest/ESLint, assertion hay timeout theo hướng nới lỏng; không bỏ/skip/retry assertion; không ghi Git; không chạy Vitest/Playwright để tránh tranh chấp với lượt validation của coordinator.

## 1. Tổng hợp phân loại root cause từ `results.json` và retry

Toàn bộ **5/5 ca** đều **PASS khi chạy riêng** (`exit=0` trong `retry-summary.json`), không có lỗi selector sai tên/vai trò, không có lỗi fixture hay lỗi logic sản phẩm trong phạm vi đã đọc.

| # | Tệp test | Ca lỗi | Full run (`--maxWorkers=2`) | Retry cô lập (`retry-summary.json`) | Phân loại root cause | Xử lý |
|---|---|---|---|---|---|---|
| 1 | `src/app/compositions/WorkspaceAiPanels.test.tsx` | `shows the evidence panel to Agent beside the triage panel` | FAIL `19358 ms` (DOM trống `<div class="ant-app" />`, hết `10000ms` ở `findByText`) | PASS `5441 ms` (`k=1`, `exit=0`) | **State/loading (`React.lazy` lạnh) + CPU contention.** `WorkspaceAiPanels` bọc hai panel bằng `Suspense fallback={null}` + `lazy(() => import('@/features/ai-assistance'))`. Ca đầu tiên (`Agent`) gánh toàn bộ chi phí nạp/transform barrel `@/features/ai-assistance` trong cửa sổ chờ `10s`; ca kế tiếp (`Admin`) chỉ mất `1100 ms`. | Đã sửa: thêm static preload `import '@/features/ai-assistance';` ở đầu tệp test để nạp module trong pha collection, ngoài timer của ca test. |
| 2 | `src/app/pages/HomePage.test.tsx` | `shows a requester the overview of their own tickets` | FAIL `7820 ms` (`findByRole('link', { name: othersPublished.title }, { timeout: 5000 })`) | PASS `4354 ms` (`k=3`, `exit=0`) | **State/loading (`React.lazy` lạnh + chuỗi query tuần tự) + CPU contention.** Ba ca đầu (Agent/Admin/Requester+Agent) redirect ngay sang `queue page`; ca thứ 4 là ca đầu tiên mount `RequesterDashboard`, kích hoạt đồng thời `lazy(() => import('@/features/knowledge'))` và chuỗi `GET /api/auth/me` → `enabled: status === 'authenticated'` → `GET /api/knowledge/articles/search`. | Đã sửa: thêm static preload `import '@/features/knowledge';` ở đầu tệp test để bỏ chi phí transform lạnh khỏi cửa sổ chờ `5s` của ca requester. |
| 3 | `src/features/reports/pages/ReportsPage.test.tsx` | `renders SLA, ticket distribution, and AI performance sections with export button` | FAIL `41584 ms` (`TestTimeoutError: 30000ms`, chồng thời gian với `ArticleLifecycleActions.test.tsx` `12338 ms`) | PASS `15069 ms` (`k=12`, `exit=0`) | **CPU contention + render nặng + quét DOM rộng.** Trang mount `DatePicker.RangePicker`, `Select`, `Dropdown`, 5 `<Table>` và 14 `Statistic` (riêng chạy cô lập đã mất `15.1s`). Test dùng `screen.findByText` nối tiếp và `screen.getByRole('button', { name: /Xuất CSV/ })` quét toàn bộ tài liệu chứa 5 bảng Ant Design. | Đã sửa: thu hẹp `getByRole('button', { name: /Xuất CSV/ })` vào `.rp-hero` và thu hẹp 3 `findByText` bất đồng bộ vào `.rp-sla-card`, `.rp-dist-card`, `.rp-ai-card` bằng `within(...)` và type narrowing `instanceof HTMLElement`. |
| 4 | `src/features/knowledge/pages/NewArticlePage.test.tsx` | `checks the fields like the backend before sending anything` | FAIL `33079 ms` (`TestTimeoutError: 30000ms`, chồng 100% thời gian với `CreateTicketPage.test.tsx` `130879 ms`) | PASS `17551 ms` (`k=19`, `exit=0`) | **CPU contention + render nặng + quét DOM toàn trang không cần thiết.** Ca đầu tiên chạy khi `CreateTicketPage.test.tsx` chiếm CPU song song. Dù worktree đã đổi sang `userEvent.setup()` + `actor.paste()`, mọi thao tác vẫn dùng `screen.findByLabelText`/`screen.findByRole`/`screen.findByText` trên toàn trang thay vì vùng `<form>` đã mount đồng bộ. | Đã sửa: `renderNew()` trả về `within(form)` (sau khi kiểm tra `instanceof HTMLFormElement`), chuyển `fill` và toàn bộ truy vấn bên trong editor sang `editor.getBy*`/`editor.findBy*`. Các thông báo/probe ngoài form (`Alert` 403, `opened`, `article list`) vẫn giữ `screen.findBy*`. |
| 5 | `src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx` | `shows the three newest Published articles, linked to the reader` | FAIL `1821 ms` (`Unable to find role="link" and name "Đổi mật khẩu email"`, DOM còn `ant-skeleton`) | PASS `1582 ms` (`k=20`, `exit=0`) | **State/loading tuần tự vượt timeout mặc định `1000ms` của RTL.** `AuthProvider` gọi `GET /api/auth/me`, sau đó `usePublishedArticles` (`enabled: status === 'authenticated'`) mới gọi `GET /api/knowledge/articles/search`. Không có lỗi selector, fixture hay lazy chunk; DOM chỉ đang ở trạng thái loading. | **Chưa sửa (chờ quyết định coordinator).** Theo ràng buộc không nới lỏng timeout trong task này, tệp được giữ nguyên. Cần coordinator duyệt phương án đồng bộ `{ timeout: 5000 }` cục bộ theo tiền lệ `src/app/pages/HomePage.test.tsx:41`. |

## 2. Chi tiết diff theo tệp

### `src/app/compositions/WorkspaceAiPanels.test.tsx`
- Thêm 1 dòng comment giải thích + `import '@/features/ai-assistance';` (`+2/-0`).
- Giữ nguyên `WorkspaceAiPanels` (`React.lazy` + `Suspense`), toàn bộ MSW handler, 4 ca test và các timeout hiện hữu (`10000ms`).
- Kiểm tra side effect: `src/features/ai-assistance/index.ts` chỉ gồm named re-export và `export type`.

### `src/app/pages/HomePage.test.tsx`
- Thêm 1 dòng comment giải thích + `import '@/features/knowledge';` (`+2/-0`).
- Giữ nguyên `HomePage` (`React.lazy` + `Suspense`), 4 ca test và timeout hiện hữu (`5000ms`).
- Kiểm tra side effect: `src/features/knowledge/index.ts` chỉ gồm named re-export và `export type`.

### `src/features/reports/pages/ReportsPage.test.tsx`
- Import thêm `within` từ `@testing-library/react`.
- Thu hẹp truy vấn:
  - `within(hero).getByRole('button', { name: /Xuất CSV/ })` trong `.rp-hero`
  - `within(slaCard).findByText('95.0%')` trong `.rp-sla-card`
  - `within(distCard).findByText('KTV Minh')` trong `.rp-dist-card`
  - `within(aiCard).findByText('Cao (High)')` trong `.rp-ai-card`
- Dùng kiểm tra `expect(el).toBeInstanceOf(HTMLElement)` + `if (el instanceof HTMLElement)` (không dùng `as` hay `!`).
- **Lưu ý giới hạn:** Riêng chi phí mount 5 `<Table>` + `DatePicker.RangePicker` + `Select` + `Dropdown` của Ant Design trong jsdom là nguyên nhân lớn làm ca cô lập vẫn mất `15069 ms`; cần lượt validation `--maxWorkers=2` để xác nhận biên an toàn dưới `30000ms`.

### `src/features/knowledge/pages/NewArticlePage.test.tsx`
- `renderNew()` lấy `container.querySelector('form')`, kiểm tra `expect(form).toBeInstanceOf(HTMLFormElement)` và trả về `within(form)`.
- `fill(editor, actor, label, text)` dùng `editor.getByLabelText(label)` thay vì `screen.findByLabelText(label)` (form và tab `Viết` mount đồng bộ).
- Mọi lookup `Lưu nháp`, `Hủy`, `Tags`, `Xem trước`, `Viết`, `Xem trước bài viết`, thông báo validation được thu hẹp vào `editor`.
- Giữ nguyên toàn bộ assertion (`sent`, `unloadPrevented`, `opened`, refusal `Alert` 403, preview XSS text, quay lại tab `Viết`).
- **Ghi chú ngoài phạm vi (không sửa):** `NewArticlePage.tsx` và `ArticleEditorForm.tsx` cùng gọi 3 lần `Form.useWatch` (`title`, `tags`, `content`), kết hợp `Input.TextArea autoSize` khiến bản chạy cô lập vẫn mất `17551 ms`.

### `src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx`
- Không có diff (`0` dòng thay đổi). Chờ coordinator xác nhận việc bổ sung `{ timeout: 5000 }` tại dòng 43 (khớp `HomePage.test.tsx:41`) hoặc tách hướng xử lý auth-gating riêng.

## 3. Kiểm tra tĩnh đã chạy

Chạy bằng Node.js `v22.24.0` portable tại gốc `ai-it-service-desk-web`:

```powershell
$node = 'C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe'
& $node node_modules/eslint/bin/eslint.js src/app/compositions/WorkspaceAiPanels.test.tsx src/app/pages/HomePage.test.tsx src/features/reports/pages/ReportsPage.test.tsx src/features/knowledge/pages/NewArticlePage.test.tsx src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx
git diff --check -- src/app/compositions/WorkspaceAiPanels.test.tsx src/app/pages/HomePage.test.tsx src/features/reports/pages/ReportsPage.test.tsx src/features/knowledge/pages/NewArticlePage.test.tsx src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx
```

- `ESLINT_EXIT=0` (không có error hay warning).
- `DIFF_CHECK_EXIT=0` (có warning chuyển đổi LF/CRLF sẵn có ở `ReportsPage.test.tsx`, không có lỗi whitespace).
- **Chưa chạy:** Vitest, Playwright, typecheck và build (để tránh xung đột với lượt validation do coordinator điều phối).

## 4. Lệnh retest đề xuất cho coordinator

```powershell
$node = 'C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe'

# Chạy nhóm 5 tệp với 1 worker
& $node node_modules/vitest/vitest.mjs run --maxWorkers=1 `
  src/app/compositions/WorkspaceAiPanels.test.tsx `
  src/app/pages/HomePage.test.tsx `
  src/features/reports/pages/ReportsPage.test.tsx `
  src/features/knowledge/pages/NewArticlePage.test.tsx `
  src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx

# Chạy nhóm 5 tệp với 2 worker (kiểm chứng contention)
& $node node_modules/vitest/vitest.mjs run --maxWorkers=2 `
  src/app/compositions/WorkspaceAiPanels.test.tsx `
  src/app/pages/HomePage.test.tsx `
  src/features/reports/pages/ReportsPage.test.tsx `
  src/features/knowledge/pages/NewArticlePage.test.tsx `
  src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx
```

## 5. Điểm cần lưu ý khi nghiệm thu

1. **Quyết định còn mở cho `KnowledgeDashboardCard.test.tsx:43`:** Vì giữ đúng lệnh không nới lỏng timeout, ca này vẫn có nguy cơ fail khi chuỗi `auth/me` → `knowledge/articles/search` vượt `1000ms` lúc cold start/tải nặng.
2. **Theo dõi biên thời gian `ReportsPage.test.tsx` và `NewArticlePage.test.tsx`:** Hai tệp này có thời gian render cô lập cao (`15.1s` và `17.6s` trước sửa) do Ant Design trong jsdom. Thu hẹp `within(...)` giúp giảm chi phí quét DOM nhưng có thể chưa đủ nếu 2 worker cùng chạy các tệp nặng như `CreateTicketPage.test.tsx` — cần đối chiếu số đo thực tế từ lượt validation của coordinator.
3. **Chưa chạy full suite / chưa nghiệm thu PASS:** Trạng thái hiện tại là đã chẩn đoán, sửa tối thiểu 4/5 tệp trong phạm vi được phép, pass ESLint + `git diff --check`, và chờ lượt chạy Vitest xác nhận.
