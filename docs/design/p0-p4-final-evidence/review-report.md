# Kiểm chứng chốt độc lập — ROUND 1

**VERDICT: `REWORK_REQUIRED`**

Kiểm chứng trên Node `v22.24.0`, `HEAD d89bcab`, nhánh `p0-dev-integration`. Không sửa mã nguồn, không thao tác Git theo hướng ghi; toàn bộ log, JSON và ảnh nằm trong thư mục bằng chứng này. Sau khi dọn, cổng `4173` trống, không còn tiến trình Vitest nền; các cổng live `5173`, `5000`, `8000` cũng trống.

## Phạm vi thay đổi

| Nhóm kiểm kê theo đường dẫn | Tệp tracked thay đổi | Tệp mới trong cây mã/tài sản | Tổng |
| --- | ---: | ---: | ---: |
| F1: landing, theme, brand | 20 | 7 (5 `src/**`, 2 SVG trong `public/**`) | 27 |
| F3: bốn tệp test đã nêu | 4 | 0 | 4 |
| P1–P4 còn lại, không gồm F1/F3 | 59 | 3 (`AdminUsersToolbar`, `EmptyState`, `uiPrimitives.test`) | 62 |
| **Tổng tracked** | **83** |  |  |

Git chỉ ghi nhận tập thay đổi hiện tại, không có nhãn từng pha; vì vậy số liệu tách riêng P1, P2A, P2B, P3 và P4 không thể suy ra chắc chắn. Không có diff ở bảy `src/features/*/index.ts`, tầng `api/model/hooks/validation/lib`, `e2e/**`, `tests/**`, `tools/**`, manifest, tsconfig, Vite/Vitest config hoặc repo backend/AI/infra. Có hai SVG mới trong `public/` nằm ngoài danh sách đường dẫn nêu ở cổng 1. Các tệp `docs/design/*` khác và Komorebi đã là untracked trước lượt kiểm chứng; verifier không sửa chúng.

Gói Komorebi hiện có 24 mục trong ZIP và 24 tệp giải nén; tên và SHA-256 của toàn bộ mục khớp nhau. Điều này xác nhận bản giải nén đang khớp ZIP hiện có, không tạo mốc hash trước task để so sánh lịch sử.

## Kết quả sáu cổng

| Cổng | Kết quả | Bằng chứng thực thi |
| --- | --- | --- |
| 1. Phạm vi và bất biến | Đạt các kiểm tra mã; có ghi nhận phạm vi | `HEAD d89bcab`, nhánh đúng; 83 tracked files; `git diff --check` không có lỗi whitespace (chỉ có cảnh báo LF→CRLF của Git); 0 đường dẫn bị cấm. `LandingPage.tsx` 103 dòng; thư mục landing 7 tệp; `AdminUsersPage.tsx` 281 dòng. Brand dùng weight 700 và token dài; `matchMedia?.()` và cập nhật meta theme tồn tại; không thấy màu xanh bị cấm, `JetBrains Mono`, `overflow-x:hidden`, TODO/FIXME hoặc chuỗi bí mật mẫu trong vùng quét. Bốn test F3 chỉ đổi cách khởi tạo user-event/nhập liệu; không mất assertion, độ phủ hay tăng timeout. |
| 2. Lint, typecheck, contract, build | **4/4 PASS** | `lint` 10.4 giây; `typecheck` 21 giây; 77 schema contract 1.1 giây; build 18.3 giây. Bundle vẫn có chunk **783.13 kB**, Vite cảnh báo vượt 500 kB. |
| 3. Vitest | **93/93 tệp, 670/670 ca PASS** | `npx vitest run --reporter=default`, 533.8 giây; 0 failure, 0 skip. Hai lỗi nền P0 tại workspace không tái hiện. Không có cảnh báo deprecated `[antd: Card] bordered`. |
| 4. E2E | **96/96 ca được chạy trong bảy tệp PASS**, gồm 92 ca chức năng và 4 route-budget | Theo từng tệp: responsive 35, flows 39, knowledge 4, knowledge-reader 5, support-teams 3, attachments 6, route-budget 4. Tổng thời gian xấp xỉ 187.7 giây. Chạy bổ sung `mock-gaps.spec.ts`: 14/14 PASS trong 36.1 giây. Responsive suite và ma trận tùy chỉnh ghi nhận 0 console error. Cách đếm trong repo cho thấy 4 route-budget nằm trong 96 ca của bảy tệp; không phải 96 ca chức năng cộng thêm 4. |
| 5. Ma trận, theme, A11y, tương tác | **0 tràn ngang**, nhưng có lỗi A11y P1 | Chromium headless, mạng ngoài bị chặn: 63 tổ hợp đăng nhập, 21 trang chủ khách và 34 lượt tuyến trọng tâm; tất cả `documentElement.scrollWidth <= innerWidth`. Có 28 lần system dark→light, 0 sai `theme-color`/thẻ trùng. Sáu modal đóng bằng Escape và trả focus; đăng xuất click/Enter ở 360/390 px đều tới login. Status tag tại 390 px nằm một dòng (22.8 px cao, line-height 18.9 px); bảng cuộn bên trong, document width vẫn 390 px. |
| 6. Live stack | `LIVE_BE: SKIPPED (FE/BE/AI cục bộ đang dừng)` | Sau dọn, `4173`, `5173`, `5000`, `8000` đều FREE; 0 tiến trình Vitest nền. E2E dùng fixture cục bộ, không đại diện backend/OTP/DB thật. |

