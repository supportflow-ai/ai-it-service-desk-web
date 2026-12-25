# Nghiệm thu độc lập FE S0 — lượt xác minh sau S0.2

**VERDICT: `REWORK_REQUIRED`**

## Môi trường và phạm vi

- Node `v22.24.0`, `HEAD d89bcab`, nhánh `p0-dev-integration`.
- Diff hiện có: 83 tệp tracked và 12 tệp mã/asset mới trong `src/**` hoặc `public/**`. Phân nhóm theo diff đang có: F1 20 tracked + 9 mới; F3 4 tracked + 0 mới; P1–P4 còn lại 59 tracked + 3 mới. Git không lưu nhãn pha nên không thể phân biệt chắc chắn từng P1/P2A/P2B/P3/P4.
- Có 0 đường dẫn bị cấm trong diff: không sửa 7 `src/features/*/index.ts`, `api/model/hooks/validation/lib`, `e2e/**`, `tests/**`, `tools/**`, package manifests, `tsconfig`, Vite/Vitest config hoặc repo BE/AI/infra. Không có sửa mã hay Git write của verifier.
- `git diff --check` PASS; Git chỉ in thông báo LF sẽ chuyển sang CRLF cho một số tệp Windows.
- Hai tệp mới `public/supportflow-favicon.svg` (282 B) và `public/supportflow-mascot.svg` (3305 B) có XML SVG hợp lệ, dùng lần lượt ở `index.html` và component Futami. Không có `<script>`, `foreignObject`, thuộc tính event handler hoặc URL ngoài. Chúng nằm ngoài allowlist đường dẫn được liệt kê trong brief: ghi nhận `SCOPE-01` P2.
- Gói Komorebi được đối chiếu độc lập: ZIP 24 entry, cây giải nén 24 tệp, 0 lệch tên/kích thước/SHA-256. Không ghi vào gói này.
- Các ranh giới dữ liệu/API không đổi: không có diff ở hook/model/API; RBAC/auth/session, `Idempotency-Key`, revision/409 và xử lý cache nền 403/404 không bị thay đổi. Các diff ở `RequesterDashboard`/`TicketListPage` là trình bày/layout và cách đặt `ErrorState`.
- Kiểm tra kích thước và CSS: `LandingPage.tsx` 103 dòng, landing 7 tệp nguồn, `AdminUsersPage.tsx` 281 dòng; không có link `to="/tickets"` hoặc `href="/tickets"` gây 404, không có `overflow-x: hidden` ở shell, không có mã xanh bị cấm hoặc JetBrains Mono trong `landing.css`. `brand.css` không còn alias `--tx`/`--pr` hoặc `font-weight: 800`; `.status-tag::before` có `flex-shrink: 0`; `matchMedia` được optional-chain. `index.html` có đúng thẻ theme-color ban đầu `#216647`; Chromium thấy `#216647` ở light và `#101827` ở dark.

## Kết quả sáu cổng

| Cổng | Kết quả | Chi tiết |
| --- | --- | --- |
| 1. Scope và bất biến | Đạt có ghi nhận | 0 đường dẫn cấm; `SCOPE-01` là phạm vi asset P2. Komorebi archive/folder khớp 24/24. |
| 2. Static/build | 4/4 PASS | `lint` + `arch:check` 21,6s; `typecheck` 51,6s; `contract:check` 77 schema, 1,5s; `build` 47,1s. Bundle lớn nhất 783,13 kB (gzip 252,45 kB), còn cảnh báo Vite >500 kB. |
| 3. Full Vitest | FAIL | 93 tệp, 670 test: 667 đạt, 3 lỗi, 0 bỏ qua; 22:16,9. Hai lỗi nền đã biết ở `TicketWorkspacePage.test.tsx` là test toàn luồng self-assign/claim/comment/resolve timeout 30s và test ticket không tồn tại không tìm thấy nội dung not-found. Lỗi thêm là timeout 30s của `TeamManagementPage.test.tsx` khi full run. Test deactivation chạy riêng với timeout chẩn đoán 90s đạt sau khoảng 29,7s; vẫn là độ ổn định chưa được giải quyết trong full run. |
| 4. E2E fixture | 96/96 PASS | `responsive` 35, `flows` 39, `knowledge` 4, `knowledge-reader` 5, `support-teams` 3, `attachments` 6, `route-budget` 4; tổng log khoảng 244s. Không có ghi DB/live. |
| 5. Chromium matrix/A11y | Đạt số đo giao diện, có ghi nhận P2 | 63/63 đăng nhập và 21/21 Landing khách, không ca nào tràn document; 0 console error trong matrix. Theme `system` chuyển OS dark→light và meta-color cập nhật đúng. A11Y, motion, modal, logout và Triage được đo lại như phần dưới. |
| 6. Live stack | `SKIPPED` | Cổng 4173/4175/4176/5173/5000/8000 không có listener ở lượt cuối. Docker Engine không kết nối được nên không xác minh trạng thái container; không khởi động/dừng dịch vụ. Không OTP, không truy cập DB thật. |

