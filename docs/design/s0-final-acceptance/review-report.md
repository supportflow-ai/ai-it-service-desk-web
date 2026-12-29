# Review độc lập S0 harness recovery

**Reviewer:** Codex `gpt-6-luna`, effort `high` (model fallback được duyệt; thông tin phiên khớp cấu hình dispatch).  
**Ngày:** 2026-12-23  
**Phạm vi:** Review `docs/design/s0-harness-recovery/` cùng JSON/log/evidence; chạy lại harness bằng Node portable `v22.24.0`; không sửa source/config/test, không ghi DB/Git.

## Kết luận

**BLOCKED / NOT_VERIFIED cho nghiệm thu S0 tổng thể.** Các cổng fixture browser trong harness khôi phục đạt khi chạy lại; không thấy bằng chứng P0/P1 trong phạm vi các cổng được kiểm tra. Tuy nhiên, acceptance S0 hiện có liệt kê Live stack là cổng 6 và bằng chứng hiện tại chỉ SKIPPED/NOT RUN; các port `4173`, `4175`, `4176`, `5173`, `5000`, `8000` đều không lắng nghe. Không thể kết luận tổng thể PASS WITH CAVEATS cho đến khi live gate được xác minh.

## Xác minh harness và các cổng

| Hạng mục | Kết quả review |
| --- | --- |
| Runtime | Binary portable được chỉ định tồn tại, trả `v22.24.0`; Playwright config chạy Vite preview qua `process.execPath`, port `4175`, `workers: 1`, `retries: 0`. |
| Harness | Chạy lại tuần tự bằng Node portable: 8/8 test đạt. Harness dùng fixture `e2e/fixtures`, `tests/proof`, `tests/fixtures`, builders; thao tác API đều được mock bằng `page.route`. Không phát hiện call ghi DB thật; JSON ghi `dbWrites: 0`. |
| Matrix | JSON và spec đối chiếu khớp: 7 viewport × 3 role × 3 mode = 63; Landing guest 7 × 3 = 21. Theme/meta, overflow, console/page errors được assert; system dark→light có assert riêng. |
| Routes | 17 route cốt lõi × 2 theme = 34, thêm 5 route × 2 theme = 10. Spec assert final path, theme, meta, overflow và lỗi console/page. |
| A11Y/Triage | Rerun đạt; report và JSON có target contrast, `focus-visible`, reduced motion, SLA và KB highlight. Triage card nằm trong card tại desktop/mobile, light/dark; ảnh evidence có đủ light/dark desktop. Phạm vi đo là các selector/route đã nêu, không phải kiểm toán toàn bộ UI. |
| Modal/keyboard | 6 modal chờ focus vào `.ant-modal-wrap`, nhấn Escape và xác nhận đóng + trả focus đúng trigger. Logout keyboard đạt 2 viewport; Tab tới nút, Enter logout, session bị xóa. |
| Users/Departments | Rerun đạt; `forceClicks: 0`, `dbWrites: 0`. Mock admin retry 500 → payload thiếu version → payload hợp lệ; role 409 khóa lưu sau refetch; unlock, lock/activate và department duplicate 409 → create 201 → edit 200 được assert trên browser. Trạng thái chỉ nằm trong mock memory. |
| RAG | Route workspace trả `result=null`; citation tích hợp **NOT_VERIFIED**. Report cũ ghi isolated component **NOT_RUN**, nhưng evidence độc lập 2026-12-23 có `rag-citation-fixture.log` PASS cho component cô lập với fixture giả. Điều này không chứng minh đường dữ liệu RAG live. |
| Live | **NOT RUN / BLOCKED**: sáu port trên không listener. Không khởi động/dừng service. |

## Full Vitest và E2E

Evidence `docs/design/s0-final-recheck/` có full Vitest **670/670 PASS** và full E2E **118/118 PASS**, nhưng không phải evidence mới nhất trong cây evidence được review. Log `docs/design/s0-independent-acceptance-evidence-2026-12-23/vitest-full.log` ghi 93 files, **667 passed, 3 failed**, exit 1 (22:16.9); do đó không thể xác nhận tuyên bố 670/670 là trạng thái gần nhất. Log E2E full 118/118 trong `s0-final-recheck` có exit 0; evidence độc lập 2026-12-23 chia suite thành các log nhỏ hơn và tổng được tóm tắt là 96/96, không tương đương full 118. Không chạy lại các bộ mặc định theo yêu cầu; cần phân biệt rõ các lượt/evidence này trước khi dùng chúng làm cổng hiện hành.

## Contrast và giới hạn ảnh hưởng

`.lp-preview-ai-state` text contrast tốt, nhưng border-vs-fill `1.68:1` light và `3.01:1` dark; border-vs-parent `1.51:1` light và `2.48:1` dark. Evidence cho biết preview stage cha mang `aria-hidden="true"`, nên phần tử không được expose cho assistive technology trong trạng thái được đo; ghi nhận là **P2 có điều kiện**, ảnh hưởng giới hạn vào chi tiết viền trong preview ẩn trợ năng, không phải lỗi live/đường thao tác chính. RAG panel null là hạn chế coverage tích hợp, tách biệt với isolated fixture pass.

## Evidence và quyết định tiếp theo

Harness rerun được lưu lại tại `docs/design/s0-harness-recovery/` theo config hiện hành. Log independent mới hơn và log full suite cũ hơn được giữ nguyên để đối chiếu; không có source/config/test/DB/Git write từ review này. Do live là cổng acceptance được liệt kê nhưng chưa chạy, trạng thái tổng thể vẫn **BLOCKED / NOT_VERIFIED**. Chưa đề xuất S1.
