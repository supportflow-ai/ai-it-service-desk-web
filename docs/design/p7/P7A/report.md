# P7A · Review P6.5 và kiểm chứng tích hợp FE

## Kết luận

**P7A: PASS WITH CAVEATS.** Lint/architecture, typecheck, contract, full Vitest, production build và full Playwright đều thoát `0`; 4/4 route budget đạt. Caveat: build vẫn cảnh báo chunk JavaScript lớn hơn 500 kB; không ảnh hưởng exit code nhưng cần theo dõi ở P7B/P7C.

**Review P6.5: PASS.** `isAccessLostError` nhận diện 401/403/404; hai màn danh sách loại bỏ cache lỗi quyền trước khi render, bao gồm phân trang, thống kê và empty state. Lỗi 5xx vẫn giữ dữ liệu cũ kèm ErrorState/retry, retry query cấu hình có giới hạn ở AppProviders; thông báo lỗi qua normalizeError không lộ nội dung provider. Các thay đổi không thêm màu hardcode hoặc truy cập HTTP trực tiếp. Test mới bao phủ stale rows/counts, 401, empty 200 sang 403 và 500 retry. Không thấy finding chặn P7B.

## Môi trường và revision

- Node thực chạy: `v22.24.0`, portable path được prepend trước mỗi lệnh Node/npm.
- FE HEAD: `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`, nhánh `p0-dev-integration`; working tree có thay đổi chưa commit như snapshot [git-status.txt](git-status.txt). Không sửa source/test/config.
- BE HEAD: `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`; clean, nhánh `p0-dev-integration`.
- Phiên hiển thị cấu hình `model=gpt-6-luna`, `effort=high`.

## Findings

| ID | Mức độ | File/dòng | Mô tả | Khuyến nghị |
|---|---|---|---|---|
| P7A-01 | Thấp | `dist/assets/index-ZC9SnPg5.js` | Entry 780,806 bytes; Vite cảnh báo chunk vượt 500 kB. | Đưa theo dõi chunk vào P7B/P7C; chỉ tách chunk nếu đo được lợi ích và giữ ngân sách. |

## Lệnh và kết quả tuần tự

| Bước | Lệnh | Exit | Duration | Kết quả |
|---|---|---:|---:|---|
| Git/manifest | `git rev-parse`, `git status --short --branch`, `git diff --check` | 0* | — | BE clean; FE dirty được ghi lại. `diff --check` in cảnh báo whitespace/line ending, gồm blank line cuối `src/app/styles/layout.css`; không ngăn kiểm tra tích hợp. |
| Lint | `npm run lint` | 0 | 13.18s | ESLint và `arch:check` PASS. [lint.log](lint.log) |
| Typecheck | `npm run typecheck` | 0 | 23.51s | App/test/contracts. [typecheck.log](typecheck.log) |
| Contract | `npm run contract:check` | 0 | 0.78s | 105 schemas, đúng BE snapshot. [contract-check.log](contract-check.log) |
| Full Vitest | `node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=verbose --reporter=json --outputFile.json=docs/design/p7/P7A/vitest-results.json` | 0 | 607.74s | 97/97 files, 779/779 passed, 0 failed, 0 skipped. [vitest.log](vitest.log), [vitest-results.json](vitest-results.json) |
| Build | `npm run build` | 0 | 20.87s | Thành công; cảnh báo chunk >500 kB. [build.log](build.log) |
| Full E2E | `npm run test:e2e` | 0 | 123.15s | 135 passed, 0 failed. [playwright.log](playwright.log) |
| Route metrics | `node node_modules/@playwright/test/cli.js test e2e/route-budget.spec.ts --reporter=json` | 0 | 6.56s | Chạy lại 4 phép đo để lưu attachment JSON đầy đủ. [route-budget.log](route-budget.log) |

`git diff --check` không sạch hoàn toàn (whitespace/CRLF warnings); lệnh kết quả cuối là 0. Snapshot lưu lệnh và output; đây không phải thay đổi do phiên này.

## Test và bundle so với P5

| Chỉ số | P5A/P5B | P7A | Chênh lệch |
|---|---:|---:|---:|
| Vitest files | 93/93 | 97/97 | +4 files |
| Vitest tests | 673/673 | 779/779 | +106 tests |
| Entry raw | 779,053 B | 780,806 B | +1,753 B (+0.23%) |
| Entry gzip | — | 251.33 kB | P7A |

Phần tăng test đến từ BE-sync/Auth compatibility, P6A, P6B, WorkspaceAiPanels wiring, P6C/RAG và P6.5; full run đạt toàn bộ. P5B ghi entry raw 779.053 B; P7A lấy kích thước thực file từ build.

### Route budget (cold production preview)

| Route | JS giải mã | Ngưỡng | JS requests | Ngưỡng | Kết quả |
|---|---:|---:|---:|---:|---|
| `/` | 1,049,623 B | 1,100,000 B | 7 | 8 | PASS |
| `/login` | 1,021,663 B | 1,100,000 B | 6 | 6 | PASS |
| `/requester-dashboard/tickets` | 1,289,246 B | 1,350,000 B | 8 | 11 | PASS |
| `/requester-dashboard/tickets/:id` | 1,174,696 B | 1,250,000 B | 15 | 18 | PASS |

## Playwright coverage và readiness

Full run: **135/135 passed**. Các suite `flows`, `session`, `responsive`, `attachments`, `knowledge`, `knowledge-reader`, `support-teams`, `mock-gaps`, bốn route budgets và `rag-suggestions` đều nằm trong lệnh `npm run test:e2e`; route budget được tính một lần trong tổng 135. Báo cáo list ghi rõ 4 route budget pass.

**P7B:** sẵn sàng chạy visual/a11y `63+21+34+10`; không có failure tích hợp đang chặn.

**P7C:** sẵn sàng cho live check và release manifest. Ghi nhận FE tree đang dirty và cảnh báo chunk >500 kB để manifest/release check dùng đúng revision và theo dõi bundle.

## Bằng chứng

- [git-status.txt](git-status.txt)
- [lint.log](lint.log), [typecheck.log](typecheck.log), [contract-check.log](contract-check.log)
- [vitest.log](vitest.log), [vitest-results.json](vitest-results.json)
- [build.log](build.log), [playwright.log](playwright.log), [route-budget.log](route-budget.log)
- Các `*-meta.txt` lưu duration và exit code thực.
