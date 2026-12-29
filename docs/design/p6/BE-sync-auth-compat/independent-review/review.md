# Review độc lập: đồng bộ BE origin/dev và vá Auth trước P6B

- Ngày: 2026-12-24
- Kết luận: **PASS WITH CAVEATS**
- Môi trường: Node `v26.13.0` (`C:\Program Files\nodejs\node.exe`). Không tìm thấy Node `22.24.0` trong runtime đang dùng; kết quả kiểm tra chưa được xác nhận trên phiên bản Node ưu tiên đó.
- Model/effort phiên worker được cấu hình: `gpt-6-luna` / `high`.

## Tổng quan

Các thay đổi contract và Auth/User được review không có lỗi chức năng xác định trong phạm vi yêu cầu. Contract frontend khớp byte-for-byte sau parse JSON với OpenAPI backend; các kiểm tra bắt buộc đều pass. Backend repo đang sạch tại đúng commit yêu cầu. Có caveat về frontend working tree: nhiều file ngoài phạm vi và tệp P6A mới vẫn hiện dirty/untracked; không thể quy kết các thay đổi đó cho worker được review. `WorkspaceRagPanel.tsx` không có diff hoặc trạng thái modified; thư mục `docs/design/p6/P6A/` đang untracked, nên git không thể chứng minh nội dung đó vốn có hay không bị ghi đè trước lúc review.

## Findings

| ID | Mức độ | File/dòng | Mô tả | Khuyến nghị |
|---|---|---|---|---|
| C1 | Caveat | `ai-it-service-desk-web` working tree | Working tree chứa nhiều thay đổi ngoài các tệp Auth/contract được giao (landing/theme/layout, tickets, knowledge, reports, support teams...) cùng các file mới. Ngoài ra `docs/design/p6/P6A/` và một số tệp AI/RAG xuất hiện untracked. Không có diff ở `src/features/ai-assistance/components/rag/WorkspaceRagPanel.tsx`; không thể xác định nguồn gốc hoặc tính nguyên vẹn lịch sử của nội dung untracked chỉ qua git status. | Trước khi tích hợp, chủ sở hữu workspace nên xác nhận/đóng gói riêng các thay đổi ngoài phạm vi và xác nhận checkpoint P6A thuộc đúng work item. Không gộp hoặc xóa các file đó dựa trên review này. |
| C2 | Caveat | Môi trường kiểm tra | Máy chỉ cung cấp Node `v26.13.0`; không có xác nhận chạy lại bằng `v22.24.0`. | Chạy lại các lệnh trên Node `22.24.0` trong môi trường CI/đích trước khi phát hành nếu phiên bản đó là yêu cầu bắt buộc. |

Không phát hiện finding cần rework trong Auth/User compatibility: 403 được ánh xạ thành lỗi có mã và thông báo cố định tiếng Việt; challenge 200 không tạo session rỗng; các trường optional được kiểm tra kiểu và được giữ lại, gồm `mustChangePassword`. Diff Auth/User dùng API client ở lớp API; không thấy HTTP call trong UI, import cross-feature mới hay hardcode màu trong các diff review. `npm run lint` (bao gồm `arch:check`) cũng pass.

## Kiểm tra backend repo

- `git status --short --branch`: `## p0-dev-integration`, sạch.
- `git rev-parse HEAD`: `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`.
- Commit hiện tại là merge PR #141; không thấy commit/push thừa trong thao tác review.

## Contract và tài liệu

Đã đọc `docs/design/p6/BE-sync-auth-compat/report.md`. SHA-256 của `ai-it-service-desk/contracts/backend/openapi-baseline.json`, tính trên bytes file, là `73030aac2a2294ebc613f83e388fb099ca3b328b1c640b50e8ae305ae4523a69`; giá trị này khớp `tests/contracts/backend-source.json` và được nêu trong `docs/architecture/api-baseline.md`. JSON contract FE bằng JSON parse của backend baseline (`deepEqual=true`), với commit `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`, 91 paths, 101 operations và 105 schemas.

`GET /api/tickets/{id}/rag-suggestions` vẫn có tham số path `id` dạng UUID bắt buộc, response `200` tham chiếu `RagSuggestionView`, cùng mã `401/403/404`; chỉ mô tả runtime được cập nhật. `WorkspaceRagPanel.tsx` không có diff. Checkpoint P6A xuất hiện untracked trong repo hiện tại nên trạng thái tracked diff không thể xác nhận lịch sử của nó.

## Review Auth/User

Đã đọc toàn bộ diff các file `authApi.ts`, `loginErrorMessage.ts`, `auth.types.ts`, `user.types.ts`, `userApi.ts` và test liên quan (`authApi.compat.test.ts`, `AuthProvider.test.tsx`, `LoginPage.test.tsx`, `userApi.test.ts`).

- `POST /api/auth/login` 403 tạo `AppError` với `kind: http`, `status: 403`, code `email-verification-required` và thông báo tiếng Việt cố định. Body/provider text không được đưa vào thông báo.
- Login 200 với `requiresMfa` hoặc `requiresEmailVerification` kiểm tra challenge trước khi parse token/user và ném lỗi typed riêng; không trả auth response rỗng. AuthProvider test xác nhận trạng thái anonymous và storage không nhận token/session rỗng. Thông báo MFA nói rõ tính năng nhập mã chưa hỗ trợ.
- Optional string/boolean fields chấp nhận `undefined`, `null` hoặc kiểu tương ứng; kiểu sai bị từ chối. `User` và `AdminUserRow` giữ nguyên các giá trị đã xác thực, bao gồm `mustChangePassword`.
- Không thấy vi phạm kiến trúc mới trong diff được review. Đây là lớp tương thích tối thiểu; MFA, email verification flow và forced password-change redirect vẫn là phần việc sau, như báo cáo triển khai đã nêu.

## Lệnh kiểm tra tự chạy

Chạy tuần tự trên Node `v26.13.0`; exit code lấy từ tiến trình thật.

| Lệnh | Exit code | Kết quả |
|---|---:|---|
| `npm run contract:check` | 0 | Contract OK: 105 schemas; base commit đúng `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`. |
| `npm run lint` | 0 | ESLint không warning/error; `arch:check` báo `Architecture boundaries and dependency graph: PASS`. |
| `npm run typecheck` | 0 | `tsc -b`, test config và contract config pass. |
| `npx vitest run src/features/auth src/features/users src/features/ai-assistance --reporter=default` | 0 | 27/27 test files, 240/240 tests pass. Có stderr MSW trong test expiry notice do request `GET /api/auth/me` không có handler; test vẫn pass và hiện tượng đã được ghi trong report triển khai. |

## Sẵn sàng P6B

**Sẵn sàng chuyển sang P6B có điều kiện.** Contract/backend pin và Auth/User compatibility đã qua các kiểm tra cục bộ, P6A không có tracked diff bị phát hiện, và `WorkspaceRagPanel.tsx` chưa bị sửa. Trước khi bắt đầu tích hợp trong workspace này, cần làm rõ/quản lý riêng tập thay đổi frontend dirty ngoài phạm vi và xác nhận checkpoint P6A untracked; đồng thời ghi nhận Node `v26.13.0` là caveat cho tới khi CI/đích chạy trên phiên bản Node yêu cầu.
