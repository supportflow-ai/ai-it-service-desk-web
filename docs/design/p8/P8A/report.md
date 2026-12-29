# Báo cáo P8A · Enterprise Identity & Bảo mật

- **Mốc Backend:** `ai-it-service-desk` @ `28a4e4b` (PR #141, OpenAPI `tests/contracts/backend-openapi.json`: 91 paths / 101 ops / 105 schemas)
- **Môi trường kiểm thử:** Node `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64`)
- **Commit/Push:** Không thực hiện (theo yêu cầu task)
- **Phạm vi loại trừ:** Không đụng Notifications, Admin create user/department, Routing rules (P8B), hay Knowledge/Ticket filters (P8C).

## Danh sách endpoint đã nối (đối chiếu OpenAPI & C# `28a4e4b`)

| Endpoint | Method | Trạng thái | Ghi chú |
| --- | --- | --- | --- |
| `/api/auth/login` | `POST` | Đã nối | Xử lý `requiresMfa`, `mfaChallengeToken`, `mfaChallengeExpiresInSeconds`, `requiresEmailVerification`, và `403` email chưa xác minh (kèm nút gửi lại mã). |
| `/api/auth/login/mfa` | `POST` | Đã nối | Hoàn tất đăng nhập MFA bằng TOTP 6 chữ số hoặc recovery code (`useRecoveryCode`). `mfaChallengeToken` chỉ giữ trong RAM React state. |
| `/api/auth/register` | `POST` | Đã nối | Hỗ trợ `requiresEmailVerification: true` chuyển tới `/verify-email` kèm email qua router state. |
| `/api/auth/verify-email` | `POST` | Đã nối | Trang `/verify-email` đọc query `email`/`code`/`token`, xóa ngay khỏi URL bar (`replace: true`). |
| `/api/auth/resend-verification` | `POST` | Đã nối | Dùng từ cảnh báo `403` trên `/login` và trên `/verify-email` (nhận `202`). |
| `/api/auth/change-password` | `POST` | Đã nối | Dùng thêm trong `MustChangePasswordGate` khi `user.mustChangePassword === true`; sau khi đổi thành công xóa phiên và yêu cầu đăng nhập lại. |
| `/api/auth/me` | `PUT` | Đã nối | Cập nhật `fullName`, `phoneNumber`, `avatarUrl` (HTTPS validated), `clearAvatar`. |
| `/api/auth/me/avatar/upload-url` | `POST` | Đã nối | Xin presigned URL cho JPEG/PNG/WEBP ≤ 2 MB. |
| `/api/auth/me/avatar/confirm` | `POST` | Đã nối | Xác nhận sau khi upload qua `uploadToPresignedUrl` (client tách biệt không đính bearer token). |
| `/api/auth/me/avatar` | `DELETE` | Đã nối | Xóa avatar hiện tại. |
| `/api/auth/mfa/setup` | `POST` | Đã nối | Trả `secret` và `otpAuthUri` (chỉ giữ trong RAM React state). |
| `/api/auth/mfa/enable` | `POST` | Đã nối | Hiển thị `recoveryCodes` một lần duy nhất (copy/download `.txt`/acknowledge), không lưu `localStorage`/`console`. |
| `/api/auth/mfa/disable` | `POST` | Đã nối | Yêu cầu `currentPassword`, `code`, `useRecoveryCode`. |
| `/api/auth/mfa/recovery-codes/regenerate` | `POST` | Đã nối | Yêu cầu mã TOTP 6 chữ số, hiển thị bộ mã mới một lần duy nhất. |
| `/api/auth/sessions` | `GET` | Đã nối | Hiển thị thiết bị, IP, hoạt động gần nhất, hạn, nhãn `Phiên hiện tại`. |
| `/api/auth/sessions/{sessionId}` | `DELETE` | Đã nối | Thu hồi phiên; nếu là phiên hiện tại thì đăng xuất và dọn cache ngay. |
| `/api/auth/sessions/revoke-others` | `POST` | Đã nối | Đăng xuất tất cả thiết bị khác và hiển thị số phiên đã thu hồi. |
| `/api/auth/me/security-events` | `GET` | Đã nối | Hỗ trợ phân trang và lọc `eventType`, `outcome`. |
| `/api/admin/security-audit-logs` | `GET` | Đã nối | Chỉ Admin: guard `ProtectedRoute roles={['Admin']}` + check role trước khi gọi query (`enabled: isAdmin`), hỗ trợ lọc `eventType`, `outcome`, `userId`, phân trang. |

**Endpoint P8A chưa nối:** Không có.

## Tệp đã tạo mới / sửa đổi

