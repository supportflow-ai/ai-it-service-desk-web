# Review độc lập P6 (P6A + P6B + wiring + P6C E2E)

Ngày: 2026-12-24  
Node: `v26.13.0` (`C:\Program Files\nodejs\node.exe`); không thấy Node `v22.24.0`.  
Model/effort của phiên hiện tại: `gpt-6-luna`, `high` (giá trị phiên hiển thị trong preamble).

## Kết luận: PASS WITH CAVEATS

Các luồng dữ liệu, quyền, escaping, trạng thái phiên, cache và thao tác retry đã vượt qua kiểm tra mã cùng kiểm thử chạy lại. P6 có thể chuyển sang P7 với caveat về kích thước file E2E và xác nhận runtime Node 22 trên CI. `npm run build` vừa chạy thành công trước Playwright, vì vậy E2E dùng bản build hiện tại khớp source working tree tại thời điểm kiểm tra.

## Findings

| ID | Mức độ | File/dòng | Mô tả | Khuyến nghị |
| --- | --- | --- | --- | --- |
| P6-IR-01 | Thấp | `e2e/rag-suggestions.spec.ts` (593 dòng) | Vượt giới hạn 300 dòng trong tiêu chí review; file tập trung nhiều scenario E2E và screenshot loops. Không gây lỗi chức năng, lint hay test. | Khi chỉnh sửa E2E tiếp, tách nhóm scenario/screenshot sang spec/module riêng và giữ fixture dùng chung. |

Không phát hiện finding bảo mật hoặc logic mức cao/blocking.

## Kiểm chứng theo hạng mục

- **XSS/link:** nội dung answer/title/snippet hiển thị bằng React text; không thấy render HTML thực thi. `ragSafety` kiểm tra UUID và chỉ cho phép internal path một dấu `/`, từ chối scheme, `//`, `..`, backslash và control chars. E2E chạy lại khẳng định payload XSS không tạo element thực thi; ảnh 360px light kiểm tra trực quan cũng hiển thị payload như text thuần.
- **Score/auto-apply:** score được hiển thị là điểm thô (0.87), không đổi sang `%`; UI nêu rõ AI chỉ gợi ý và không tự gửi comment/ghi quyết định. Test E2E kiểm tra không phát sinh request ghi.
- **Quyền/session:** route và wiring chỉ bật panel cho Agent/Admin; roles null/Requester không gọi RAG. Unit/E2E bao gồm Requester 0 request, logout/session expiry xóa nội dung. Hook scope cache theo ticket/session/revision/role, hủy/xóa query cũ và kiểm tra session/key trước/sau await.
- **Race/cache:** test chậm A trả sau B giữ nội dung B; 401/403/404 ẩn dữ liệu cũ. Lỗi provider không lộ chuỗi thô; retry hữu hạn, timeout không auto-retry; keyboard retry giữ focus. Retry-After được hook đọc để ngăn auto-retry và điều kiện `canRetry` tôn trọng thời gian chờ.
- **Kiến trúc:** lint/arch check pass; không thấy UI import API trực tiếp hay cross-feature deep import trong các file P6 đã rà. Màu mới dùng token; không tìm thấy mã màu hardcode trong thành phần RAG. Hầu hết file được rà dưới 300 dòng; spec E2E là ngoại lệ nêu trên.
- **Flows assertion:** thay đổi ở `e2e/flows.spec.ts` chỉ thêm request RAG kỳ vọng cho Admin; assertion vẫn so sánh tập request đã sort chính xác, không nới/loại bỏ assertion.
- **Ảnh/log:** có đủ 30 PNG theo 360/390/1366px và light/dark, nhãn MOCK hiện trong ảnh Answered giả lập. `layout-checks.jsonl` ghi kết quả không tràn. Rà network log thấy các trường chỉ gồm test/method/path/status/hadAuthorization/note, không chứa token/cookie/giá trị Authorization; không có bản ghi của test Requester (0 request RAG). Lệnh Playwright vừa chạy cập nhật evidence log; file log hiện có 42 dòng vì chứa cả dữ liệu trước và lần chạy này.

## Kết quả lệnh chạy lại

| Lệnh | Exit code thật | Kết quả |
| --- | ---: | --- |
| `node -v` | 0 | `v26.13.0`; caveat do không có `v22.24.0` |
| `npm run lint` | 0 | ESLint và `arch:check` PASS |
| `npm run typecheck` | 0 | PASS |
| `npm run contract:check` | 0 | PASS, 105 schemas |
| `npx vitest run src/features/ai-assistance src/app/compositions/WorkspaceAiPanels.test.tsx --reporter=default` | 0 | 17 files, 186 tests PASS |
| `npm run build` | 0 | Vite production build PASS; có cảnh báo chunk lớn hơn 500 kB |
| `npx playwright test e2e/rag-suggestions.spec.ts` | 0 | 17/17 PASS, bao gồm screenshot/overflow |

## Sẵn sàng P7

P6 đủ sẵn sàng để bắt đầu P7A/P7B/P7C: contract, typecheck, lint, unit, build và E2E đều pass trên Node `v26.13.0`; quyền và dữ liệu được kiểm chứng với fixture loopback. Trước khi coi pipeline chuẩn hoàn tất, xác nhận lại trên Node `v22.24.0` (hoặc Node version được CI quy định). P6 E2E không xác nhận live provider/pgvector; việc đó không cản chuyển sang P7 nếu vẫn nằm ngoài phạm vi P7.
