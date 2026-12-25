# Kiểm chứng độc lập P0–P4, F1/F2/F3 — ROUND 2

**VERDICT: `REWORK_REQUIRED`**

Kiểm chứng trên Node `v22.24.0`, `HEAD d89bcab`, nhánh `p0-dev-integration`. Không sửa mã nguồn và không ghi Git; evidence R2 được lưu riêng trong thư mục này. Verdict bị chặn bởi một nhãn Triage tràn khỏi card ở 1366×768 và hai lỗi trong lượt Vitest toàn repo; hai điều này độc lập với 0 tràn ngang ở document và 96/96 E2E PASS.

## Môi trường và phạm vi

| Nhóm | Tệp tracked | Tệp mới trong mã/asset | Ghi chú |
| --- | ---: | ---: | --- |
| F1 — landing, theme, brand | 20 | 9 | Gồm `index.html`, theme provider, Landing, 5 tệp brand, `antTheme` và 2 SVG. |
| F3 — bốn test được nêu | 4 | 0 | `userEvent.setup()`/`actor.paste(...)`. |
| P1–P4 còn lại | 59 | 3 | Git không lưu nhãn phase nên không tách được chắc chắn P1/P2A/P2B/P3/P4 theo commit. |
| **Tổng thay đổi mã/asset được phân nhóm** | **83** | **12** | Cây làm việc có thêm tài liệu/evidence và Komorebi untracked ngoài các nhóm trên. |

`scope-audit.json` ghi nhận HEAD/branch đúng, 83 tracked paths và 0 đường dẫn bị cấm trong danh sách diff. Kiểm tra riêng 7 `src/features/*/index.ts`, `e2e/**`, `tests/**`, `tools/**`, package manifests, tsconfig và Vite/Vitest config cho kết quả không có diff; không có sửa ở repo BE/AI/infra. Hai SVG `public/supportflow-favicon.svg` và `public/supportflow-mascot.svg` nằm ngoài allowlist đường dẫn liệt kê ban đầu, dù được dùng lần lượt bởi favicon và component Futami; ghi nhận `SCOPE-01` mức P2.

Komorebi ZIP có 24 mục; bản giải nén cũng 24 mục, tên và SHA-256 đều khớp (`docs/design/p0-p4-final-evidence/komorebi-integrity.json`). `LandingPage.tsx` 103 dòng, thư mục `landing/` 7 file nguồn, `AdminUsersPage.tsx` 281 dòng. Bốn test F3 giữ nguyên số dòng có `expect(...)` theo từng file (24/24, 19/19, 15/15, 4/4); diff không xóa assertion, không đổi timeout test và các timeout `5000` còn nguyên khi thay `userEvent.click` bằng `actor.click`. `git diff --check` không có lỗi whitespace; Git in cảnh báo chuyển LF→CRLF cho một số file Windows.

Diff không chạm các đường dẫn bảo vệ; các điều kiện cache 403/404 tại `RequesterDashboard`/`TicketListPage`, RBAC/auth/session, `Idempotency-Key`, `revision`/409 không bị thay đổi trong lượt này. Đây là kiểm tra bất biến source/diff, không phải xác nhận backend thật.

## Kết quả sáu cổng

| Cổng | Kết quả R2 | Bằng chứng |
| --- | --- | --- |
| 1. Phạm vi, bất biến, diff | **Đạt có ghi nhận phạm vi** | `scope-audit.json`, `git-diff-stat.txt`, `git-diff-check.txt`; hai SVG ngoài allowlist là `SCOPE-01`. |
| 2. Lint, typecheck, contract, build | **4/4 PASS**, khoảng 57.4 giây tổng | Lint 12.2s; typecheck 24.5s; contract 77 schema 0.5s; build 20.2s. Bundle lớn nhất `783.13 kB` (gzip `252.46 kB`), Vite cảnh báo vượt ngưỡng 500 kB. |
| 3. Full Vitest | **91/93 file PASS; 668/670 test PASS; 2 fail**, 727.06s trong log | Fail `AdminUsersPage.test.tsx` ở “blocks editing on failure and incomplete data, then retries”; verbose chạy file riêng PASS 4/4. Fail `DepartmentsPage.test.tsx` do timeout 30s; chạy diagnostic riêng `--testTimeout=90000` PASS 1/1 sau khoảng 60.7s. Cả hai nằm ngoài hai ca P0 được phép tại `TicketWorkspacePage.test.tsx`; coi là lỗi/độ ổn định chưa phân loại trong full run, không miễn trừ theo baseline. |
| 4. E2E fixture | **96/96 PASS**, khoảng 217.5s; 0 console error trong lượt Chromium R2 | `responsive` 35, `flows` 39, `knowledge` 4, `knowledge-reader` 5, `support-teams` 3, `attachments` 6, `route-budget` 4. Bốn route-budget đã nằm trong tổng 96. `responsive` log ghi nhận listener live thay đổi trong lúc chạy; worker này không dừng dịch vụ. |
| 5. Chromium matrix, A11y, Landing | **0/63 overflow** đăng nhập, **0/21 overflow** Landing khách; có phát hiện P1/P2 | `gate5-results.json`: theme/color meta/system switch đều khớp, 17 route smoke lỗi 0. Triage tràn bên trong card; AI/RAG panel có viền dưới 3:1. A11Y-01 và MOTION-01 đạt; CONTENT-01 đã đóng. Sáu modal Escape/focus-return và logout bàn phím 360/390 không được đo lại độc lập trong R2; không kết luận thay cho phép đo thiếu này. |
| 6. Live stack | **`LIVE_BE: SKIPPED`** | Kiểm cuối: `4173`, `5173`, `5000`, `8000` đều trống; tiến trình Vitest nền 0. Không dừng/khởi động service. Fixture chỉ kiểm FE, không gọi OTP, không ghi DB và không suy diễn fixture là backend thật. |

