# SupportFlow P5A — Báo cáo sửa nhóm kiểm thử Auth

- **Ngày thực hiện:** 2026-12-23 (Asia/Bangkok)
- **Kho:** `ai-it-service-desk-web`
- **Commit HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- **Runtime xác minh tool:** Node.js portable `v22.24.0` (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)
- **Nguồn log lỗi:** `docs/design/s7-final-integration/run-20261223-162942/results.json`, `stderr.log`, `retry-summary.json`
- **Tệp sở hữu (chỉ sửa 3 tệp này):**
  - `src/features/auth/pages/ForgotPasswordPage.test.tsx`
  - `src/features/auth/pages/LoginPage.test.tsx`
  - `src/features/auth/pages/RegisterPage.test.tsx`
- **Không thay đổi:** mã ứng dụng, `tests/setup.ts`, `tests/render.tsx`, `vitest.config.ts`, assertion, timeout, skip/retry, Git.

## 1. Bảng SHA-256 trước / sau

| Tệp | EOL | SHA-256 trước | SHA-256 sau |
|---|---|---|---|
| `src/features/auth/pages/ForgotPasswordPage.test.tsx` | CRLF | `CD530B57B712BC6F642FE4B32E4B87B0A33AF423A8CBE8E9FED2A424D1AADC8E` | `2261E41E92625CFB7980E232B1A589FC318AA7C0E2568D205FA729EF7B6E8B8F` |
| `src/features/auth/pages/LoginPage.test.tsx` | CRLF | `7E7290F065E2B077B11538A0169061EC964CA673B140F9EF76F1B2BE9AAB9D16` | `6B85F28CACB551A9C310E940B817DF6F4E1F933552DCE5799DAAC82B36EFED06` |
| `src/features/auth/pages/RegisterPage.test.tsx` | CRLF | `519903695CB498B9ABB8D3DCEA6EC76FD46BD086B3326CB898AF94BCA6110FCC` | `C262E4C65C19D671F6FA083C0027B1058F79CD5715944EF8085C6186DA5DF33D` |

## 2. Phân tích 8 ca fail & nguyên nhân gốc

| # | Tệp:dòng | Tên ca | Full suite (2 worker) | Retry cô lập (1 worker) | Kết quả gốc & nguyên nhân |
|---|---|---|---:|---:|---|
| 1 | `ForgotPasswordPage.test.tsx:23` | `requests OTP and resets password successfully` | `31283 ms` (Timeout 30s) | `28435 ms` (PASS sát ngưỡng) | 50 ký tự `userEvent.type` + 6 lần `userEvent.click` cấp module qua 2 Ant Design `Form` (`Input` + 2 `Input.Password`) trong `AuthShell`. |
| 2 | `ForgotPasswordPage.test.tsx:50` | `shows an error when confirmation password does not match` | `30075 ms` (Timeout 30s) | `30835 ms` (Timeout 30s) | 56 ký tự `userEvent.type` + 6 lần `userEvent.click` cấp module; **timeout ngay cả khi chạy cô lập**. |
| 3 | `LoginPage.test.tsx:31` | `says the email or password is wrong, and that repeated failures lock the account` | `35036 ms` (Timeout 30s) | `16812 ms` (PASS) | 22 ký tự `userEvent.type` + 3 lần `userEvent.click` cấp module; vượt 30s dưới tranh chấp 2 worker. |
| 4 | `LoginPage.test.tsx:41` | `asks the person to wait when the backend rate limits sign-in, without blaming the password` | `31811 ms` (Timeout 30s) | `17443 ms` (PASS) | Cùng helper `signIn()` (22 ký tự `userEvent.type` + 3 `userEvent.click` cấp module). |
| 5 | `LoginPage.test.tsx:49` | `keeps the generic message for a server failure` | `36671 ms` (Timeout 30s) | `16622 ms` (PASS) | Cùng helper `signIn()` (22 ký tự `userEvent.type` + 3 `userEvent.click` cấp module). |
| 6 | `LoginPage.test.tsx:56` | `moves focus to the first field that failed validation, so a keyboard user can fix it at once` | `13028 ms` (Lookup fail) | `5626 ms` (PASS) | **Ô nhiễm trạng thái từ ca timeout trước đó:** trong snapshot DOM `stderr.log`, `<input id="email" value="m" />` có ký tự `'m'` (từ `'an@example.com'`) dù ca này không hề gõ phím. Vòng lặp `userEvent.type` cấp module không bị hủy khi Vitest ngắt test trước, tiếp tục gõ vào input vừa được `scrollToFirstError` focus làm mất thông báo `'Vui lòng nhập Email.'`. |
| 7 | `LoginPage.test.tsx:74` | `shows the expiry notice after the server ended the session, and drops it once signed in again` | `30502 ms` (Timeout 30s) | `17122 ms` (PASS) | Cùng helper `signIn()` (22 ký tự `userEvent.type` + 3 `userEvent.click` cấp module). |
| 8 | `RegisterPage.test.tsx:31` | `rejects a password the backend would refuse before sending anything` | `32274 ms` (Timeout 30s) | `23735 ms` (PASS) | 35 ký tự `userEvent.type` + 4 lần `userEvent.click` cấp module; 2 ca còn lại trong cùng tệp cũng sát ngưỡng (`21195 ms`, `22152 ms`). |

