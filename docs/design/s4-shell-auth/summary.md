# Bằng chứng triển khai S4 — App Shell & Auth-facing Screens (Soft UI Evolution × Futami S1)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_9728ce300060` / `ctx_ee15bf7d455f`  
**Orca session:** `orca_session_id:ffdbfb74-667e-41f9-b203-e5868371ca8e`  
**Model / Effort (cấu hình theo dispatch preamble):** `gemini-helium` / `high` *(CLI của worker chỉ cho phép `check`/`ask`/`send`/`task-update`/`reply`, nên ghi đúng cấu hình preamble mà không suy đoán trường runtime khác).*  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Git HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49` (`p0-dev-integration`). Không stage/commit/push/PR/thao tác ghi Git (`git diff --cached --name-only` rỗng).

## Phạm vi & Allowlist đã thực hiện

Áp dụng ngôn ngữ thiết kế mềm mại đã duyệt từ mẫu `e685` (**Soft UI Evolution × Futami S1**) và khung auth hai cột `sf-auth-854c.html` cho **chỉ** App Shell, các màn trạng thái (`403`, `404`, `unavailable`), `ChangePasswordModal` và các màn xác thực (`/login`, `/register`, `/forgot-password`). **0 raw hex literal** trong `src/app/styles/layout.css` (100% dẫn xuất từ token S1 bằng `color-mix()`).

| Tệp | Thay đổi S4 |
| --- | --- |
| `src/app/styles/layout.css` | Thiết kế lại mềm mại khoanh vùng dưới `.app-shell`, `.sf-pwd-modal`, `.app-status-shell` và `.sf-auth` (bo góc phân cấp `22px 14px 20px 12px` / `20px` / `16px` / `12px` / `10px` / `999px`, nền Sider chuyển sắc nhẹ, Header mờ `backdrop-filter: blur(12px)`, thẻ người dùng dạng inset card, pill nav menu, căn giữa icon khi Sider thu gọn kèm ẩn chữ truy cập `clip-path: inset(50%)`, focus ring `2px` rõ ràng, hỗ trợ sáng/tối/`prefers-reduced-motion`). Giữ nguyên `.ant-card-head-wrapper` / `.ant-card-head-title`. |
| `src/app/layouts/MainLayout.tsx` | Bỏ inline `borderRight: 0` trên `<Menu>` và `color` trên nút Bell để CSS `layout.css` quản lý đồng bộ. Giữ nguyên toàn bộ role labels, menu/navigation, tìm kiếm/thông báo khóa, `ErrorBoundary`, focus restoration của `ChangePasswordModal`, `collapsed`/mobile breakpoint. |
| `src/app/layouts/ThemeSwitch.tsx` | Bỏ inline `color: 'var(--text-muted)'` để dùng style `.app-header-icon-btn` trong `layout.css`. Giữ nguyên nhãn và menu chọn `Sáng`/`Tối`/`Theo hệ thống`. |
| `src/app/pages/ForbiddenPage.tsx` | Chuyển `/403` sang `.app-status-shell` / `.app-status-card` với `SupportFlowBrand`, nhãn `403`, thông điệp gốc và CTA `Về trang chủ`. |
| `src/app/pages/NotFoundPage.tsx` | Chuyển `/404` sang `.app-status-shell` / `.app-status-card` với `SupportFlowBrand`, nhãn `404`, thông điệp gốc và CTA `Về trang chủ`. |
| `src/app/router/ProtectedRoute.tsx` | Bọc trạng thái `auth.status === 'unavailable'` trong `.app-status-shell` / `.app-status-card` (bỏ import `Space` thừa). Giữ nguyên `PageLoader`, `ErrorState`, retry/logout và điều hướng. |
| `src/features/auth/components/AuthShell.tsx` *(mới)* | Khung auth hai cột kiểu Futami: cột trái có `SupportFlowBrand`, tiêu đề nhấn gạch vàng `--accent`, minh họa `<SupportFlowMascot decorative />` và chú thích có gạch xanh; cột phải có thanh tab `<Link>` (`Đăng nhập`/`Đăng ký`) và thẻ biểu mẫu bất đối xứng. Không có dữ liệu mẫu hay nút demo giả. CSS nằm trong `layout.css` để không chạm `src/app/styles.css` và giữ `arch:check` xanh. |
| `src/features/auth/components/AuthForm.tsx` | Áp dụng class `.sf-auth-submit` và placeholder rõ ràng; giữ nguyên field, validation, `autoComplete`, `inputMode`, `PASSWORD_POLICY_MESSAGE` và text nút. Không thêm icon prefix để giữ `/login` trong ngưỡng `<= 6` JS request của `route-budget.spec.ts`. |
| `src/features/auth/components/ChangePasswordModal.tsx` | Thêm `className="sf-pwd-modal"` để nhận bo góc/elevation mềm mại; giữ nguyên toàn bộ logic, validation và khôi phục focus khi nhấn `Escape`. |
| `src/features/auth/pages/LoginPage.tsx` | Bọc trong `<AuthShell mode="login">`, giữ nguyên mọi alert (`storageFailed`, `coordinationFailed`, `sessionExpired`, `loginError`), redirect `from` và hai liên kết `Đăng ký ngay` / `Quên mật khẩu?`. |
| `src/features/auth/pages/RegisterPage.tsx` | Bọc trong `<AuthShell mode="register">`, giữ nguyên heading `Đăng ký tài khoản`, lỗi đăng ký, chuyển hướng `/login` và liên kết `Đăng nhập ngay`. |
| `src/features/auth/pages/ForgotPasswordPage.tsx` | Bọc trong `<AuthShell mode="forgot">`, nâng cấp thanh 3 bước OTP (`.sf-auth-steps`) và alert mềm mại; giữ nguyên đủ 3 bước `request` → `reset` → `success`, `aria-current="step"` và liên kết `Quay lại đăng nhập`. |
| `docs/design/s4-shell-auth/*` | Lưu `baseline-git.txt`, `allowlist.txt`, `audit-s4.mjs`, ảnh & số đo `before/`, `after/` và tài liệu này. |

### Ngoại trừ tuyệt đối (không chạm từ S4)

- Ticket Workspace (`src/features/tickets/**`), Landing (`src/app/pages/LandingPage*`, `src/app/pages/landing/**`).
- Token/component dùng chung (`src/app/styles/tokens.css`, `base.css`, `styles.css`, `src/app/providers/*`, `src/shared/**`).
- Các feature khác (`knowledge`, `users`, `support-teams`, `reports`, `ai-assistance`), backend/API, auth logic, `sessionStore`, quyền, `routeConfig`, `navigationConfig`, `index.html`, `package.json`, `tsconfig*.json`.

## Ghi nhận thay đổi song song ngoài phạm vi (overlap guard)

Soát SHA-256 đối chiếu [`baseline-git.txt`](baseline-git.txt) ghi nhận 2 tệp ngoài allowlist S4 bị tác vụ song song khác sửa trong cùng worktree (không có xung đột với tệp S4):
- `src/features/tickets/styles.css` (hash đổi sang `1916A2A9A19950C4C70619555780DBE4450FF1362A557E0C80FF1E34E2AC544D`).
- `src/app/styles.css` (hash đổi sang `6C8C04DFC94FD011AD9736257CE01DCF254F7FC27E9141DF32073340C543BD2F` — sau khi tác vụ song song chuyển import CSS feature vào đây, `npm run arch:check` đã quay lại PASS).

## Các lỗi đã phát hiện & xử lý trong quá trình kiểm chứng

1. **Menu Sider thu gọn ẩn icon (`shell-agent-768-light.png`, `shell-admin-390-dark.png`):** Khi đặt `display: flex` lên `.ant-menu-item`, `.ant-menu-title-content` của AntD vẫn giữ `width: 95.69px` khiến icon bị đẩy sang `x = -25.84px`. Đã sửa bằng selector `.app-shell .app-shell-sider .ant-menu.ant-menu-inline-collapsed > .ant-menu-item > .ant-menu-title-content` ẩn thị giác theo kiểu truy cập (`clip-path: inset(50%)`, `position: absolute`, `inline-size/block-size: 1px`) và `margin: 0` trên icon. Đã chụp lại và xác nhận toàn bộ icon hiển thị đủ, căn giữa trên cả tablet `768px` và mobile `390px`.
2. **Ngân sách request JS `/login` (`route-budget.spec.ts`):** Ban đầu thêm icon `LockOutlined`/`MailOutlined`/`UserOutlined` vào `AuthForm.tsx` tách thêm 1 chunk dùng chung làm `/login` tăng lên `7` request (trần `6`). Đã bỏ các icon prefix này ở `AuthForm.tsx` và `ForgotPasswordPage.tsx` → `route-budget.spec.ts` đạt **4/4**.
3. **Focus ring trên `.ant-input-affix-wrapper`:** Focus ring ban đầu rơi vào thẻ `<input>` bên trong (`3px rgb(32,36,33)`). Đã thêm `.sf-auth-card .ant-input-affix-wrapper:has(input:focus-visible)` với `2px solid var(--focus-ring)`, `offset: 2px` và `outline: none` trên input con.
4. **Import CSS trong TSX không qua `arch:check`:** Ban đầu tách `src/features/auth/auth.css` và import trong `AuthShell.tsx`, bị `tools/check-architecture.mjs` báo `Unresolved dependency`. Đã chuyển CSS `.sf-auth*` sang `src/app/styles/layout.css` (đã nằm trong allowlist) và xóa `src/features/auth/auth.css`.

## Kết quả kiểm chứng (Node.js `v22.24.0` portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| `npx eslint` trên 11 tệp S4 `--max-warnings=0` | **PASS** | 0 lỗi, 0 cảnh báo |
| `npm run arch:check` | **PASS** | `Architecture boundaries and dependency graph: PASS` |
| `npx tsc -b --noEmit` | **PASS** | EXIT 0 |
| `npx tsc -p tests/contracts/tsconfig.json --noEmit` (và `npm run typecheck`) | **FAIL (ngoài S4)** | Chỉ có 1 lỗi sẵn có tại `src/shared/brand/SupportFlowMascot.tsx(10,27): error TS2339: Property 'env' does not exist on type 'ImportMeta'.` (tệp `shared/brand` và `tsconfig.*.json` nằm ngoài allowlist S4, không sửa). |
| `npx vite build` | **PASS** | Build thành công (`index-NCy6lXcn.js` 783,38 kB — cảnh báo chunk > 500 kB sẵn có từ baseline; `index-ArQQm2uR.css` 155,64 kB). |
| Vitest (9 tệp liên quan: Shell, Router, Theme, Auth) | **PASS (51/51)** | `MainLayout` (12), `LoginPage` (7), `RegisterPage` (3), `ForgotPasswordPage` (2), `HomePage` (4), `AuthProvider` (9), `antTheme` (5), `ProtectedRoute` (3), `ThemeModeProvider` (6). Đã chạy lại 3 tệp page auth sau lượt bỏ prefix icon. |
| Playwright `audit-s4.mjs after` (29 scenario) | **PASS** | `overflows: []`, `logoutFails: []`, `contrastFails: []`, `errScenarios: []`; `forgotStep2: ok`; `passwordModal: opened/escaped/focusRestored=true`; `systemThemeSwitch: dark→light`; `loginFocus: 2px solid rgb(33,102,71) offset 2px`; `reducedMotion: 0ms/0ms/0s/0s/none`. |
| Playwright `e2e/route-budget.spec.ts` | **PASS (4/4)** | Đạt cả 4 ngưỡng byte/request gồm cold `/login` (`<= 6` JS requests). |
| Playwright `e2e/responsive.spec.ts` | **PASS (35/35)** | Laptop/tablet/mobile light & dark, 0 cuộn ngang, 0 lỗi/cảnh báo console. |
| Playwright `e2e/session.spec.ts` | **PASS (8/8)** | Đợt đầu có 2 ca gặp lỗi chunk đổi khi build song song (`Ứng dụng vừa được cập nhật`); chạy lại đạt 8/8. |
| Playwright `e2e/mock-gaps.spec.ts` (`auth-register-ui`, `auth-password-ui`) | **PASS (2/2)** | Đầy đủ validate đăng ký và modal đổi mật khẩu. |
| Playwright `e2e/flows.spec.ts` (4 ca auth/session) | **PASS (4/4)** | `login → own tickets → detail → logout`, `expired session`, `restore error`, và `cannot be checked` (lượt đầu có race `ENOENT` đóng trace artifact, chạy lại 1 worker đạt 1/1). |

## Giới hạn còn lại

1. Lỗi `TS2339: Property 'env' does not exist on type 'ImportMeta'` ở `src/shared/brand/SupportFlowMascot.tsx(10,27)` khi chạy `tsconfig.test.json` / `tests/contracts/tsconfig.json` do cấu hình `"types"` ghi đè `vite/client` (nằm ngoài phạm vi S4).
2. Chưa chạy toàn bộ suite Vitest 93+ tệp hoặc E2E live/backend thật (chỉ kiểm thử các suite liên quan và fixture E2E).
3. Không thực hiện thao tác ghi Git (`stage`/`commit`/`push`/`PR`).