### Tương tác Chromium và contrast

Các số liệu dưới đây là fixture Chromium từ `dist/` hiện tại. Chúng không đại diện backend/AI/DB thật.

| Mục | Light | Dark | Ghi chú |
| --- | ---: | ---: | --- |
| Nút `Lưu ghi chú nội bộ`, t0 / hover / focus text | 11,60 / 10,23 / 10,23 | 10,31 / 12,27 / 12,27 | Focus-visible 2px; vòng focus 6,87 / 10,99; trước khi nhập nút disabled. |
| Nút `Giải quyết`, text / SVG icon | 6,81 / 6,81 | 9,45 / 9,45 | Icon lấy màu currentColor của nút. |
| Hero heading; CTA t0 / hover / focus | 15,00; 11,60 / 11,60 / 10,24 | 15,80; 10,31 / 10,71 / 12,15 | Vòng focus 6,81 / 12,22. |
| Landing AI preview, viền/fill và viền/nền trang | 7,28 / 8,01 | 9,18 / 12,42 | Đạt ≥3:1. |
| `.lp-preview-ai-state`, chữ/viền với fill | 8,08 / 1,68 | 11,16 / 3,01 | Chỉ là badge trong preview trang trí; stage cha `aria-hidden="true"`. Viền sáng dưới 3:1 là ghi nhận thị giác P2, không phải điều khiển tương tác. |
| Ticket AI/RAG panel, chữ/viền-fill/viền-page/icon | 15,14 / 3,88 / 3,84 / 6,87 | 14,21 / 4,56 / 5,07 / 9,36 | Panel RAG trong route fixture có `result=null`; chưa có citations tích hợp. |
| SLA danger text | 7,05 | 8,66 | Tương phản đo trên nền card đặc gần nhất. |
| KB source highlight, chữ/focus ring | 6,79 / 6,87 | 8,78 / 10,99 | Article fixture, không phải evidence từ backend. |
| Reduced motion | 344 phần tử; 0 duration/delay khác `0s` | 344 phần tử; 0 duration/delay khác `0s` | Animation name `none`, scroll behavior `auto`. |

`RagCitationList` được render cô lập bằng component thật, `getAntTheme` thật và 1 citation giả lập, không gọi network: viền 3,88/4,56; chữ tiêu đề 6,87/9,36; mục 6,45/7,55; excerpt 15,14/14,21. Focus link nhận được bằng Tab. Kết quả route workspace vẫn `null`, vì vậy chưa xác minh đường dữ liệu citation tích hợp.

`Triage` ở 1366×768 light/dark: card rộng 207,58 px, tag rộng 183,58 px và `tagRightWithinCard=true`; document width/scrollWidth cùng 1366. Ở 390×844 card rộng 308 px, tag 257,25 px và nằm trong card; document width/scrollWidth cùng 390. Ảnh crop `triage-card-*` cho thấy nhãn nằm gọn. Đây là retest trực tiếp của lỗi tràn bên trong card đã ghi ở R2 trước đó; hiện tại không tái hiện.