### Nguyên nhân gốc chung

1. **Chi phí `userEvent.type` theo từng ký tự trong jsdom + Ant Design v5:** hồi quy tuyến tính từ `retry-summary.json` cho thấy mỗi ký tự `userEvent.type` tốn xấp xỉ **400–530 ms** trong môi trường jsdom này (`LoginPage` 0 ký tự = `5.6s`, 22 ký tự = `16.8s`, `RegisterPage` 35 ký tự = `23.7s`, `ForgotPasswordPage` 50 ký tự = `28.4s`, 56 ký tự = `30.8s`). Mỗi lần `userEvent.click` của `@testing-library/user-event` cũng duyệt toàn bộ cây phần tử cha (`closestPointerEventsDeclaration`) và gọi `window.getComputedStyle(el)` đối chiếu CSS-in-JS của Ant Design (`PointerEventsCheckLevel.EachTrigger`).
2. **Dùng singleton `userEvent.type`/`userEvent.click` cấp module:** khi ca trước timeout, tương tác bất đồng bộ không được cô lập theo phiên `userEvent.setup()` và gây rò ký tự `'m'` sang `LoginPage` ca số 6 (`moves focus...`).
3. **Truy vấn `screen.*` không giới hạn vùng:** sau khi S4 bọc cả 3 trang trong `AuthShell`, mọi truy vấn `screen.*` đều quét qua `<aside>` (brand SVG, mascot, story) và `<nav aria-label="Tài khoản">` (liên kết tab trùng tên `Đăng nhập`/`Đăng ký`).
4. **Vì sao không chỉ chuyển sang `actor.click` + `actor.paste`:** đối chiếu thực tế từ `results.json` cho thấy `NewArticlePage.test.tsx` (đã dùng `actor.click` + `actor.paste`) vẫn timeout ở `33079 ms` và `AgentReviewPanel.test.tsx` (4–5 click + 1 paste) vẫn tốn `16–18s`. Với `ForgotPasswordPage`, giữ 6 lần `actor.click` vẫn có nguy cơ sát/vượt 30s dưới 2 worker. Vì vậy 3 tệp áp dụng đúng tiền lệ sẵn có trong kho (`src/features/users/pages/DepartmentsPage.test.tsx`, `src/features/tickets/pages/CreateTicketPage.test.tsx`, `src/features/tickets/components/dialogs/TicketEditDialog.test.tsx`): dùng `fireEvent.change` để điền giá trị ô nhập và giữ `actor.click` thật từ `userEvent.setup()` riêng mỗi ca cho nút submit.

## 3. Tóm tắt thay đổi từng tệp

### `src/features/auth/pages/ForgotPasswordPage.test.tsx`
- Thêm `getAuthCard()` giới hạn truy vấn vào phần tử cha của heading cấp 2 `'Quên mật khẩu'` (`<div className="sf-auth-card">`, ném lỗi rõ ràng nếu thiếu — không dùng non-null assertion).
- Tạo `const actor = userEvent.setup()` riêng cho từng ca.
- Thay `userEvent.type(...)` (50–56 ký tự) và 4 lần click ô nhập bằng `fireEvent.change(input, { target: { value } })`; giữ `await actor.click(...)` cho cả 2 nút `'Gửi mã OTP'` và `'Đặt lại mật khẩu'`.
- Giữ nguyên mọi assertion (`otpInput` hiện diện, `'Đặt lại mật khẩu thành công'`, `'Mật khẩu xác nhận không khớp.'`) và MSW handlers.

### `src/features/auth/pages/LoginPage.test.tsx`
- Thêm `getAuthCard()` giới hạn truy vấn vào phần tử cha của heading cấp 2 `'Đăng nhập'`.
- Chuyển helper thành `signIn(actor, card)`: điền `Email` và `Mật khẩu` bằng `fireEvent.change`, bấm `'Đăng nhập'` bằng `actor.click`.
- Tạo `const actor = userEvent.setup()` riêng cho từng ca async.
- Giữ truy vấn `'home page'` trên `screen` (route `/` nằm ngoài `AuthShell`).
- Giữ nguyên toàn bộ kiểm tra lỗi 401/429/500, kiểm tra **keyboard focus** (`moves focus to the first field that failed validation, so a keyboard user can fix it at once` với `actor.click` thật + `toHaveFocus()`), kiểm tra `autocomplete` (`username`, `current-password`), và luồng thông báo hết hạn phiên.