## Phát hiện mở

| ID | Mức độ | Chủ sửa | Tệp:dòng | Tái hiện và kết quả | Retest |
| --- | --- | --- | --- | --- | --- |
| A11Y-01 | **P1** | Shared | `src/features/tickets/styles.css:68` | Trên preview fixture, vai trò Agent mở `/agent-workspace/tickets/:id`, chọn “Ghi chú nội bộ”, nhập nội dung. Nút “Lưu ghi chú nội bộ” đang enabled; đo màu đã composite ra **1.65:1 light** và **2.09:1 dark**, dưới yêu cầu chữ thường 4.5:1. “Giải quyết” đạt 6.81:1/9.45:1; SLA danger đạt 7.05:1/8.66:1. | Build mới, mở cùng tuyến ở light/dark, bật tab nội bộ và nhập nội dung; đo màu foreground/background với ngưỡng ≥4.5:1. |
| CONTENT-01 | P2 | F1 | `src/app/pages/landing/HeroSection.tsx:7` | Landing còn ba ticket minh họa tĩnh (`IT-1042`, `IT-1041`, `IT-1039`), có nhãn nhìn thấy “Bản minh họa tĩnh”/“dữ liệu mẫu tĩnh”. Nếu tiêu chí “0 dữ liệu giả” áp dụng cả nội dung minh họa trên trang chủ, yêu cầu này chưa đạt. | Xóa dữ liệu mẫu hoặc chấp nhận minh họa tĩnh được gắn nhãn; sau đó rà soát lại DOM trang `/`. |
| MOTION-01 | P2 | Shared | `src/app/styles/base.css:86` | Với `prefers-reduced-motion: reduce`, transition đo `0s`; animation đo `1e-05s` (`0.01 ms`) trên 346 phần tử landing. Thời lượng này gần như bằng 0 nhưng không đúng literal `0s` mà yêu cầu nêu. | Đo lại sau khi trang render ổn định; nếu tiêu chí giữ literal `0s`, sửa rule rồi xác nhận tất cả duration bằng `0s`. |
| SCOPE-01 | P2 | F1 | `public/supportflow-favicon.svg`, `public/supportflow-mascot.svg` | Hai tài sản mới không nằm trong danh sách đường dẫn cho phép được liệt kê ở cổng 1; chúng chưa bị verifier sửa. | Xác nhận hai tệp thuộc allowlist F1 hoặc đưa tài sản vào phạm vi được duyệt trước khi chốt. |

## Giới hạn còn lại

- Chưa đo contrast trực tiếp của AI/RAG panel và KB source highlight bằng DOM có dữ liệu citation thực; các kết quả trực tiếp ở trên gồm landing, nút giải quyết, tag danger và số SLA danger.
- Chưa đo đầy đủ contrast 3:1 cho mọi viền và icon tương tác; kết quả matrix về tràn ngang/theme không thay thế phép đo này.
- OTP, backend/AI/DB thật và các luồng live chưa kiểm chứng vì stack đang dừng.
- Cảnh báo chunk 783.13 kB cần theo dõi cho P5+.

## Tệp bằng chứng

- `gate2-summary.json`, `lint.log`, `typecheck.log`, `contract-check.log`, `build.log`
- `gate3-summary.json`, `vitest.log`
- `gate4-summary.json` và log riêng cho bảy E2E; `mock-gaps-supplemental.log`
- `summary.json`, `contrast-and-motion.json`, `interactions.json`
- Ảnh trong `screenshots/`, gồm `landing-360-light.png`, `landing-360-dark.png`, `landing-1440-light.png`, `landing-1440-dark.png`; đã xem đối chiếu với ảnh mốc `docs/design/baseline-before-d89bcabc/screenshots/home-360-light.png`.
