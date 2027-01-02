# SupportFlow P5A — Báo cáo sửa nhóm Tickets / Users / MainLayout / Support Teams

- **Ngày thực hiện:** 2026-12-23 (Asia/Bangkok)
- **Kho:** `ai-it-service-desk-web`
- **Commit HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- **Node.js portable:** `v22.24.0` (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)
- **Nguồn log:** `docs/design/s7-final-integration/run-20261223-162942/results.json`, `retry-summary.json`, `vitest.log`, `stderr.log`
- **Phạm vi sở hữu (4 tệp test):**
  - `src/app/layouts/MainLayout.test.tsx`
  - `src/features/support-teams/pages/TeamManagementPage.test.tsx`
  - `src/features/tickets/pages/TicketWorkspacePage.test.tsx`
  - `src/features/users/pages/AdminUsersPage.test.tsx`
- **Thư mục bằng chứng:** `docs/design/p5/P5A/tickets-users-fix/`
- **Tuân thủ ràng buộc:** Không sửa mã ứng dụng, `tests/setup.ts`, `vitest.config.ts`, assertion nghiệp vụ/keyboard/focus/operation key hay giá trị timeout; không xóa/skip/retry; không ghi Git; không chạy Vitest/Playwright (chờ coordinator kiểm chứng).

## 1. Tổng hợp 7 ca lỗi từ `results.json` và đối chiếu `retry-summary.json`

Toàn bộ 7 ca lỗi thuộc 4 tệp trên đều **đạt khi chạy lại cô lập** (`retry-summary.json`), nhưng lỗi dưới lượt full suite `--maxWorkers=2` (6 ca timeout `30000ms` và 1 ca hết mặc định `1000ms` của `findByText`). Không có lỗi nghiệp vụ hay lỗi `stderr.log` bất thường ngoài các dòng `FAIL` tương ứng (và stack `BrokenPage` chủ đích).

| # | Tệp:dòng | Tên ca test | Full suite | Retry cô lập | Nguyên nhân gốc | Trạng thái sửa |
|---|---|---|---:|---:|---|---|
| 1 | `src/app/layouts/MainLayout.test.tsx:81` | `switches between light, dark and the system setting from the header` | 33802 ms FAIL (`TestTimeoutError 30000ms`) | 19980 ms PASS | 4 lần gọi `userEvent.click(...)` rời (không `userEvent.setup()`), 6 lượt quét `*ByRole` trên toàn `document.body` (gồm cả truy vấn trùng `Giao diện: Tối`), cộng chi phí `getComputedStyle` trên toàn `MainLayout` + `Dropdown` portal. | Đã sửa test |
| 2 | `src/features/support-teams/pages/TeamManagementPage.test.tsx:138` | `TeamManagementPage > removes a member after confirmation` | 32019 ms FAIL (`TestTimeoutError 30000ms`) | 18491 ms PASS | Cả 2 lượt `findByRole('button', ...)` (nút xóa thành viên và nút xác nhận `Xóa` trong `Popconfirm`) đều quét toàn `document.body` lặp lại qua `getComputedStyle` trong khi `Table`/`Card`/`Select` đang render. | Đã sửa test |
| 3 | `src/features/tickets/pages/TicketWorkspacePage.test.tsx:108` | `runs the whole agent flow on one screen: self-assign, claim, comment, resolve` | 35717 ms FAIL (`TestTimeoutError 30000ms`) | 19248 ms PASS | `screen.findByRole('dialog')` quét toàn `document.body` sau 3 mutation; `cardByTitle` và `sidebarField` được tra lặp lại trên từng tick `waitFor`; các `findByRole` trong `assignCard`/`commandCard` poll `getComputedStyle` trước khi text xuất hiện. | Đã sửa test |
| 4 | `src/features/tickets/pages/TicketWorkspacePage.test.tsx:160` | `shows a not-found page with a way back when the ticket does not exist` | 3737 ms FAIL (`Unable to find text: Không tìm thấy ticket`, DOM còn `Đang tải`) | 683 ms PASS | **Không phải query chậm:** DOM lúc fail chỉ có `<PageLoader />` (`Đang tải`). Hai vòng MSW nối tiếp (`GET /api/auth/me` -> `GET /api/tickets/:id` trả `404` -> render `TicketErrorState`) vượt timeout mặc định `1000ms` của `findByText` dưới tranh chấp CPU ngay sau khi ca dòng 108 timeout 30s. | Giữ nguyên (chưa nới timeout) |
| 5 | `src/features/tickets/pages/TicketWorkspacePage.test.tsx:241` | `preserves the operation key on network failure and renews it on edits and success` | 30065 ms FAIL (`TestTimeoutError 30000ms`) | 10365 ms PASS | 7 lượt gọi `userEvent.type`/`userEvent.click` rời (tạo 7 phiên `userEvent` riêng) cùng `screen.findByRole('textbox', ...)` và `screen.getByRole('button', ...)` quét toàn `document.body` thay vì scope vào card `Soạn phản hồi`. | Đã sửa test |
| 6 | `src/features/users/pages/AdminUsersPage.test.tsx:68` | `preserves roles and version when changing membership: true` (cùng nhóm `it.each` với `false`: 22605 ms) | 32383 ms FAIL (`TestTimeoutError 30000ms`) | 19525 ms PASS | Tất cả truy vấn role (`getAllByRole('button', { name: 'Phân quyền' })`, `getByRole('checkbox', ...)`, `getByRole('button', { name: 'Lưu vai trò' })`) đều quét toàn `document.body` gồm Hero + Toolbar + Table + Modal portal. | Đã sửa test |
| 7 | `src/features/users/pages/AdminUsersPage.test.tsx:89` | `shows email, Vietnamese role badges, status tags, lock modal and unlock action` | 37971 ms FAIL (`TestTimeoutError 30000ms`) | 22754 ms PASS | Cả 3 truy vấn nút (`Mở khóa`, `Khóa`, `Xác nhận khóa`) đều quét toàn `document.body` qua `getComputedStyle` thay vì scope vào dòng `<tr>` và `dialog`. | Đã sửa test |