### Sửa đổi
- `tools/architecture.mjs` (thêm policy `account: ['auth']`, `audit: ['auth', 'account']`)
- `src/app/styles.css` (nạp `features/account/styles.css`)
- `src/app/styles/layout.css` (sửa header mobile `<= 575.98px` `height: auto; flex-wrap: wrap` tránh nút tràn đè tiêu đề)
- `src/app/router/routeConfig.ts`, `src/app/navigation/navigationConfig.ts`, `src/app/router/ProtectedRoute.tsx`, `src/app/router/AppRouter.tsx`, `src/app/layouts/MainLayout.tsx`
- `src/features/auth/model/auth.types.ts`, `src/features/auth/lib/loginErrorMessage.ts`, `src/features/auth/api/authApi.ts`, `src/features/auth/hooks/authContext.ts`, `src/features/auth/hooks/AuthProvider.tsx`, `src/features/auth/hooks/useAuthMutations.ts`, `src/features/auth/pages/LoginPage.tsx`, `src/features/auth/pages/RegisterPage.tsx`, `src/features/auth/pages/lazyPages.ts`, `src/features/auth/index.ts`
- Test cập nhật: `src/app/navigation/navigationConfig.test.ts`, `src/app/router/ProtectedRoute.test.tsx`, `src/features/auth/pages/LoginPage.test.tsx`

### Tạo mới
- `src/features/auth/components/MfaChallengeStep.tsx`
- `src/features/auth/components/MustChangePasswordGate.tsx`
- `src/features/auth/pages/VerifyEmailPage.tsx`
- `src/features/auth/pages/VerifyEmailPage.test.tsx`
- `src/features/account/model/account.types.ts`
- `src/features/account/lib/avatarValidation.ts`
- `src/features/account/lib/securityLabels.ts`
- `src/features/account/api/accountContracts.ts`
- `src/features/account/api/accountApi.ts`
- `src/features/account/api/accountQueries.ts`
- `src/features/account/hooks/useAccount.ts`
- `src/features/account/components/ProfileSection.tsx`
- `src/features/account/components/RecoveryCodesPanel.tsx`
- `src/features/account/components/MfaSection.tsx`
- `src/features/account/components/SessionsSection.tsx`
- `src/features/account/components/SecurityEventsTable.tsx`
- `src/features/account/components/SecurityEventsSection.tsx`
- `src/features/account/pages/SecuritySettingsPage.tsx`
- `src/features/account/styles.css`
- `src/features/account/index.ts`
- `src/features/account/api/accountApi.test.ts`
- `src/features/account/pages/SecuritySettingsPage.test.tsx`
- `src/features/audit/api/securityAuditApi.ts`
- `src/features/audit/hooks/useSecurityAuditLogs.ts`
- `src/features/audit/pages/SecurityAuditPage.tsx`
- `src/features/audit/pages/SecurityAuditPage.test.tsx`
- `src/features/audit/index.ts`
- `e2e/identity-security.spec.ts`

## Kết quả kiểm tra thật trên Node `v22.24.0`

| Lệnh | Exit code | Ghi chú |
| --- | --- | --- |
| `npm run lint` (`eslint . --max-warnings=0 && npm run arch:check`) | `0` | 0 lỗi, 0 cảnh báo; `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` (`tsc -b && tsc -p tsconfig.test.json && tsc -p tests/contracts/tsconfig.json`) | `0` | PASS sau khi sửa prop `StatusTag` (`label`) và `noUncheckedIndexedAccess` |
| `npm run contract:check` | `0` | `Backend contract OK: 105 schemas; base 28a4e4bc3335d94a15c7d62d0d7100f97654ffac` |
| Focused Vitest (`src/features/auth src/features/account src/features/audit src/app/navigation src/app/layouts src/app/router`) | `0` (sau fix regex tên nút) | Lần 1: 100/101 pass (`ProtectedRoute.test.tsx` tìm exact `'Đăng xuất'` thay vì `/Đăng xuất/`). Lần 2 re-run 2 file sửa (`ProtectedRoute.test.tsx`, `LoginPage.test.tsx`): **15/15 pass**. |
| `npm run build` (`tsc -b && vite build`) | `0` | Build hoàn tất (3652 modules, 13.11s) |
| Playwright (`identity-security.spec.ts`, `session.spec.ts`, `flows.spec.ts`, `route-budget.spec.ts`) | `0` | **56/56 pass** (38.7s) |
| Playwright rerun `e2e/identity-security.spec.ts` (sau khi sửa `supportflow.theme` & header mobile `390px`) | `0` | **5/5 pass** (8.7s) |

## Ảnh chụp bằng chứng (không chứa secret/token)
- `docs/design/p8/P8A/screenshots/security-settings-1366-light.png`
- `docs/design/p8/P8A/screenshots/security-settings-1366-dark.png`
- `docs/design/p8/P8A/screenshots/security-settings-390-light.png`
- `docs/design/p8/P8A/screenshots/security-settings-390-dark.png`
- `docs/design/p8/P8A/screenshots/security-audit-1366-light.png`

## Ghi chú
- Đã kiểm tra ảnh chụp trực quan: cả light/dark ở 1366px và 390px hiển thị sắc nét theo token Futami × Linear, không tràn ngang, nút trên header mobile gọn trong thanh header.
- Còn lại: chưa chạy full Vitest toàn repo (chỉ focused Vitest 14 file / 101 test) và chưa thực hiện git commit/push theo đúng yêu cầu task.
- Model/effort phiên thấy: `gemini-helium`, effort `high` (Gemini Helium (High)).
