# Checklist QA P0 SupportFlow Web

Baseline ngày 22/12/2026 trên nhánh `p0-dev-integration`, HEAD `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`. Orca xác nhận provider Codex, model `gpt-6.2-sol`, effort `high` khớp giữa cấu hình, cấu hình hiệu lực và runtime `admitted`. Bằng chứng phục vụ gate tiếp theo tại BOSS_LAPTOP Home item 22. [Runtime Orca](baseline-before-d89bcabc/orca-runtime.json)

Bản nháp script chụp từng được đặt nhầm ở thư mục cha rồi chuyển vào cache FE và dọn thư mục tạm đã tạo. Build và test chạy từ bản sao cục bộ trong `.cache/qa-p0-ctx_07045e1035f3`, gồm mã và gói cài sẵn của checkout. Ảnh dùng Chromium headless, Vite preview tại `127.0.0.1:4173` và fixture E2E sẵn có cho phiên đăng nhập. Script chụp chặn request ngoài loopback và chuyển API cho fixture của test. Máy chạy Node.js `26.13.0`, npm `11.20.0`, Playwright `1.64.1`. Repo ghim Node.js 22, vì vậy trạng thái tương đương CI trên Node.js 22 chưa được kiểm chứng.

## Kết quả lệnh

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run lint` | **Đạt**, exit 0, ESLint với giới hạn 0 cảnh báo và kiểm tra dependency graph. [Log](baseline-before-d89bcabc/lint.txt) |
| `npm run typecheck` | **Đạt**, exit 0, kiểm tra mã ứng dụng, test và kiểu contract. [Log](baseline-before-d89bcabc/typecheck.txt) |
| `npm test`, Vitest chế độ `run` | **Lỗi**, exit 1. Lượt chạy lại hoàn tất với 650 đạt, 2 lỗi, 0 bỏ qua trong 652 ca trên 91 tệp. Lượt đầu kết thúc trước tổng kết và ghi 12 dòng lỗi trong phần đã chạy. [Lượt đầu](baseline-before-d89bcabc/test.txt) · [Lượt chạy lại](baseline-before-d89bcabc/test-retry.txt) |
| `npm run build` | **Đạt**, exit 0. Chunk lớn nhất `index-CPF1Rs4U.js` 780,62 kB, gzip 250,95 kB, vượt ngưỡng **cảnh báo** 500 kB của Vite. [Log](baseline-before-d89bcabc/build.txt) |
| `npm run contract:check` | **Đạt**, exit 0, checksum và kiểu sinh của 77 schema, base contract `3527dc3a9b042f4429bc6f0cfd03c471e1d0cb50`. [Log](baseline-before-d89bcabc/contract-check.txt) |
| `npm run test:e2e` | **Đạt 118/118**, 0 lỗi, 0 bỏ qua, exit 0. Có 33 trường hợp responsive trên 768/1024/1366 px và 2 lượt kiểm bàn phím trên mobile. [Log](baseline-before-d89bcabc/e2e.txt) |
| `npm run test:e2e -- route-budget.spec.ts --reporter=list,json --output=qa-route-results` | **Đạt 4/4**, 0 lỗi, 0 bỏ qua, exit 0. Báo cáo dùng đúng giới hạn trong repo. [Log](baseline-before-d89bcabc/route-budget.txt) · [Byte và số request](baseline-before-d89bcabc/summary.json) |
| Playwright bổ sung cho ảnh và kiểm tra giao diện | **88 đạt, 18 lỗi, 0 bỏ qua**, exit 1. Cả 18 lỗi là cùng lỗi cuộn ngang và nút Đăng xuất bị cắt ở 360/390 px. [Log](baseline-before-d89bcabc/ui-checks.txt) · [Số đo](baseline-before-d89bcabc/summary.json) |

| Route budget | JS decoded đo / giới hạn (byte) | Request JS đo / giới hạn |
| --- | ---: | ---: |
| `/` | 1.039.250 / 1.100.000 | 7 / 8 |
| `/login` | 1.019.083 / 1.100.000 | 4 / 6 |
| `/requester-dashboard/tickets` | 1.288.674 / 1.350.000 | 9 / 11 |
| `/requester-dashboard/tickets/:id` | 1.187.203 / 1.250.000 | 17 / 18 |

Hai lỗi Vitest ở `TicketWorkspacePage.test.tsx`. Luồng Agent tự gán, tiếp nhận, bình luận và xử lý ticket vượt timeout 30 giây. Ca ticket không tồn tại không tìm được chuỗi “Không tìm thấy ticket”. Ca 404 tài nguyên phía Requester trong Playwright đạt và kiểm một màn khác. Log Vitest cũng ghi cảnh báo Ant Design về thuộc tính `bordered`.

## Kiểm kê giao diện

| Prototype đã đọc | Giao diện hiện hành và phạm vi đối chiếu |
| --- | --- |
| `sf-home-v2-931c.html` | `/` khi chưa đăng nhập. Header, CTA, mô tả tính năng, lộ trình, quy trình, vai trò, FAQ và chân trang. Kiểm tra hiển thị, focus và reduced motion. |
| `sf-auth-854c.html` | `/login`, `/register`, `/forgot-password`. Form đăng nhập, đăng ký và màn hình yêu cầu mã OTP hiện hữu. Ảnh ở trạng thái ban đầu. |
| `sf-roles-6c2a.html` | Requester có tổng quan tại `/`, danh sách yêu cầu và kho tri thức. Agent và Admin vào `/agent-workspace` từ `/`. Admin có `/admin-panel`, đội hỗ trợ, phòng ban và báo cáo. Agent và Admin có màn quản lý tri thức. Nội dung prototype dùng để đối chiếu bố cục. |
| `sf-ticket-70e3.html` | `/tickets/new`, danh sách và chi tiết ticket cá nhân, workspace ticket. Bộ test repo kiểm tạo yêu cầu, chi tiết, file đính kèm và lỗi tài nguyên. |
| `sf-futami-712a.html` | Gợi ý trong form tạo yêu cầu và bảng phân loại/RAG ở workspace. Bộ E2E có kiểm gợi ý, thiếu dữ liệu phân loại, phân tích lại, trạng thái cũ và thao tác duyệt của Agent. |

Danh mục năm prototype đọc trực tiếp bằng HTML, kèm checksum và kích thước. [Dấu vết đối chiếu](baseline-before-d89bcabc/prototypes.txt)

## Ảnh và kiểm tra giao diện

- **102 ảnh theo ma trận.** 63 ảnh cho ba vai trò × ba chế độ × bảy viewport, 21 ảnh landing và 18 ảnh đăng nhập, đăng ký, quên mật khẩu. Các viewport theo thứ tự là 360×800, 390×844, 768×1024, 1024×768, 1366×768, 1440×900 và 1920×1080. Nhóm tài khoản dùng 390×844 và 1440×900. Chế độ `system` trong ma trận theo OS tối. Ba ảnh bổ sung ghi focus bàn phím, 403 và 404, tổng cộng **105 PNG**. Dữ liệu trong hàng bảng và tên trên lời chào được che trong browser. [Ảnh](baseline-before-d89bcabc/screenshots/) · [Số đo theo ảnh](baseline-before-d89bcabc/measurements/)
- **Giao diện sáng/tối/theo hệ thống đạt 102/102.** Với `system`, đổi OS từ tối sang sáng trong cùng phiên cũng đạt. [Tổng hợp](baseline-before-d89bcabc/summary.json)
- **Cuộn ngang và Đăng xuất lỗi ở cả ba vai trò tại 360 và 390 px, trong cả ba chế độ.** Tài liệu có `scrollWidth = 468 px` ở cả hai chiều rộng, thừa 108 px tại 360 và 78 px tại 390. Các snapshot còn lại đạt phép đo cuộn ngang. 45/63 snapshot theo vai trò có nút Đăng xuất nằm trọn trong viewport. [Requester 390](baseline-before-d89bcabc/screenshots/requester-390-light.png) · [Agent 360](baseline-before-d89bcabc/screenshots/agent-360-dark.png) · [Admin 390](baseline-before-d89bcabc/screenshots/admin-390-system.png)
- **Bàn phím đạt các ca đã thử.** Tab vào liên kết bỏ qua trên landing, Enter cập nhật hash và Tab tiếp chuyển focus vào nội dung. E2E của repo đạt Tab/Enter cho liên kết về trang chủ trong shell mobile ở sáng và tối. [Focus landing](baseline-before-d89bcabc/screenshots/home-390-keyboard.png)
- **Reduced motion đạt trên landing.** Khi Chromium bật `reduce`, animation hero là `none` và transition CTA là `0s`. Kiểm tra motion toàn bộ các màn bảo vệ vẫn chưa thực hiện. [Phép đo](baseline-before-d89bcabc/motion-system.json)
- **Tương phản lấy mẫu đạt 39/39 cặp định lượng được**, thấp nhất 5,17:1. 162 mẫu không định lượng được bằng phép đo nền đồng nhất, gồm các nền trong suốt, gradient hoặc trường hợp không xác định được cặp màu. Chưa có kết luận WCAG cho toàn ứng dụng. [Tổng hợp](baseline-before-d89bcabc/summary.json)
- **Deep link và 403/404 đạt các ca đã thử.** Khách mở URL chi tiết đi đến đăng nhập. E2E của repo xác nhận đăng nhập quay lại route yêu cầu và mở chi tiết. Requester mở workspace nhận UI 403, route lạ hiện 404 và trở về trang chủ được, tài nguyên 403/404 giữ phiên và hiện thông báo. Đây là kết quả ở lớp FE chạy fixture. [403](baseline-before-d89bcabc/screenshots/route-403.png) · [404](baseline-before-d89bcabc/screenshots/route-404.png)

## Giới hạn và trạng thái bàn giao

- **Bỏ qua** E2E live, OTP thật, dữ liệu/quyền trên backend thật, đối chiếu contract liên kho và phát hành. Lệnh local `contract:check` đối chiếu snapshot đã ghim. Build ưu tiên bản sao với dependency đã có và không thực hiện cài đặt.
- Gate item 22 cần xem lỗi mobile đã tái hiện, kết quả Vitest và giới hạn tương phản trước khi quyết định phạm vi tiếp theo.
- HEAD trước và sau `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`. Có 25 tệp Komorebi chưa theo dõi từ đầu, đối chiếu SHA-256 khớp cả 25. Trong lúc chạy xuất hiện thêm `docs/design/SCREEN_INVENTORY.md` từ công việc song song, được giữ nguyên. Diff đã stage và chưa stage đều rỗng. Checklist và bằng chứng P0 là tệp mới trong FE. [Git trước](baseline-before-d89bcabc/git-before.txt) · [Git sau](baseline-before-d89bcabc/git-after.txt)

