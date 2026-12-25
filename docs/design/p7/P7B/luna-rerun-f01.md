# P7B · Chạy lại finding F01

**Kết luận cập nhật: PASS WITH CAVEATS.** P7B-F01 đã đóng: sau khi đọc fixture RAG mới và chạy lại `routes` + `escape`, toàn bộ tuyến đạt, cả sáu dialog đạt và không còn lỗi 501. Hai giới hạn cũ vẫn giữ nguyên: P7B-F02 (Escape trước focus trong animation thường) và P7B-F03 (chưa có bằng chứng tổng hợp cho focus ring 2px trên mọi target).

## Môi trường

- Node `v22.24.0`, portable: `C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`.
- Model/effort phiên: `gpt-6-luna`, `high`.
- Chỉ chạy suites `routes,escape` trên `dist/` hiện tại, loopback `127.0.0.1:4192`; fixture-only, `dbWrites: 0`.
- Đầu ra mới: [`rerun-f01/`](rerun-f01/), không ghi đè bằng chứng P7B ban đầu.

## Kết quả cổng chạy lại

| Hạng mục | Kết quả |
| --- | --- |
| Tuyến chính | 34/34 PASS |
| Tuyến bổ sung | 10/10 PASS |
| Dialog Escape + trả focus | 6/6 PASS |
| `/support-teams` sau khi focus thật | 8/8 PASS |
| Lỗi HTTP/console 501 | 0 |
| Escape trước focus trong animation thường | 4 ghi nhận còn lại |

`fixtures.mjs` là untracked trong checkout nên `git diff` không hiển thị patch; nội dung hiện có được đọc trực tiếp. Nhánh route nhận diện `/api/tickets/:id/rag-suggestions`, từ chối vai trò không phải Agent/Admin bằng 403 và trả `NoEvidence` cho ticket đã có trong fixture; các route ticket không khớp vẫn đi qua nhánh fail-closed.

## Finding

- **P7B-F01 — Đã đóng.** Kết quả mới tái hiện đầy đủ `34/34`, `10/10`, `6/6`, `8/8` và không còn 501. Trước khi đóng finding này, ảnh/log cũ trong `run-20261224/` vẫn phản ánh lần chạy fixture thiếu; bằng chứng xác nhận mới ở [`routes.json`](rerun-f01/routes.json), [`escape.json`](rerun-f01/escape.json), [`summary.json`](rerun-f01/summary.json) và ảnh trong [`screenshots/`](rerun-f01/screenshots/).
- **P7B-F02 — Còn caveat.** 4 lượt nhấn Escape trước khi focus vào dialog trong animation thường không đóng modal; sau khi focus thật, 8/8 lượt support teams đóng và trả focus đúng. Đây là hành vi đã quan sát, cần chủ sản phẩm quyết định yêu cầu Escape trong khoảng pre-focus.
- **P7B-F03 — Còn caveat.** Harness chưa tổng hợp xác nhận focus ring 2px cho mọi target, nên tiêu chí này vẫn chưa được chứng minh; chưa có lỗi focus ring tái hiện được trong lần chạy này.

Ma trận, mobile logout, SLA, contrast và các cổng ngoài `routes`/`escape` không chạy lại trong lượt này; verdict cập nhật kế thừa kết quả P7B ban đầu và chỉ thay kết luận F01 dựa trên bằng chứng chạy lại.
