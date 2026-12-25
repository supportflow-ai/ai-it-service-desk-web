# Review độc lập S2 — Shared Components

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Phạm vi:** `docs/design/s2-shared-components/summary.md`; tập trung vào `StatusTag`, `ActionModal`, Ant Design theme và các consumer status/AI/RAG/transfer được liệt kê. Chỉ ghi review, không sửa source hoặc Git.

## Kết luận

**Không thấy regression nghiệp vụ rõ ràng trong phần shared components đã rà soát.** Status AI giữ nguyên nhãn và nguồn metadata; các trạng thái RAG, AI triage, quyết định review và chuyển đội vẫn được biểu diễn với tone tương ứng. `ActionModal` vẫn giữ submit/cancel/loading flow và lifecycle `destroyOnHidden` hiện có; thay đổi chủ yếu là style, responsive wrapping và thuộc tính trợ năng.

`StatusTag` có API hẹp, giữ tooltip bàn phím qua `trigger={['hover', 'focus']}`, không gán inline whitespace để cản CSS, và giữ nguyên nội dung/label. Bản đồ quyết định AI cụ thể (`gold/green/blue/red`) về `warning/success/info/danger`; fallback màu không biết về `neutral`. Nhãn `Gợi ý cũ` vẫn là danger, `Có nguồn` success, category gợi ý info. Không phát hiện thay đổi điều kiện disable, pending, lỗi hay callback ở các diff component đã xem.

## Kiểm tra và bằng chứng

- Đọc diff của `StatusTag`, `ActionModal`, `antTheme`, CSS base và các consumer AI/RAG/transfer/knowledge/ticket liên quan; đối chiếu với hợp đồng và caveat trong summary.
- Chạy targeted Vitest bằng Node `v22.24.0` portable: `antTheme.test.tsx`, `uiPrimitives.test.tsx` — **2 file, 14/14 test pass**.
- Các số liệu lint, typecheck, build, 291 test ảnh hưởng trực tiếp, Playwright audit 19/19, responsive 35/35, budget 4/4, flows 39/39 được ghi nhận trong summary của S2; review này không chạy lại các suite đó.

## Phạm vi và caveat

Working tree hiện có thay đổi ở khoảng 85 file đã tracked cùng nhiều file mới, rộng hơn bảng 21 file S2. Đặc biệt `tokens.css` có diff dù summary nói không chỉnh file này, và Landing/layout cũng đang thay đổi. Review này không quy kết hoặc chứng nhận các diff ngoài phạm vi shared components/consumer đã nêu; kết quả targeted test không chứng minh riêng những thay đổi rộng đó.

Caveat layout được summary ghi nhận: Alert warning kèm action trong sidebar phải của Ticket Workspace bị ép hẹp theo chiều dọc; đây là ảnh hưởng bố cục workspace thuộc S3, không phải regression của mapping StatusTag. SLA trong bảng queue có cuộn ngang cục bộ ở viewport 1366px, còn trang không tràn ngang; cũng là caveat ngoài S2. Summary nêu mock `/reports/*` trả 501 trong audit `before/`, gây lỗi mạng giả lập, trong khi responsive/budget/flows không có lỗi console.

`ReviewHintTag` trước đây có icon cảnh báo cho hint cần review; hiện dùng tone warning/neutral và dấu chấm mặc định của `StatusTag`. Nhãn và tooltip vẫn tồn tại, nên ý nghĩa chính còn nguyên; icon riêng bị loại bỏ là thay đổi trình bày nhỏ, có thể cân nhắc nếu thiết kế cần phân biệt bằng biểu tượng ngoài màu/tone.

## Kết luận review

Phần S2 được rà soát **đạt review độc lập với phạm vi có giới hạn như trên**. Không có finding blocker về mất semantic status hoặc luồng loading/error/disabled trong các diff đã xem; xác nhận tổng thể vẫn phụ thuộc việc tách hoặc làm rõ các thay đổi ngoài bảng S2 trong working tree.
