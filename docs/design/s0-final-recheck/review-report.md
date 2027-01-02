# Rà soát độc lập S0 — lượt chạy lại

**VERDICT: `NOT_VERIFIED` — chưa đủ cơ sở quyết định chuyển S1.**

## Môi trường và phạm vi

Đã đọc quy tắc repo và report nghiệm thu trước. Dùng Node `v22.24.0` qua đường dẫn absolute đã chỉ định, npm CLI `11.20.0`; không tải/cài runtime hoặc đổi cấu hình. Trước suite ghi CPU 39%, trước Vitest ghi 44%, trong thời gian chạy dao động 35–50%; đây chỉ là thông tin môi trường, không phải điều kiện dừng. Không chạy đồng thời suite/build dự án.

Diff ban đầu 84 tệp tracked, 2.973 insertions / 1.636 deletions; không sửa source/test/config và không stage/commit/reset. `git diff --check` PASS. Hai SVG giữ nguyên, SHA-256 khớp report cũ: favicon `0E6241B6BB0BDC48EDD46CC4DF410DB1DF4B6BCA5C9EF5EDF77228531832DBC5`; mascot `D63DA022DA21CD412EBAD6E2AFF6DD1C12D04EEF00CAC98A6A20EF34D26F59FA`.

## Sáu cổng

| Cổng | Kết quả | Bằng chứng |
| --- | --- | --- |
| 1. Scope/bất biến | Một phần PASS | Diff check và hash SVG PASS; phạm vi diff tồn tại từ trước, cần đối chiếu allowlist để kết luận đầy đủ. |
| 2. Lint, architecture, typecheck, contract, build | 4/4 PASS | Log `lint.log`, `typecheck.log`, `contract-check.log`, `build.log`; contract 77 schema. Build giữ warning chunk Vite. |
| 3. Full Vitest | PASS | 93/93 tệp, 670/670 test; `--maxWorkers=1`, exit 0, 3.019,43 giây trong Vitest (3.023,12 giây tổng lệnh). Log nguyên lượt `vitest-full-first.log`. Không có fail nên không có ca fail để phân tích riêng. |
| 4. E2E fixture | PASS | Lệnh `npm run test:e2e`: 118/118 pass, 5 phút, exit 0; `e2e-full-first.log`. Đây là fixture/intercept theo config, không ghi DB/live. Bao gồm responsive, route budget (4), Users/Departments, AI Triage fixture. |
| 5. Chromium 63+21, 34 tuyến, a11y/keyboard/Users | Chưa hoàn tất | E2E mặc định 118 pass có responsive 35 và route-budget 4; chưa phải matrix 63+21/34 tuyến. Harness `playwright.matrix.config.mjs`, `a11y-measure.spec.mjs` và harness Users bổ sung từ evidence cũ không còn trên đĩa, nên không thể gọi chạy lại. Các log/số trước trong report cũ chỉ là bằng chứng lượt trước. |
| 6. Live FE/proxy/BE/DB/AI readiness | SKIPPED | Ports 4173/4175/4176/5173/5000/8000 đều `no-listener` tại snapshot. `docker info` không kết nối được `dockerDesktopLinuxEngine`. Không khởi động/dừng dịch vụ, không OTP/secrets, không truy cập DB; live FE/proxy/BE/DB/AI chưa xác minh. |

## Users, keyboard và giới hạn RAG

E2E fixture lượt này chứa các luồng Admin Users/Departments và pass trong tổng 118 test; fixture chặn network, không tạo ghi DB. Chưa chạy bổ sung browser harness để xác nhận thao tác retry/role/status/department theo click/keyboard thật. Chưa retest riêng 6 modal Escape/focus, keyboard logout 360/390, contrast Landing/AI-RAG/Triage hoặc reduced motion lượt này; report trước có số nhưng không được tính lại. RAG route fixture cũ trả `result=null`; citation component cô lập dùng dữ liệu giả, do đó integrated citation/AI không được chứng minh.

## Kết luận S0

Static/build, full Vitest và E2E fixture đều PASS. Matrix/browser acceptance chi tiết và live readiness còn thiếu; vì vậy verdict không thể nâng lên ACCEPTED và không phải quyết định chuyển S1. Cần khôi phục/chạy lại các harness matrix, accessibility, keyboard, Users và chỉ đọc live probe khi dịch vụ có sẵn; không triển khai S1 trong lượt này.

## Evidence mới

`environment.txt`, `vitest-environment.txt`, `cpu-before-vitest.txt`, `lint.log`, `typecheck.log`, `contract-check.log`, `build.log`, `diff-check.txt`, `vitest-full-first.log`, `e2e-full-first.log`, `live-ports.txt`, `docker-readiness.txt`.
