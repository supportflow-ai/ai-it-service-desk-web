# Rà soát độc lập P8A — 2026-12-24

## Kết luận: PASS WITH CAVEATS

Các cổng tự chạy đều thành công; OpenAPI snapshot được xác nhận đúng mốc `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`. E2E xác nhận luồng MFA, email verification, gate đổi mật khẩu, audit role và cả 4 route budget đều đạt. Chưa đủ bằng chứng để tuyên bố diff sạch/chỉ thuộc P8A: working tree có nhiều thay đổi/tệp untracked ngoài phạm vi này và báo cáo triển khai là tài liệu tường thuật, không có baseline P7A định lượng kèm theo.

## Phạm vi và findings

| ID | Mức độ | File/dòng | Mô tả | Khuyến nghị |
|---|---|---|---|---|
| R-01 | Medium | `git status --short --branch` (repo) | Working tree có rất nhiều thư mục/tệp untracked từ P0–P7, theme pack, `.serena` và `docs/design/p8`; không thể quy toàn bộ trạng thái sang P8A. Phần tracked diff gồm 21 tệp, trong đó `tools/architecture.mjs` và app/auth. Không thấy thay đổi backend hoặc snapshot contract tracked trong diff. | Trước khi chốt/merge, đối chiếu manifest allowlist của P8A với baseline sạch; giữ các artifact ngoài task tách biệt. |
| R-02 | Low | `dist/assets/index-jJEjzxL1.js` (build output) | Build đạt nhưng phát cảnh báo chunk >500 kB. JS lớn nhất 807.24 kB (gzip 259.12 kB), cao hơn số P7A 780,806 B được nêu trong đề bài; tăng xấp xỉ 26.4 kB (~3.4%). | Theo dõi ngân sách chunk và cân nhắc tách dependency/route trong công việc hiệu năng riêng. |
| R-03 | Low | `docs/design/p7/P7A/route-budget-meta.txt` | Tệp bằng chứng P7A hiện chỉ ghi exit/duration, không có payload 4 route; vì vậy không xác nhận được mức tăng/giảm từng route so với P7A. | Lưu JSON đầy đủ của route-budget cho lần baseline tiếp theo. |

## Đối chiếu độc lập

- P8A paths trong OpenAPI snapshot khớp các endpoint được nêu trong report: login/MFA, verify/resend, profile/avatar, MFA setup/enable/disable/regenerate, sessions, security events và admin audit. `contract:check` xác nhận 105 schemas và đúng backend base SHA. P8B/P8C endpoints không được thêm vào danh sách P8A; không thấy sửa backend hay `tests/contracts/backend-openapi.json` trong tracked diff.
- Rà soát mã: MFA challenge giữ trong React state; verify-email lấy query rồi replace URL; avatar chỉ nhận MIME JPEG/PNG/WEBP <=2 MiB và URL HTTPS, từ chối scheme khác, protocol-relative và credentials; recovery codes chỉ render/copy/download trong panel, có cảnh báo một lần và không dùng storage/log. Không thấy UI gọi HTTP trực tiếp trong các tệp đã rà.
- `ProtectedRoute` giữ nút logout ở trạng thái lỗi kiểm tra session, redirect `mustChangePassword` vào gate và kiểm tra role; E2E cho phép logout trong gate và xác nhận non-Admin bị từ chối trước request audit. Rủi ro redirect vô hạn không tái hiện trong các luồng chạy.
- `390px` light/dark và `1366px` light/dark security settings được kiểm tra bởi E2E `identity-security.spec.ts`; test thành công. Screenshot là bằng chứng trong repo, chưa thực hiện phân tích pixel độc lập tại lượt này.
- Lint/architecture pass xác nhận boundary dependency. Các file P8A được report liệt kê có dưới 300 dòng theo rà soát danh sách; phạm vi phân tán qua auth/account/audit/app nhưng không lan sang notifications, routing rules, knowledge hay ticket filters.

## Các lệnh kiểm tra

Node portable được prepend vào PATH; `node -v` trả `v22.24.0`. Chạy tuần tự, thời gian đo thực tế xấp xỉ:

| Lệnh | Exit | Thời lượng | Kết quả |
|---|---:|---:|---|
| `npm run lint` | 0 | 13.7 s | PASS; ESLint và arch:check |
| `npm run typecheck` | 0 | 24.8 s | PASS; app/test/contracts |
| `npm run contract:check` | 0 | 1.0 s | PASS; 105 schemas, backend snapshot #141 |
| `npx vitest run src/features/auth src/features/account src/features/audit src/app/navigation src/app/layouts src/app/router` | 0 | 101.2 s | PASS; 14 files, 101 tests |
| `npm run build` | 0 | 17.7 s | PASS; 3,652 modules; chunk warning >500 kB |
| `npx playwright test e2e/identity-security.spec.ts e2e/session.spec.ts e2e/flows.spec.ts e2e/route-budget.spec.ts` | 0 | 37.4 s | PASS; 56/56 |

Không skip cổng nào. Không chạy Vitest, build và Playwright đồng thời.

## Route budget sau P8A

Tất cả 4 test `cold` pass. Payload JS/transfer lấy từ attachment của lần E2E độc lập hiện tại; baseline P7A từng route không có trong metadata đã lưu nên cột so sánh không thể kết luận.

| Route | JS bytes | Transfer bytes | Budget test | So với P7A |
|---|---:|---:|---|---|
| `/` | 1,021,663 | 331,477 | PASS | Không đủ baseline |
| `/login` | 1,021,663 | 331,477 | PASS | Không đủ baseline |
| `/requester-dashboard/tickets` | 1,289,246 | 418,782 | PASS | Không đủ baseline |
| `/requester-dashboard/tickets/10000000-0000-0000-0000-000000000001` | 1,174,696 | 388,119 | PASS | Không đủ baseline |

## Sẵn sàng

P8A có thể được chốt về chức năng với caveat về diff hygiene và thiếu baseline định lượng per-route. Có thể bắt đầu P8B // P8C song song nếu mỗi nhánh bám contract/backend snapshot `28a4e4b` và giữ phạm vi tách biệt; nên làm rõ trạng thái các artifact untracked trước thao tác tích hợp.

Model/effort quan sát được trong phiên: `gpt-6-luna`, `high` (theo cấu hình dispatch hiển thị trong preamble).