### Cổng 5 — số đo A11y, nội dung và Triage

`A11Y-01` được đo lại trên preview fixture tại 1366×768 và 390×844, light/dark, đủ t0/hover/keyboard focus. Nút “Lưu ghi chú nội bộ” t0 đạt 11.60:1 light / 10.31:1 dark; hover 10.23:1 / 12.27:1; focus text 10.23:1 / 12.27:1. Focus ring 2px, offset 1px, `:focus-visible=true`; ring contrast 6.87:1 / 10.99:1, không bị cắt. Nút “Giải quyết” đạt 6.81:1 / 9.45:1. SLA danger text đạt 6.17:1 / 7.27:1; token văn bản SLA trong `ReportSections` đạt 6.98:1 / 9.63:1 theo source token và `surface-page`.

| Mục đo | Light | Dark | Đánh giá |
| --- | ---: | ---: | --- |
| Hero heading / accent / CTA | 15.00 / 6.81 / 11.60 | 15.80 / 10.41 / 10.31 | Chữ thường ≥ 4.5:1. |
| Landing AI preview: chữ / viền với fill / viền với nền ngoài | 13.65 / 1.51 / 1.68 | 11.69 / 2.48 / 3.01 | Chữ đạt; đường biên panel không đạt 3:1 với fill ở cả hai theme. |
| RAG Card: chữ / viền với nền ngoài | 15.14 / 1.31 | 14.21 / 1.79 | Chữ đạt; viền dưới ngưỡng 3:1. Alert bên trong đạt: text 13.32/10.87, icon/viền 6.68/7.58. |
| KB source highlight: chữ / focus ring | 6.79 / 6.15 | 8.78 / 9.20 | Đạt trên article fixture tổng hợp, không phải citation từ backend. |

Viền card chỉ là phát hiện P2 nếu ranh giới panel cần truyền thông tin tương tác; văn bản và biểu tượng Alert đều đạt. `A11Y-02` khuyến nghị chỉ làm đậm token viền của panel nếu card là ranh giới thao tác, giữ token text hiện tại.

`MOTION-01`: `prefers-reduced-motion: reduce` đo 9 selector Landing và 4 selector Agent; mọi transition/animation duration/delay là literal `0s`, `scroll-behavior:auto`, animation Landing là `none`. `CONTENT-01`: Hero hiện hiển thị ba skeleton stage và nhãn “Minh họa bố cục”, caption nói rõ không có dữ liệu ticket thật; không còn mã ticket mẫu `IT-1042/1041/1039` trong preview.

`TRIAGE-01`: tại 1366×768 ở cả light/dark, document `scrollWidth=1366` nhưng assignment card chỉ rộng `208px`, `scrollWidth=273px`. Tag “Hàng đợi phân loại chung (Triage)” rộng `253.25px`, cạnh phải `518.25px` trong khi card kết thúc tại `461.58px`, vượt `56.67px`. Phần này nằm trong component assignment, không phải overflow document; ảnh `assignment-triage-light.png` và `assignment-triage-dark.png` cho thấy lỗi.

## Phát hiện mở và định tuyến

