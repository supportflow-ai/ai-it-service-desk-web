# SupportFlow P5A (Đợt 1) — Báo cáo chẩn đoán preflight từ log S7

- **Ngày lập:** 2026-12-23 (Asia/Bangkok)
- **Kho:** `ai-it-service-desk-web`
- **Commit HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- **Node theo `run.txt`:** `v22.24.0` (đường dẫn portable ghi trong `docs/design/s7-final-integration/review.md`: `C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)
- **Lệnh S7 đang chạy:** `vitest run --maxWorkers=2 --reporter=verbose --reporter=json` (`PID=37532`)
- **Nguồn log:** `docs/design/s7-final-integration/run-20261223-162942/vitest.log`, `run.txt`, `stderr.log`
- **Mốc ảnh chụp log (đọc an toàn FileShare.ReadWrite):** `2026-12-23T16:42:42.6584568+07:00` — `38319` byte, `455` dòng, `stderr.log` = `0` byte.
- **Tiến độ tại mốc ảnh chụp:** `17/93` tệp test đã xuất hiện kết quả (`91` tệp dưới `src/`, `2` tệp dưới `tests/`); `144` ca đạt, `6` ca lỗi. Chưa có `results.json` và mã thoát thật vì suite đang chạy.
- **Phạm vi thực hiện:** Chỉ đọc log, mã nguồn/test hiện có và ghi báo cáo tại `docs/design/p5/P5A/preflight/diagnostic-report.md`. Không sửa source/test/config, không ghi Git, không chạy Vitest/Playwright/build, không chạm P6/P7.

## 1. Bối cảnh cấu hình & trạng thái worktree

Theo `vitest.config.ts`:
- `environment: 'jsdom'`
- `setupFiles: ['./tests/setup.ts']` (bọc MSW `onUnhandledRequest: 'error'`, mock `navigator.locks`, `MemoryStorage`, `matchMedia`, và override `window.getComputedStyle = (element) => getComputedStyle(element)`)
- `testTimeout: 30000`
- `pool: 'forks'`, `maxWorkers: 2`

Theo `tests/render.tsx`:
- `createTestWrapper()` tạo `QueryClient` mới (`retry: false, gcTime: 0`), `ConfigProvider` với `theme={{ token: { motion: false } }}`, `AntApp`, `AuthProvider`.

Trạng thái `git status --short` tại thời điểm kiểm tra có `110` dòng thay đổi sẵn có. Riêng nhóm tệp liên quan 6 ca lỗi:
- **Modified (10 tệp):**
  - `src/features/auth/components/AuthForm.tsx`
  - `src/features/auth/pages/ForgotPasswordPage.tsx`
  - `src/features/auth/pages/RegisterPage.tsx`
  - `src/features/knowledge/components/admin/KnowledgeDashboardCard.tsx`
  - `src/features/knowledge/components/editor/ArticleEditorForm.tsx`
  - `src/features/knowledge/pages/NewArticlePage.test.tsx`
  - `src/features/knowledge/pages/NewArticlePage.tsx`
  - `src/features/support-teams/components/SupportTeamCard.tsx`
  - `src/features/support-teams/pages/TeamManagementPage.test.tsx`
  - `src/features/support-teams/pages/TeamManagementPage.tsx`
- **Untracked (1 tệp):**
  - `src/features/auth/components/AuthShell.tsx`

Phân loại tổng quan `6` ca lỗi đã xuất hiện trong `vitest.log`:
- **5 ca timeout toàn bộ test (`30000ms`):** thuộc nhóm bài test tương tác form/table/Popconfirm nặng của Ant Design 5 trong jsdom khi chạy song song `--maxWorkers=2`.
- **1 ca sai thời điểm chờ `findByRole` (mặc định `1000ms`):** `KnowledgeDashboardCard.test.tsx`, DOM tại lúc fail vẫn đang hiển thị `ant-skeleton`.

Chưa phát hiện lỗi nạp module, lỗi assertion sai giá trị nghiệp vụ, lỗi unhandled MSW request hay lỗi `stderr.log` trong phạm vi ảnh chụp.

## 2. Phân tích chi tiết từng ca lỗi

### Bảng tổng hợp

| # | Tệp:dòng | Tên ca | Dòng log | Thời lượng | Loại lỗi |
|---|---|---|---:|---:|---|
| 1 | `src/features/knowledge/pages/NewArticlePage.test.tsx:66` | `checks the fields like the backend before sending anything` | L9 | 33079 ms | Timeout ca test (`30000ms`) |
| 2 | `src/features/auth/pages/RegisterPage.test.tsx:31` | `rejects a password the backend would refuse before sending anything` | L63 | 32274 ms | Timeout ca test (`30000ms`) |
| 3 | `src/features/support-teams/pages/TeamManagementPage.test.tsx:138` | `TeamManagementPage > removes a member after confirmation` | L76 | 32019 ms | Timeout ca test (`30000ms`) |
| 4 | `src/features/auth/pages/ForgotPasswordPage.test.tsx:23` | `requests OTP and resets password successfully` | L91 | 31283 ms | Timeout ca test (`30000ms`) |
| 5 | `src/features/auth/pages/ForgotPasswordPage.test.tsx:50` | `shows an error when confirmation password does not match` | L104 | 30075 ms | Timeout ca test (`30000ms`) |
| 6 | `src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx:41` | `shows the three newest Published articles, linked to the reader` | L109 | 1821 ms | `findByRole` hết `1000ms` khi còn `ant-skeleton` |

---

### Ca 1 — `NewArticlePage.test.tsx:66`

- **Tên ca:** `checks the fields like the backend before sending anything`
- **Bằng chứng log (L9):** `Test timed out in 30000ms.` (tổng `33079ms`).
- **Bước trong test:**
  1. `renderNew()` (mount `MemoryRouter` + `NewArticlePage` + `ArticleEditorForm` với `Form.useWatch` cho `title`, `content`, `tags`, `Select mode="tags"`, `Tabs`, `Input.TextArea autoSize={{ minRows: 12, maxRows: 30 }}`).
  2. `actor.click(await screen.findByRole('button', { name: 'Lưu nháp' }))`.
  3. `findByText('Vui lòng nhập tiêu đề.')`, `getByText('Vui lòng nhập nội dung.')`.
  4. `fill(actor, 'Nội dung', 'Quá ngắn')` (`click` + `paste`).
  5. `findByText('Nội dung cần ít nhất 10 ký tự.')`, kiểm tra `expect(sent).toEqual([])`.
- **Quan sát mã nguồn & diff:** Test *đã* được sửa sẵn trong worktree để dùng `actor = userEvent.setup()` và `actor.paste(...)` thay vì `userEvent.type(...)`. Dù vậy, toàn bộ tệp này vẫn rất chậm dưới 2 worker (`21020ms`, `19510ms`, `8889ms`, `17447ms`, `26812ms`, `23103ms`). Đây lại là **ca đầu tiên của tệp** (chịu thêm chi phí khởi tạo nóng CSS-in-JS / `rc-field-form` / `async-validator` / `Select` / `TextArea` lần đầu trong worker fork).
- **Nguyên nhân khả dĩ (cần đo xác nhận khi chạy lại):** Tổ hợp cold-start render Ant Design `Form` + `Select` + `TextArea autoSize` + tranh chấp CPU giữa 2 worker fork trong jsdom (`screen.findByRole` quét toàn cây DOM + `actor.click` kích hoạt chuỗi pointer/focus/computedStyle). Chưa có dấu hiệu lỗi logic nghiệp vụ (`articleRules.ts` thuần đồng bộ/Promise.resolve).
- **Cách tái hiện (coordinator chạy sau khi suite kết thúc):**
  ```powershell
  node node_modules/vitest/vitest.mjs run src/features/knowledge/pages/NewArticlePage.test.tsx -t "checks the fields like the backend before sending anything" --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/knowledge/pages/NewArticlePage.test.tsx --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/knowledge/pages/NewArticlePage.test.tsx --maxWorkers=2
  ```
- **Bản sửa tối thiểu đề xuất (giữ nguyên độ phủ):**
  1. Đo trước thời gian từng bước (`renderNew` → `findByRole` nút `Lưu nháp` → thông báo lỗi → `fill` → lỗi độ dài) khi chạy cô lập và khi chạy 2 worker cùng nhóm tệp nặng.
  2. Nếu chi phí chủ yếu ở `screen.findByRole` / `findByText`, thu hẹp phạm vi truy vấn bằng `within(formElement)` (ví dụ lấy `form` hoặc `.kb-sheet` sau khi form đã xuất hiện) và tránh gọi lại `findByLabelText` trên toàn `document.body` khi không cần.
  3. Giữ nguyên mọi assertion (`Vui lòng nhập tiêu đề.`, `Vui lòng nhập nội dung.`, `Nội dung cần ít nhất 10 ký tự.`, `expect(sent).toEqual([])`), không bỏ `actor.click`, không tăng `testTimeout` toàn cục.

---

### Ca 2 — `RegisterPage.test.tsx:31`

- **Tên ca:** `rejects a password the backend would refuse before sending anything`
- **Bằng chứng log (L63):** `Test timed out in 30000ms.` (tổng `32274ms`).
- **Bước trong test:** `renderRegister()` rồi gọi `fillAndSubmit('abc12345')`:
  - `userEvent.type(screen.getByLabelText('Họ và tên'), 'Nguyễn Văn An')` (13 ký tự)
  - `userEvent.type(screen.getByLabelText('Email'), 'an@example.com')` (14 ký tự)
  - `userEvent.type(screen.getByLabelText('Mật khẩu'), 'abc12345')` (8 ký tự)
  - `userEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))`
  - `findByText(/ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số/)`
- **Quan sát mã nguồn:**
  - Cả 3 ca trong tệp đều sát hoặc vượt `30000ms` (`32274ms` fail, `21195ms` pass, `22152ms` pass).
  - Test gọi trực tiếp `userEvent.type(...)` (không dùng `userEvent.setup()`), mô phỏng **35 chu kỳ phím đơn lẻ** qua `AuthForm` của Ant Design (`Input`, `Input.Password`, `Form` + `async-validator`).
  - `RegisterPage` hiện được bọc trong tệp untracked `src/features/auth/components/AuthShell.tsx` (có `SupportFlowBrand`, `SupportFlowMascot` SVG, nav tabs). Đây có thể là yếu tố làm nặng cây DOM/SVG mỗi lần render/re-render trong jsdom so với bản trước S4.
- **Nguyên nhân khả dĩ (cần đo xác nhận):** Chi phí 35 lần `userEvent.type` từng ký tự trên Ant Design `Input` + `Input.Password` + `Form` trong môi trường jsdom có tranh chấp CPU 2 worker; cộng thêm khả năng cold-start ở ca đầu tiên của tệp và chi phí DOM mới từ `AuthShell` / `SupportFlowMascot`.
- **Cách tái hiện:**
  ```powershell
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/RegisterPage.test.tsx -t "rejects a password the backend would refuse before sending anything" --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/RegisterPage.test.tsx --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/RegisterPage.test.tsx --maxWorkers=2
  ```
- **Bản sửa tối thiểu đề xuất (giữ nguyên độ phủ):**
  1. Đo riêng thời gian `renderRegister`, từng lệnh `type` và `click` + `findByText`.
  2. Chuyển helper `fillAndSubmit` dùng `const actor = userEvent.setup()` (tạo 1 lần mỗi ca) và thu hẹp truy vấn bằng `within` vùng form (`.sf-auth-card` hoặc thẻ `<form>`), tránh quét lại toàn bộ `AuthShell` / SVG mascot.
  3. **Lưu ý giữ độ phủ bàn phím (theo yêu cầu P5A):** Không thay toàn bộ `type` bằng `paste` một cách máy móc nếu chưa đối chiếu phạm vi kiểm tra bàn phím. Phương án an toàn: chỉ dùng `actor.click` + `actor.paste` cho các trường không cần test gõ phím ở các ca lặp (ví dụ `Họ và tên`, `Email` sau khi `focus`), hoặc kiểm tra riêng một trường nhập ngắn bằng `actor.type` (ví dụ mật khẩu); riêng ca `sends the registration and goes to the login page` giữ kiểm tra `sent` payload và điều hướng y nguyên. Nếu E2E đã phủ gõ phím từng ký tự trên trình duyệt thật thì ghi rõ lý do trong diff sửa. Không bỏ kiểm tra unhandled-request guard (`expect` không gửi HTTP).

---

### Ca 3 — `TeamManagementPage.test.tsx:138`

- **Tên ca:** `TeamManagementPage > removes a member after confirmation`
- **Bằng chứng log (L76):** `Test timed out in 30000ms.` (tổng `32019ms`).
- **Bước trong test:**
  1. `renderPage([netTeam])` (mount Ant Design `Table` + `Select` + `Checkbox` + `Popconfirm` + gọi MSW `auth/me`, `users?role=Agent`, `support-teams`).
  2. `await actor.click(await screen.findByRole('button', { name: 'Xóa Trần Thị Bình khỏi Đội Mạng' }, { timeout: 5000 }))`.
  3. `expect(removed).toBe(0)`.
  4. `await actor.click(await screen.findByRole('button', { name: 'Xóa' }, { timeout: 5000 }))`.
  5. `await waitFor(() => expect(removed).toBe(1), { timeout: 5000 })`.
- **Quan sát mã nguồn & diff:**
  - Tệp *đã* được sửa sẵn trong worktree để dùng `actor = userEvent.setup()` và `actor.paste(...)` (và thu hẹp `cardHead(...)` trong ca `deactivates a team...`).
  - Toàn bộ các ca tương tác trong tệp đều sát ngưỡng timeout (`21678ms`, `26590ms`, `25239ms`, `27251ms`, `32019ms` fail). Ca 3 còn đặt sẵn timeout tường minh `, 30000` (trùng `testTimeout` toàn cục).
  - Trong ca lỗi này, **cả hai lệnh `findByRole('button', ...)` đều quét toàn `document.body`** (gồm cả `Table`, `Select`, và portal `Popconfirm`). Riêng lệnh thứ hai (`name: 'Xóa'`) chưa thu hẹp vào popover xác nhận.
- **Nguyên nhân khả dĩ (cần đo xác nhận):** Chi phí render `Table` + `Popconfirm` portal + 2 lượt `findByRole` toàn tài liệu + `actor.click` kích hoạt hover/pointer/transition dưới tải CPU `--maxWorkers=2`. Chưa thấy lỗi logic nghiệp vụ (`removed` chỉ gọi khi xác nhận).
- **Cách tái hiện:**
  ```powershell
  node node_modules/vitest/vitest.mjs run src/features/support-teams/pages/TeamManagementPage.test.tsx -t "removes a member after confirmation" --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/support-teams/pages/TeamManagementPage.test.tsx --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/support-teams/pages/TeamManagementPage.test.tsx --maxWorkers=2
  ```
- **Bản sửa tối thiểu đề xuất (giữ nguyên độ phủ):**
  1. Đo riêng từng bước (`findByRole` nút mở xác nhận, `actor.click` mở `Popconfirm`, `findByRole` nút `Xóa`, `waitFor(removed === 1)`).
  2. Chờ mở xác nhận qua `const popover = await screen.findByRole('tooltip')` (hoặc xác minh role/container thực tế của Ant Design `Popconfirm` trong DOM test) rồi thu hẹp truy vấn nút xác nhận thành `within(popover).getByRole('button', { name: 'Xóa' })`, và với nút mở ban đầu thu hẹp vào vùng `table`/`.st-team-list` nếu DOM lớn.
  3. Giữ nguyên khẳng định `expect(removed).toBe(0)` trước khi xác nhận và `expect(removed).toBe(1)` sau khi xác nhận; không sửa `SupportTeamCard.tsx` trừ khi tái hiện được lỗi sản phẩm riêng.

---

### Ca 4 — `ForgotPasswordPage.test.tsx:23`

- **Tên ca:** `requests OTP and resets password successfully`
- **Bằng chứng log (L91):** `Test timed out in 30000ms.` (tổng `31283ms`).
- **Bước trong test:**
  1. `renderForgotPassword()` (bọc trong `AuthShell mode="forgot"` có `SupportFlowBrand`, `SupportFlowMascot`).
  2. Bước 1: `userEvent.type` `'test@example.com'` (16 ký tự) → click `'Gửi mã OTP'`.
  3. Bước 2: `findByLabelText('Mã OTP')` → `userEvent.type` `'123456'` (6 ký tự) → `userEvent.type` `'NewPassword123'` (14 ký tự) → `userEvent.type` `'NewPassword123'` (14 ký tự) → click `'Đặt lại mật khẩu'`.
  4. Bước 3: `findByText('Đặt lại mật khẩu thành công')`.
- **Quan sát mã nguồn:** Tổng cộng **50 chu kỳ phím đơn lẻ** qua `userEvent.type` trực tiếp trên module export (không `userEvent.setup()`), qua 2 `Form` khác nhau của Ant Design (`Input` + 2 `Input.Password`), và cả 2 ca trong tệp đều timeout!
- **Nguyên nhân khả dĩ (cần đo xác nhận):** Chi phí 50 lần `type` từng ký tự trên Ant Design `Input` / `Input.Password` + `Form` + DOM `AuthShell` mới trong jsdom dưới 2 worker.
- **Cách tái hiện:**
  ```powershell
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx -t "requests OTP and resets password successfully" --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx --maxWorkers=2
  ```
- **Bản sửa tối thiểu đề xuất (giữ nguyên độ phủ):**
  1. Đo riêng chi phí render và từng bước `type` vs `click` khi chạy `--maxWorkers=1` và `--maxWorkers=2`.
  2. Dùng `const actor = userEvent.setup()`, thu hẹp truy vấn bằng `within` vùng form (`.sf-auth-card` / `<form>`).
  3. **Lưu ý giữ độ phủ bàn phím:** Giảm số lần mô phỏng từng ký tự không cần thiết (ví dụ `actor.click` + `actor.paste` cho email/mật khẩu dài lặp lại, vẫn có thể giữ `actor.type` cho mã OTP 6 ký tự hoặc một input đại diện) sau khi xác nhận bằng số đo; giữ nguyên cả 3 bước luồng OTP, validate form và assertion trạng thái thành công.

---

### Ca 5 — `ForgotPasswordPage.test.tsx:50`

- **Tên ca:** `shows an error when confirmation password does not match`
- **Bằng chứng log (L104):** `Test timed out in 30000ms.` (tổng `30075ms`).
- **Bước trong test:** Giống Ca 4 nhưng `'Xác nhận mật khẩu mới'` là `'DifferentPassword123'` (20 ký tự → tổng **56 chu kỳ phím đơn lẻ** qua `userEvent.type`), sau đó chờ `findByText('Mật khẩu xác nhận không khớp.')`.
- **Quan sát mã nguồn:** Cùng tệp và cùng mẫu với Ca 4; thậm chí còn gõ nhiều hơn 6 ký tự. Chạy ngay sau Ca 4 nên có thể khẳng định không chỉ do cold-start.
- **Cách tái hiện:**
  ```powershell
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx -t "shows an error when confirmation password does not match" --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx --maxWorkers=2
  ```
- **Bản sửa tối thiểu đề xuất (giữ nguyên độ phủ):** Áp dụng chung helper tối ưu của Ca 4 (dùng `actor = userEvent.setup()`, scope `within` vùng form, giảm gõ lặp chuỗi dài có kiểm soát sau khi đo). Giữ nguyên assertion `'Mật khẩu xác nhận không khớp.'` và MSW guard không cho gọi `/reset-password`.

---

### Ca 6 — `KnowledgeDashboardCard.test.tsx:41`

- **Tên ca:** `shows the three newest Published articles, linked to the reader`
- **Bằng chứng log (L109):**
  - `Unable to find role="link" and name "Đổi mật khẩu email"` (tổng `1821ms`).
  - Snapshot DOM in trong log vẫn đang hiển thị `<div class="ant-skeleton ant-skeleton-active ...">`.
- **Bước trong test:**
  1. `beforeEach` set token (`sessionStore.setToken(proof('C'))`) và cấu hình MSW cho `GET /api/auth/me` và `GET /api/knowledge/articles/search`.
  2. `renderCard()` → `AuthProvider` gọi `GET /api/auth/me`.
  3. Chỉ **sau khi** `auth/me` hoàn tất (`status === 'authenticated'`, xem `src/features/knowledge/hooks/usePublishedArticles.ts:13`), query `usePublishedArticles` mới kích hoạt `GET /api/knowledge/articles/search`.
  4. Test gọi `await screen.findByRole('link', { name: othersPublished.title })` **không truyền timeout** → dùng mặc định **`1000ms`** của React Testing Library!
- **Bằng chứng đối chiếu cùng kho:**
  - Các ca ngay sau trong cùng tệp (`opens the knowledge search...`, `says when nothing is published yet`, `says when the articles could not be loaded, and retries`) đều **PASS** (`624ms`, `268ms`, `689ms`).
  - Trong `src/app/pages/HomePage.test.tsx:41`, **chính cùng assertion này** đã được đặt `{ timeout: 5000 }`:
    ```tsx
    expect(await screen.findByRole('link', { name: othersPublished.title }, { timeout: 5000 })).toHaveAttribute('href', `/knowledge/${othersPublished.id}`);
    ```
  - Điều này cho thấy nguyên nhân rõ ràng: chuỗi bất đồng bộ nối tiếp 2 vòng MSW + render lại `AuthProvider` → `KnowledgeDashboardCard` dễ vượt `1000ms` ở ca đầu tiên (cold-start) khi chạy 2 worker tải nặng.
- **Cách tái hiện:**
  ```powershell
  node node_modules/vitest/vitest.mjs run src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx -t "shows the three newest Published articles, linked to the reader" --maxWorkers=1
  node node_modules/vitest/vitest.mjs run src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx --maxWorkers=2
  ```
- **Bản sửa tối thiểu đề xuất (giữ nguyên độ phủ):**
  - Chỉ bổ sung `{ timeout: 5000 }` cục bộ cho `findByRole('link', { name: othersPublished.title }, { timeout: 5000 })` (khớp tiền lệ `src/app/pages/HomePage.test.tsx:41`), **sau khi** coordinator chạy lại xác nhận ca này pass và trả đúng 1 request `{ page: '1', pageSize: '3', status: '1' }`. Không đổi `usePublishedArticles`, không đổi `KnowledgeDashboardCard`, không đổi cấu hình timeout toàn cục.
  - Có thể thu hẹp thêm `within(screen.getByRole('list', { name: 'Bài viết mới' }))` sau khi danh sách đã hiện (không bắt buộc vì cây DOM card này rất nhỏ).

## 3. Các ca đạt nhưng sát ngưỡng timeout (≥ 25s) cần theo dõi

Trong ảnh chụp log `17/93` tệp, ngoài 5 ca timeout trên còn có `7` ca **PASS nhưng ≥ 25000ms** (dễ flake thành timeout nếu tải CPU dao động khi chạy 2 worker):

| Tệp & ca | Thời lượng |
|---|---:|
| `src/features/knowledge/pages/EditArticlePage.test.tsx` > `publishes only saved content, then shows the published article` | 27956 ms |
| `src/features/support-teams/pages/TeamManagementPage.test.tsx` > `TeamManagementPage > adds a member as lead from the staff directory` | 27251 ms |
| `src/features/knowledge/pages/NewArticlePage.test.tsx` > `previews the draft as readers will see it, showing HTML as text instead of running it` | 26812 ms |
| `src/features/support-teams/pages/TeamManagementPage.test.tsx` > `TeamManagementPage > says the code is taken when the backend answers 409` | 26590 ms |
| `src/features/tickets/pages/CreateTicketPage.test.tsx` > `rejects descriptions over 10000 characters and lets the requester submit the corrected boundary value` | 25959 ms |
| `src/features/support-teams/pages/TeamManagementPage.test.tsx` > `TeamManagementPage > deactivates a team from the edit dialog, but not the triage queue` | 25239 ms |
| `src/features/tickets/components/assignment/TicketTransferDialog.test.tsx` > `TicketTransferDialog > handles 409 conflict error and allows reload` | 25200 ms |

*(Chưa đưa vào phạm vi sửa hiện tại vì chưa fail; chỉ ghi nhận để đánh giá sau khi suite S7 hoàn tất.)*

## 4. Điểm lưu ý về độ sạch và giới hạn

1. **Log chưa hoàn tất:** Suite `PID=37532` mới xuất hiện `17/93` tệp tại mốc `16:42:42+07:00`. Có thể phát sinh thêm ca lỗi ở `76` tệp còn lại sau dòng `455`; cần đọc lại toàn bộ `vitest.log`, `stderr.log` và `results.json` sau khi tiến trình kết thúc trước khi khóa danh sách P5A.
2. **Chưa chạy tái hiện thực tế:** Theo lệnh cấm của đợt preflight khi coordinator đang chạy full suite, báo cáo này **chưa** chạy Vitest, Playwright hay build. Các nguyên nhân ở mục 2 là chẩn đoán từ log và mã nguồn, cần được coordinator/lượt sau xác minh bằng số đo cô lập 1 worker và 2 worker.
3. **Thay đổi có sẵn trong worktree:** Hai tệp test lỗi (`NewArticlePage.test.tsx`, `TeamManagementPage.test.tsx`) và 8 tệp source liên quan đã có diff chưa commit so với `d89bcabc...`, cộng `AuthShell.tsx` untracked. Không có ranh giới commit theo phase để kết luận thay đổi nào làm chậm test so với baseline HEAD.
4. **`stderr.log` đang rỗng (`0` byte):** Chưa có bằng chứng lỗi ngoài test hay lỗi sau teardown tại mốc ảnh chụp; cần kiểm tra lại khi tiến trình thoát.
5. **Không dùng biện pháp che lỗi:** Báo cáo không đề xuất tăng `testTimeout` toàn cục trong `vitest.config.ts`, không bỏ `onUnhandledRequest: 'error'`, không bỏ assertion/validation/keyboard/focus.
