# Báo cáo đồng bộ Backend `origin/dev` và vá tương thích Auth trước P6B

- Ngày thực hiện: 2026-12-24
- Mô hình/mức suy luận theo cấu hình phiên: `gemini-helium` / `high` (Gemini Helium, effort High)
- Phiên bản Node thực tế: `v26.13.0` (`C:\Program Files\nodejs\node.exe`). Đã kiểm tra PATH và các thư mục `nvm`/`fnm`/`volta`/`asdf`/`mise`/`scoop` nhưng máy không cài sẵn Node `22.24.0`, nên các lệnh được chạy trên `v26.13.0`.

## 1. Đồng bộ Backend (`ai-it-service-desk`)

- Nhánh làm việc: `p0-dev-integration` (working tree sạch, không push, không đụng `main`/`staging`).
- Fast-forward (`git merge --ff-only origin/dev`):
  - `old HEAD`: `4cc3264c818ec82cd83995b442449c40c65a186f`
  - `new HEAD`: `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`
- Các PR/commit đi vào:
  - `28a4e4b` Merge PR #141 (`feat/identity-auth-hardening`)
  - `554339a` Merge PR #139 (`feat/be-modules-upgrade`)
  - `73567ae` Merge PR #137 (`feature/publish-main-release-candidate`)

## 2. Cập nhật hợp đồng OpenAPI và tài liệu nền (`ai-it-service-desk-web`)

- Sao chép `ai-it-service-desk/contracts/backend/openapi-baseline.json` → `tests/contracts/backend-openapi.json`.
- `synthetic.json` không đổi (`sha256`: `13c330ecc2cc0533a85d72b73808797a8ea2a6c915d21ae02417a6319ea89a20`).
- Cập nhật `tests/contracts/backend-source.json`:
  - `sourceState`: `Backend origin/dev committed snapshot (PR #141)`
  - `baseCommit`: `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`
  - `sha256` (chuẩn LF): `73030aac2a2294ebc613f83e388fb099ca3b328b1c640b50e8ae305ae4523a69`
- Chạy `npm run contract:generate` tái tạo `tests/contracts/backend.generated.ts` (105 schemas).
- Cập nhật `docs/architecture/api-baseline.md` với mốc `28a4e4b` (91 paths, 101 operations, 105 schemas; tăng 24 paths, 28 operations, 28 schemas so với snapshot trước `3527dc3` gồm 67 paths / 73 operations / 77 schemas; đổi 7 operations và 9 schemas; không xóa endpoint/schema nào).
- Đối chiếu `GET /api/tickets/{id}/rag-suggestions`: chỉ đổi mô tả runtime (pgvector RAG khi bật, vẫn trả `NoEvidence` với `answer: null`, `citations: []` khi tắt/thiếu bằng chứng). Schema `RagSuggestionView`, tham số `id` và các mã `200/401/403/404` không đổi — checkpoint P6A không bị gãy.

## 3. Vá tương thích tối thiểu Auth / Session / User types

- `src/features/auth/model/auth.types.ts`: bổ sung các trường tùy chọn nullable trên `User` (`phoneNumber`, `departmentId`, `departmentName`, `avatarUrl`, `emailConfirmed`, `mfaEnabled`, `mustChangePassword`).
- `src/features/auth/lib/loginErrorMessage.ts`:
  - Thêm hằng `EMAIL_NOT_VERIFIED_MESSAGE`, `MFA_REQUIRED_MESSAGE`, `LOGIN_EMAIL_VERIFICATION_CODE` (`email-verification-required`), `LOGIN_MFA_REQUIRED_CODE` (`mfa-required`).
  - Ánh xạ mã lỗi và HTTP `403` sang thông điệp tiếng Việt thân thiện, không lộ lỗi thô từ backend/provider.
- `src/features/auth/api/authApi.ts`:
  - `isUser()`: xác thực kiểu cho các trường tùy chọn mới (chấp nhận `undefined`, `null`, hoặc đúng kiểu nguyên thủy), bảo toàn nguyên vẹn giá trị trên đối tượng `User` (bao gồm `mustChangePassword: true`).
  - `readAuth(value, { allowChallenges })`: chỉ khi `allowChallenges: true` (riêng `authApi.login`), nếu `requiresEmailVerification === true` hoặc `requiresMfa === true` thì ném `AppError` có mã riêng (`email-verification-required` / `mfa-required`) thay vì `invalid-response` và không trả phiên rỗng/hỏng, không lộ `mfaChallengeToken`. `refresh` vẫn giữ `allowChallenges` tắt nên từ chối challenge như `invalid-response`.
  - `authApi.login()`: bắt HTTP `403` và chuyển thành `AppError` (`kind: 'http'`, `status: 403`, `code: 'email-verification-required'`, giữ `traceId`, thông điệp cố định tiếng Việt).
  - Không thay đổi luồng `login`/`refresh`/`me` bình thường, không lưu phiên khi đăng nhập lỗi hoặc gặp challenge.