Sáu modal — đổi mật khẩu, phân quyền, trạng thái user, chuyển đội, tạo đội và phòng ban — đều đóng bằng Escape và trả focus về trigger (6/6, 6/6). Nút đăng xuất được tới bằng Tab trong 5 lần ở 360 px và 390 px, nhấn Enter đăng xuất thành công (2/2).

### Audit hai bài test Users và thao tác thật

- `AdminUsersPage.test.tsx`: 15/15 assertion trước/sau; không đổi timeout. `userEvent.setup({ pointerEventsCheck: Never })` vẫn dùng `userEvent` cho retry, phân quyền và khóa/mở khóa, nhưng tắt phép kiểm `pointer-events` của user-event nên không bắt được một số lớp phủ hoặc target bị CSS chặn. Nó không thay thế kiểm tra hit-test thật của trình duyệt.
- `DepartmentsPage.test.tsx`: 4/4 assertion trước/sau; không đổi timeout. `fireEvent.change/click` thay typing/pointer thật; test vẫn kiểm thông báo 409, tạo và sửa, nhưng không bảo vệ focus, bàn phím, selection hay hành vi overlay. Test không có assertion payload trim trước/sau.
- Chromium fixture bổ sung click thật, không force click: admin retry lần 1 lỗi, lần 2 dữ liệu thiếu, lần 3 đủ dữ liệu; nút `Phân quyền` không xuất hiện trong hai trạng thái lỗi và chỉ hoạt động sau phục hồi. Cùng lượt có role-conflict 409, khóa/mở khóa, tạo phòng ban/409/sửa; tổng 4 test chuyên biệt PASS, mọi request bị intercept và `dbWrites=0`. E2E flows còn giữ kiểm tra xung đột version/role.

## Phát hiện mở và định tuyến

| ID | Mức | Chủ sửa | Tệp | Bằng chứng/kỳ vọng | Cách retest |
| --- | --- | --- | --- | --- | --- |
| TEST-01 | P1 | F3 | `src/features/support-teams/pages/TeamManagementPage.test.tsx:94` | Full Vitest timeout tại 30s; chạy ca riêng với 90s mới hoàn tất ~29,7s. Suite phải ổn định trên CPU sạch. | Chẩn đoán thời gian/độ chờ của test, sau đó chạy full Vitest CPU sạch; không chỉ nới timeout. |
| SCOPE-01 | P2 | F1 | `public/supportflow-favicon.svg`, `public/supportflow-mascot.svg` | Cả hai asset hợp lệ, sạch XML và có consumer; nằm ngoài allowlist đường dẫn trong brief. | Chỉ đóng khi được đưa rõ vào allowlist hoặc được chuyển ra khỏi diff theo quyết định scope. |
| A11Y-02 | P2 ghi nhận thị giác | Shared | `src/app/pages/landing/landing.css` (`.lp-preview-ai-state`) | Viền badge 1,68:1 light và 3,01:1 dark, nhưng stage trang trí `aria-hidden`, chữ đạt ≥8,08:1. | Nếu badge trở thành thông tin/điều khiển có ý nghĩa độc lập, tăng contrast viền và retest. |

## Phạm vi chưa xác nhận

Live OTP, API/AI, DB và trạng thái migration chưa xác nhận; Docker daemon không truy cập được. Tích hợp citation RAG chưa xác nhận do route trả `result=null`, dù component cô lập đạt. Contrast đã đo các target nêu trên, không phải kiểm toán exhaustive mọi icon/viền trên mọi route. Bundle warning 783,13 kB được ghi nhận cho P5+; không rà hoặc chạm P5–P7.

## Bằng chứng

Các log cổng, JSON và ảnh nằm trong thư mục `docs/design/s0-independent-acceptance-evidence-2026-12-23/`: `matrix.json`, `a11y-dom.json`, `a11y-interactions.json`, `rag-citation-fixture.json`, `users-retry-browser.json`, `vitest-full.log`, bảy `e2e-*.log`, `lint.log`, `typecheck.log`, `contract-check.log`, `build.log`, `users-test-diff.patch` và `screenshots/`. Harness `*.mjs`, HTML fixture tạm và Playwright result traces được dọn trước khi hoàn tất.