| ID | Mức | Chủ sửa | Tệp:dòng | Bước tái hiện | Kỳ vọng vs thực tế | Bằng chứng / retest |
| --- | --- | --- | --- | --- | --- | --- |
| TRIAGE-01 | **P1** | Shared | `src/features/tickets/components/assignment/TicketAssignmentView.tsx:56–62` | Fixture Agent → `/agent-workspace/tickets/:id`, team label `Hàng đợi phân loại chung (Triage)`, viewport 1366×768; thử light/dark. | Kỳ vọng tag nằm trong assignment card; thực tế tag vượt cạnh card 56.67px dù document không tràn. | Hai PNG `assignment-triage-*.png`, số đo trong `gate5-results.json`; retest bằng DOM `tagRect.right <= cardRect.right` ở cả theme. |
| TEST-01 | **P1** | F3 | `src/features/users/pages/AdminUsersPage.test.tsx`; `src/features/users/pages/DepartmentsPage.test.tsx` | Chạy `npx vitest run --reporter=default` trên CPU sạch với max workers mặc định. | Kỳ vọng full suite không fail; thực tế 2/670 fail: Admin retry không tìm thấy nút retry trong lượt song song; Departments vượt timeout 30s. Chạy riêng Admin PASS; Departments PASS khi diagnostic timeout 90s. | `vitest.log`, hai verbose log và `vitest-DepartmentsPage-diagnostic-90s.log`; retest full Vitest trên CPU sạch, ghi ổn định cả hai ca. |
| A11Y-02 | **P2** | Shared | `src/app/pages/landing/landing.css:514–518`; `src/features/ai-assistance/components/rag/RagEvidencePanel.tsx` | Đo border/fill/parent của Landing AI preview và RAG card trong fixture light/dark. | Chữ/icon Alert đạt; panel edge dưới 3:1: preview outer 1.68/3.01, RAG outer 1.31/1.79. | `targeted-contrast-motion.json`; retest các cạnh có vai trò nhận biết/tương tác sau khi chọn semantic border token. |
| SCOPE-01 | **P2** | F1 | `public/supportflow-favicon.svg`, `public/supportflow-mascot.svg` | So diff file paths với allowlist F1 của spec vòng 1. | Hai SVG có consumer hợp lệ nhưng nằm ngoài danh sách đường dẫn được nêu rõ. | `scope-audit.json`; retest sau khi allowlist được xác nhận hoặc đường dẫn được đưa vào phạm vi. |

## Đối chiếu Landing

Ảnh toàn trang 1440×900 và 360×800, light/dark, so sánh trực tiếp với HTML gốc `sf-home-v2-931c.html` được coordinator cung cấp, giải thích nguyên nhân card lặp/thiếu component và đề xuất từng section ở [landing-visual-audit.md](landing-visual-audit.md). Số đo DOM cho thấy bản hiện tại dài 4,372px/7,506px so với bản gốc 2,800px/2,627px ở desktop/mobile; source gốc hiện nằm ngoài repo trong `orca/chat-scratch`, không được copy hay sửa.

## Live và phạm vi chưa xác nhận

- Fixture Playwright/E2E không đại diện OTP, API/AI thật, DB hay dữ liệu live. Không gửi OTP và không ghi DB.
- Tại lần kiểm cuối cả bốn cổng đều trống; không có thao tác dừng hoặc khởi động service.
- Chưa chạy lại riêng sáu modal Escape/focus-return và thao tác logout bàn phím ở 360/390 px trong R2; đây là khoảng trống kiểm chứng, không phải kết luận pass.
- Bundle 783.13 kB còn warning Vite; theo dõi ở P5+.
- Không kiểm tra, sửa hoặc thay đổi P5–P7.

## Evidence

- Gate 1: `scope-audit.json`, `git-diff-stat.txt`, `git-diff-check.txt`.
- Gate 2: `gate2-summary.json`, `lint.log`, `typecheck.log`, `contract-check.log`, `build.log`.
- Gate 3: `gate3-summary.json`, `vitest.log`, `vitest-AdminUsersPage-verbose.log`, `vitest-DepartmentsPage-verbose.log`, `vitest-DepartmentsPage-diagnostic-90s.log`.
- Gate 4: `gate4-summary.json`, `gate4-remaining-summary.json` và bảy log E2E.
- Gate 5: `gate5-results.json`, `targeted-contrast-motion.json`, `contrast-summary.json`, `landing-motion-results.json`, `original-comparison.json`, screenshots `landing-*`, `original-*`, `assignment-triage-*`, `a11y-internal-*`, `kb-source-highlight-*`.
- Kết thúc dọn dẹp: `git-status-final.txt`, `git-diff-check-final.txt`, `contrast-summary.json`; không còn script `*.mjs`, `*.jsonl` hoặc `*.tmp.spec.ts` trong evidence R2.