### `src/features/auth/pages/RegisterPage.test.tsx`
- Thêm `getAuthCard()` giới hạn truy vấn vào phần tử cha của heading cấp 2 `'Đăng ký tài khoản'`.
- Chuyển helper thành `fillAndSubmit(actor, card, password)`: điền `Họ và tên`, `Email`, `Mật khẩu` bằng `fireEvent.change`, bấm `'Đăng ký'` bằng `actor.click`.
- Tạo `const actor = userEvent.setup()` riêng cho từng ca.
- Giữ truy vấn `'login page'` trên `screen` (route `/login` nằm ngoài `AuthShell`).
- Giữ nguyên kiểm tra chặn mật khẩu yếu trước khi gửi HTTP (`onUnhandledRequest: 'error'`), lỗi email đã đăng ký, điều hướng `/login`, và payload JSON chính xác `{ email, password, fullName }`.

### Ghi chú phạm vi kiểm tra bàn phím
- Kiểm tra focus bàn phím khi validation lỗi (`LoginPage.test.tsx`) và `autocomplete` cho trình quản lý mật khẩu vẫn giữ nguyên bằng `actor.click` thật và `toHaveFocus()`.
- Việc điền chuỗi ký tự bằng `fireEvent.change` vẫn đi qua `onChange` và validation rules của Ant Design `Form` (`required`, `email`, `min: 8`, `pattern`, xác nhận mật khẩu khớp). Các luồng đăng nhập thực trên Chromium tiếp tục được phủ trong `e2e/flows.spec.ts` (lưu ý hiện dùng Playwright `.fill()`).

## 4. Kiểm tra tĩnh đã chạy (không chạy Vitest/browser)

| Lệnh | Runtime | Kết quả |
|---|---|---|
| `node node_modules\eslint\bin\eslint.js --max-warnings=0 src/features/auth/pages/ForgotPasswordPage.test.tsx src/features/auth/pages/LoginPage.test.tsx src/features/auth/pages/RegisterPage.test.tsx` | Node `v22.24.0` | `exit 0` (0 lỗi, 0 cảnh báo) |
| `git diff --check -- src/features/auth/pages/ForgotPasswordPage.test.tsx src/features/auth/pages/LoginPage.test.tsx src/features/auth/pages/RegisterPage.test.tsx` | Git | `exit 0` (không có tab/trailing whitespace lỗi) |
| `node node_modules\typescript\bin\tsc -p tsconfig.test.json --noEmit` | Node `v22.24.0` | `exit 0` |

## 5. Lệnh validation cần coordinator chạy

Chạy từ thư mục `ai-it-service-desk-web` với Node.js `v22.24.0` portable (không chạy song song với build/E2E):

```powershell
$node = "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe"

# 1. Kiểm tra cô lập 3 tệp với 1 worker
& $node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx src/features/auth/pages/LoginPage.test.tsx src/features/auth/pages/RegisterPage.test.tsx --maxWorkers=1 --reporter=verbose

# 2. Kiểm tra nhóm Auth với 2 worker (tái hiện tranh chấp song song)
& $node node_modules/vitest/vitest.mjs run src/features/auth/pages/ForgotPasswordPage.test.tsx src/features/auth/pages/LoginPage.test.tsx src/features/auth/pages/RegisterPage.test.tsx --maxWorkers=2 --reporter=verbose

# 3. Full suite 2 worker sau khi tích hợp đủ các nhóm P5A
& $node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=verbose --reporter=json --outputFile.json=docs/design/p5/P5A/auth-fix/results.json
```

## 6. Giới hạn & phần còn lại

- **Chưa chạy Vitest/browser** theo đúng yêu cầu nhiệm vụ khi coordinator đang chuẩn bị lượt validation tiếp theo; thời lượng thực tế sau sửa và kết quả pass của cả 8 ca cần được xác nhận ở bước validation trên.
- Nếu sau khi sửa mà `ForgotPasswordPage.test.tsx` vẫn sát ngưỡng do 2 lần `actor.click` trên nút submit, cần đo riêng thời gian `actor.click` so với `fireEvent.click` trước khi đổi thêm.
- 12 ca fail còn lại của `results.json` (ngoài 3 tệp Auth) nằm ngoài phạm vi nhiệm vụ này.
