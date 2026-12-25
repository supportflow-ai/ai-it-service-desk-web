# Review độc lập S3 — Landing dưới Hero

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Phạm vi:** `summary.md`, `measurements.json`, ảnh chụp và diff bảy file S3 được liệt kê trong summary. Không sửa source hay Git.

## Kết luận

Không phát hiện vấn đề chặn trong phạm vi review. Các section Workflow, Features, Roles, Roadmap và phần style liên quan nằm dưới Hero; ảnh chụp không cho thấy Hero bị lệch, các mục S1/S2 ngoài bảy file S3 không được sửa trong thao tác review này. Nội dung minh họa ở Roles được gắn nhãn mô phỏng, không thấy mã phiếu, tỷ lệ, SLA/uptime hay mốc thời gian giả trong các kiểm tra đã chạy.

## Kiểm tra giao diện và accessibility

- Đã xem trực tiếp `landing-390-light.png`, `landing-390-dark.png`, `landing-360-light.png`, `landing-1440-light.png`, `landing-1440-dark.png`, `landing-768-light.png` cùng trạng thái tab roles agent/admin ở desktop và agent trên mobile. Không thấy cắt nội dung hoặc lệch bố cục đáng kể; ở mobile, tabs, scenarios và roadmap xếp dọc dễ đọc.
- Đối chiếu đủ 11 entry trong `measurements.json` (360, 390, 768, 1024, 1366, 1440, 1920; light/dark theo matrix đã lưu): tất cả `overflow: false`, không có console error; contrast audit không có lỗi, tỷ lệ thấp nhất toàn trang từ 5.74:1. Các audit tab tương tác cũng không có lỗi tương phản.
- Keyboard: audit lưu `agentFocused: true`, focus outline solid 2px với offset 2px; test component xác nhận ArrowRight và End đổi tab/focus, test nguồn kiểm thêm Home và aria relationships.
- Reduced motion: sáu selector đã đo đều có animation `none`, transition `0s`; CSS có nhánh `prefers-reduced-motion` cho tương tác mới.
- Workflow SVG đặt `aria-hidden="true"`, test xác nhận đủ ba hình trang trí. Tablist/tab/tabpanel có nhãn và liên kết ARIA; kịch bản mô phỏng có điều khiển native.
- `systemSwitch dark -> light` được ghi PASS. Matrix không bao gồm system mode ở tất cả viewport; phạm vi kết luận responsive dựa trên các viewport/mode thực được ghi.

## Cổng chạy lại (Node portable 22.24.0)

Đã ép PATH tới Node `v22.24.0` portable; `npm run lint` (bao gồm `arch:check`), `npm run typecheck`, Vitest tập trung 4 file (33/33) và `npm run build` đều PASS. Build phát cảnh báo chunk `index-1yx8OtVh.js` 783.44 kB; summary ghi nhận đây là cảnh báo baseline. Không chạy full Vitest suite theo yêu cầu tránh cạnh tranh với worker S2.

## Ghi chú phạm vi

Worktree vốn có nhiều file đang đổi ngoài bảy file S3; review chỉ dựa trên tập file S3 theo summary và không quy các thay đổi đó cho S3. Không phát hiện sai khác thị giác đủ rõ để cần ghi view/screenshot lệch.