- `src/features/users/model/user.types.ts` và `src/features/users/api/userApi.ts`: bổ sung và kiểm tra tùy chọn 6 trường mới trên `AdminUserRow` (`departmentId`, `departmentName`, `avatarUrl`, `emailConfirmed`, `mfaEnabled`, `mustChangePassword`) mà không làm gãy fixture cũ.

## 4. Danh sách tệp đã tạo/sửa trong `ai-it-service-desk-web`

### Tạo mới
- `src/features/auth/api/authApi.compat.test.ts` (6 test case MSW)
- `docs/design/p6/BE-sync-auth-compat/report.md` và các tệp log/JSON bằng chứng đi kèm

### Cập nhật
- `tests/contracts/backend-openapi.json`
- `tests/contracts/backend-source.json`
- `tests/contracts/backend.generated.ts`
- `docs/architecture/api-baseline.md`
- `src/features/auth/model/auth.types.ts`
- `src/features/auth/lib/loginErrorMessage.ts`
- `src/features/auth/api/authApi.ts`
- `src/features/auth/hooks/AuthProvider.test.tsx`
- `src/features/auth/pages/LoginPage.test.tsx`
- `src/features/users/model/user.types.ts`
- `src/features/users/api/userApi.ts`
- `src/features/users/api/userApi.test.ts`

### Xác nhận ràng buộc phạm vi
- Không stage, commit, push, PR hay reset/stash trong `ai-it-service-desk-web`.
- Không sửa `src/features/ai-assistance/components/rag/WorkspaceRagPanel.tsx` (P6B).
- Không sửa/mất tệp checkpoint P6A (`src/features/ai-assistance/...`, `docs/design/p6/P6A/...`).

## 5. Kết quả kiểm tra (exit code thật)

| Lệnh kiểm tra | Exit code | Tóm tắt kết quả | Tệp bằng chứng |
| --- | ---: | --- | --- |
| `node -v` | `0` | `v26.13.0` (không có Node `22.24.0` trên máy) | `node-version.log` |
| `npm run contract:check` | `0` | `Backend contract OK: 105 schemas; base 28a4e4bc3335d94a15c7d62d0d7100f97654ffac; Backend origin/dev committed snapshot (PR #141).` | `contract-check.log` |
| `node tools/backend-contract.mjs --backend-file ..\ai-it-service-desk\contracts\backend\openapi-baseline.json` | `0` | Khớp 100% với OpenAPI và `synthetic.json` của backend `28a4e4b` | `contract-check-cross-repo.log` |
| `npm run typecheck` | `0` | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` đều pass | `typecheck.log` |
| `npm run lint` | `0` | `eslint . --max-warnings=0` + `arch:check` đều pass | `lint.log` |
| `npm run arch:check` | `0` | `Architecture boundaries and dependency graph: PASS` | `arch-check.log` |
| `npx vitest run src/features/auth src/features/users/api/userApi.test.ts src/features/ai-assistance --reporter=default --reporter=json --outputFile=...` | `0` | `24/24` test files, `234/234` tests pass (gồm cả P6A `ai-assistance`) | `vitest-focused.log`, `vitest-focused.results.json` |

Ghi chú log: trong test có sẵn `LoginPage.test.tsx > shows the expiry notice after the server ended the session, and drops it once signed in again`, MSW ghi một stderr cảnh báo `GET http://localhost/api/auth/me` chưa có handler (không làm fail test, không thuộc thay đổi đợt này).

## 6. Phần hoãn sang giai đoạn sau / Chưa kiểm tra

- **Chưa kiểm tra trên Node `22.24.0`** (máy hiện chỉ có `v26.13.0`).
- **Chưa kiểm tra e2e/Playwright hoặc backend live** trong phạm vi tác vụ này; toàn bộ unit/integration check chạy qua MSW.
- **P6B**: nối `WorkspaceRagPanel.tsx` với hook `useTicketRagSuggestions` (không sửa trong đợt này).
- **P8 (hoãn theo kế hoạch)**:
  - Toàn bộ màn hình/luồng MFA (`login/mfa`, `mfa/setup|enable|disable|recovery-codes/regenerate`).
  - Màn hình xác minh email (`verify-email`, `resend-verification`) và tương thích challenge trên `register`.
  - Redirect cưỡng bức khi `mustChangePassword: true` (hiện mới chỉ bảo toàn cờ trên object `User`/session cache).
  - Hồ sơ/avatar (`me/avatar/*`), quản lý phiên (`sessions/*`), nhật ký bảo mật (`me/security-events`, `admin/security-audit-logs`).
  - Notifications (4 ops), Category routing rules (3 ops).
  - Admin tạo user (`POST /api/admin/users`), cập nhật phòng ban (`PUT /api/users/{id}/department`), lọc phòng ban trên `GET /api/admin/users`.
  - Knowledge visibility, xóa/unarchive và bình chọn hữu ích.
  - Các bộ lọc mới của `GET /api/tickets/me` và `GET /api/tickets/queue`.