## 2. Chi tiết thay đổi (chỉ phần lượt P5A này thực hiện)

> Lưu ý: cả 4 tệp đã có sẵn diff chưa commit từ các đợt S1–S6. Các thay đổi dưới đây được chồng tối thiểu lên trạng thái worktree hiện tại và giữ nguyên toàn bộ phần diff cũ.

### 2.1. `src/app/layouts/MainLayout.test.tsx`
- Bổ sung import `within` từ `@testing-library/react`.
- Trong ca `switches between light, dark and the system setting from the header`:
  - Khởi tạo một `const actor = userEvent.setup();` dùng chung cho 4 thao tác click (giữ nguyên default `pointerEventsCheck`).
  - Đợi shell mount bằng `await screen.findByTestId('current-roles')` (tránh poll `getComputedStyle` khi `auth/me` đang tải), lấy `header` (`.app-shell-header`) và scope truy vấn nút theme qua `within(header)`.
  - Thêm helper cục bộ `findVisibleMenu()` chờ `.ant-dropdown:not(.ant-dropdown-hidden) [role="menu"]` (xác nhận theo `node_modules/@rc-component/trigger/es/Popup/index.js` và `rc-menu/es/Menu.js`), rồi gọi `within(menu).getByRole('menuitem', ...)` để chỉ quét 3 mục menu.
  - Tái sử dụng `darkButton` trả về từ `findByRole('button', { name: 'Giao diện: Tối' })` thay vì quét lại `document.body`.
  - Chờ `.ant-dropdown:not(.ant-dropdown-hidden)` biến mất trước lần click mở menu thứ hai để tránh race toggle-close.
  - Giữ nguyên toàn bộ assertion (`Giao diện: Theo hệ thống`, `Tối`, `Giao diện: Tối`, `dataset.theme === 'dark'`, `Sáng`, `Giao diện: Sáng`, `dataset.theme === 'light'`, `delete document.documentElement.dataset.theme`).

### 2.2. `src/features/support-teams/pages/TeamManagementPage.test.tsx`
- Trong ca `TeamManagementPage > removes a member after confirmation`:
  - Đợi dữ liệu render bằng text query rẻ `await screen.findByText('Đội Mạng', undefined, { timeout: 5000 })` (khớp mẫu sẵn có ở dòng 108 cùng tệp).
  - Scope nút mở xác nhận vào đúng dòng `<tr>` của `Trần Thị Bình`.
  - Đợi tiêu đề Popconfirm `'Xóa Trần Thị Bình khỏi đội?'` rồi lấy `.closest<HTMLElement>('[role="tooltip"]')` (xác nhận theo `node_modules/rc-tooltip/es/Popup.js`) và click `within(popover).getByRole('button', { name: 'Xóa' })`.
  - Giữ nguyên `expect(removed).toBe(0)`, `waitFor(() => expect(removed).toBe(1), { timeout: 5000 })` và test timeout `30000` sẵn có.

### 2.3. `src/features/tickets/pages/TicketWorkspacePage.test.tsx`
- Ca `runs the whole agent flow on one screen: self-assign, claim, comment, resolve`:
  - Cache `sidebarCard`, `assignCard`, `commandCard`, `composerCard` và helper `sidebarValue(label)` sau khi `Thông tin ticket` xuất hiện (không quét lại `document.body` trên từng tick `waitFor`).
  - Đợi text `'Nhận về tôi'` trong `assignCard` và `'Giải quyết'` trong `commandCard` trước khi gọi `getByRole('button', ...)` trong vùng tương ứng; tái sử dụng `resolveButton`.
  - Thay `screen.findByRole('dialog')` bằng chờ text `'Xác nhận giải quyết'` -> `.closest<HTMLElement>('[role="dialog"]')` (xác nhận theo `node_modules/rc-dialog/es/Dialog/Content/Panel.js` và `TicketResolveDialog.tsx`) rồi click `within(resolveDialog).getByRole('button', { name: 'Xác nhận giải quyết' })`.
  - Giữ nguyên `fireEvent.change`, `actor.click`, toàn bộ assertion và test timeout `30_000` sẵn có.
