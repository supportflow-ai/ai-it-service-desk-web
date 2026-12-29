# Đánh giá độc lập P5A và P5C

Ngày: 2026-12-23  
Reviewer: Codex gpt-6-luna high  
Phạm vi: đọc báo cáo sửa P5A, test liên quan, kế hoạch P5–P7, harness P5C và bằng chứng kết quả được cung cấp. Không chạy browser, Vitest hoặc build.

## Verdict: PASS có giới hạn

Không thấy dấu hiệu trong diff/test được xem là bỏ assertion nghiệp vụ, tăng timeout, thêm retry/skip hoặc sửa fixture để che lỗi. Kết quả xác nhận bên ngoài phạm vi review này được ghi nhận là targeted 70/70 ở `maxWorkers=1` và `maxWorkers=2`, full run 93/93 và 673/673, exit 0; review này không chạy lại các lệnh đó.

## Findings

| ID | Severity | Vị trí | Phát hiện |
|---|---|---|---|
| P5-IR-01 | Không có | — | Không phát hiện lỗi cần sửa trong phần được kiểm tra. |

### P5A

Ba báo cáo nhóm Auth, Tickets/Users và other-fix nêu tổng cộng 12 test file đã chỉnh. Các đổi được mô tả tập trung vào cách nhập dữ liệu/định phạm vi truy vấn và tạo actor riêng: dùng `fireEvent.change` cho giá trị form, vẫn giữ click thật cho submit và giữ nguyên assertion. Nhóm Auth giữ các kiểm tra 401/429/500, focus bàn phím, autocomplete, session hết hạn, chặn mật khẩu yếu, email trùng, điều hướng và payload. Không thấy mô tả timeout được nới, ca bị bỏ, retry/skip hoặc fixture được làm permissive. Báo cáo cũng ghi nhận lần chạy trước có 20 failures và các nguyên nhân kiểm thử.

Bằng chứng test runtime hiện có là kết quả coordinator cung cấp (targeted 70/70 ở hai cấu hình worker; full 93/93, 673/673, exit 0). Việc dùng `fireEvent.change` không kiểm tra chuỗi gõ ký tự; các assertion focus bàn phím vẫn dùng tương tác actor thật, và báo cáo ghi nhận flow Chromium có `.fill()`. Đây là giới hạn coverage có chủ đích/được ghi rõ, không phải finding blocker.

### P5C

- Loopback được giới hạn theo hostname `127.0.0.1`, `localhost`, `::1` trong `config.mjs:134-152`; server preview được bind loopback và strict port tại `run-p5c-harness.mjs:83-87`.
- `--out-dir` chuẩn hóa đường dẫn và từ chối thư mục bằng chứng lịch sử tại `config.mjs:205-219`. Đây là bảo vệ các thư mục đã liệt kê, không phải allowlist chỉ cho phép output nằm trong harness; người chạy vẫn có thể chọn một thư mục khác. Trong báo cáo không có yêu cầu hạn chế output mạnh hơn.
- Fixture chặn request ngoài loopback và yêu cầu API không mock trả 501, ghi `unexpectedRequests` (`fixtures.mjs:318-334`, `510-515`); suites tính unexpected request thành fail. `dbWrites` luôn bằng 0 (`fixtures.mjs:266`, `314`); hành động PUT trong test Users được bắt và không gửi backend thật (runner vùng `835-900`).
- Theme key `supportflow.theme` đúng ở `config.mjs:15`, được áp dụng/loại bỏ theo light/dark/system tại `run-p5c-harness.mjs:119-127`. Probe xác nhận `data-theme` và `meta[name="theme-color"]` (`probes.mjs:170-171`); các suite so sánh meta với màu kỳ vọng từ config (`run-p5c-harness.mjs:168`, `243`, `331`).
- Cleanup đóng browser và dừng server do harness tạo trong `finally` (`run-p5c-harness.mjs:1026-1037`, `1086-1089`). Dừng child process dùng `kill()`; không thấy chờ xác nhận child đã thoát, nhưng không có bằng chứng đây là lỗi hiện hữu.

## Caveat

P5C đang ở trạng thái preflight. Chưa chạy browser nên selector, hành vi focus/Escape, request thực tế và độ tin cậy cleanup của Chromium chưa được xác nhận runtime. Kết quả P5A được xem là bằng chứng do coordinator cung cấp, không phải lần chạy độc lập của reviewer. Theo tiêu chí kế hoạch P5–P7, PASS có giới hạn chỉ áp dụng khi phần chưa kiểm chứng được nêu rõ.