- Ca `preserves the operation key on network failure and renews it on edits and success`:
  - Dùng một `const actor = userEvent.setup()` thay cho 7 lượt `userEvent.type`/`userEvent.click` rời.
  - Đợi heading `'Soạn phản hồi'`, cache `composerCard`, và query `input`/`send` bằng `within(composerCard)` thay vì quét toàn trang.
  - Giữ nguyên toàn bộ thao tác gõ phím `actor.type` (`'abc'`, `'d'`, `'abcd'`), focus thật, `actor.click`, `waitFor` và các assertion `Idempotency-Key` (`UUID regex`, `keys[1] === keys[0]`, `keys.length === 4`, `new Set(keys).size === 3`).
- Ca `shows a not-found page with a way back when the ticket does not exist`:
  - **Không sửa** theo ràng buộc không nới lỏng timeout.
  - **Đề xuất cho coordinator:** Chạy lại sau khi ca dòng 108 hết timeout. Nếu vẫn tái hiện dưới full suite 2 worker do 2 vòng MSW nối tiếp vượt mặc định `1000ms` của `findByText`, xin duyệt bổ sung `{ timeout: 5000 }` cục bộ khớp tiền lệ `TicketWorkspacePage.test.tsx:203` và `TeamManagementPage.test.tsx:56`.

### 2.4. `src/features/users/pages/AdminUsersPage.test.tsx`
- Bổ sung import `within` từ `@testing-library/react` và 2 helper cục bộ:
  - `rowFor(text)`: trả về `<tr>` chứa text.
  - `waitForDialog(text)`: chờ text bằng `screen.findByText(text)` rồi trả về `.closest<HTMLElement>('[role="dialog"]')`.
- Ca `preserves roles and version when changing membership: %s` (áp dụng cho cả `false` và `true`):
  - Scope nút `'Phân quyền'` vào `within(rowFor('Agent One'))`.
  - Scope các checkbox (`Requester`, `Admin`) và nút `'Lưu vai trò'` vào `within(dialog)`.
- Ca `shows email, Vietnamese role badges, status tags, lock modal and unlock action`:
  - Scope nút `'Mở khóa'` và `'Khóa'` vào `within(rowFor('locked@test.com'))`.
  - Scope nút `'Xác nhận khóa'` vào `within(lockDialog)`.
- Giữ nguyên toàn bộ assertion vai trò, phiên bản (`expectedVersion: 'v1'`, `roles: ['Requester', 'Agent', 'Admin']`), trạng thái, mở khóa và khóa tài khoản.

## 3. Kiểm tra đã chạy và chưa chạy

**Đã chạy (Node.js v22.24.0 portable):**
- `eslint --max-warnings=0` trên 4 tệp sở hữu → **`ESLINT_EXIT=0`**
- `tsc -p tsconfig.test.json --noEmit` → **`TSC_TEST_EXIT=0`**
- `git diff --check` trên 4 tệp sở hữu → **`DIFF_CHECK_EXIT=0`**

**Chưa chạy (theo yêu cầu chờ coordinator validation):**
- Vitest (đơn ca, từng tệp 1/2 worker, full suite 2 worker)
- Playwright E2E
- Build

## 4. Lệnh retest đề xuất cho coordinator

Chạy từ gốc `ai-it-service-desk-web` với Node.js `v22.24.0` portable (`$node = "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe"`):

```powershell
$node = "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe"

# 1) Chạy 4 tệp sở hữu với 1 worker và 2 worker
& $node node_modules/vitest/vitest.mjs run --maxWorkers=1 `
  src/app/layouts/MainLayout.test.tsx `
  src/features/support-teams/pages/TeamManagementPage.test.tsx `
  src/features/tickets/pages/TicketWorkspacePage.test.tsx `
  src/features/users/pages/AdminUsersPage.test.tsx

& $node node_modules/vitest/vitest.mjs run --maxWorkers=2 `
  src/app/layouts/MainLayout.test.tsx `
  src/features/support-teams/pages/TeamManagementPage.test.tsx `
  src/features/tickets/pages/TicketWorkspacePage.test.tsx `
  src/features/users/pages/AdminUsersPage.test.tsx

# 2) Kiểm chứng riêng ca 404 (nếu cần theo dõi thêm)
& $node node_modules/vitest/vitest.mjs run --maxWorkers=2 `
  src/features/tickets/pages/TicketWorkspacePage.test.tsx `
  -t "shows a not-found page with a way back when the ticket does not exist"

# 3) Full suite 2 worker sau khi tích hợp toàn bộ nhóm P5A
& $node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=verbose --reporter=json --outputFile.json=docs/design/p5/P5A/tickets-users-fix/results.json
```
