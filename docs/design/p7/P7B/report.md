# P7B · Kiểm tra thị giác, khả năng truy cập và phân quyền

**Kết luận: FAIL** — có một kiểm tra chức năng modal không đạt; đồng thời hai lượt tuyến bị harness fail-closed vì fixture RAG thiếu. Các lượt keyboard sau khi dialog nhận focus, mobile logout, SLA keyboard, ma trận theme/viewport và kiểm tra a11y tổng quát đạt.

## Môi trường và phạm vi

- Node: `v22.24.0`, executable portable `C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`.
- Model/effort phiên: `gpt-6-luna`, `high` (được phiên phơi lộ).
- Dùng `dist/` hiện có; server loopback `http://127.0.0.1:4191`; harness fixture-only, `dbWrites: 0`.
- P5C chạy đủ 5 suite, 7 viewport (`360x800`, `390x844`, `768x1024`, `1024x768`, `1366x768`, `1440x900`, `1920x1080`), theme light/dark/system; có screenshot cho các lượt.

## Cổng kiểm tra

| Cổng | Kết quả | Ghi chú |
| --- | --- | --- |
| Đăng nhập | 63/63 PASS | 7 kích thước × 3 vai trò × 3 theme |
| Landing khách | 21/21 PASS | Có system chuyển tối → sáng |
| Tuyến chính | 32/34 | Hai ca Agent Ticket Workspace fail do request RAG không có fixture, nhận HTTP 501 |
| Tuyến bổ sung | 10/10 PASS | JSON lưu URL kỳ vọng/thực tế và heading |
| Dialog Escape + trả focus | 5/6 | 5 dialog đạt; `transfer-team` có lỗi fixture RAG 501. Trên `/support-teams`, 8/8 lượt sau khi focus thật đóng và trả focus đúng |
| Escape trước khi dialog nhận focus | 4 ghi nhận | Animation thường: Escape sớm không đóng; đây là ranh giới rc-dialog/harness đã ghi, không cộng vào lượt dialog sau focus |
| Logout keyboard mobile | 2/2 PASS | 360×800 và 390×844, 5 lần Tab tới logout, signed out về `/login` |
| SLA keyboard 1366×768 | 12/12 PASS | 2 bảng cần cuộn ngang; ArrowRight tới cột cuối được |
| Users / Departments | PASS | Users click thật, không force click; luồng vai trò/trạng thái và thao tác department hoàn tất bằng fixture |
| Reduced motion | PASS | Probe reduced motion đạt |
| Contrast | PASS trong probe | `a11y.json` ghi dữ liệu RGB và tỉ lệ theo phần tử; không có kết luận lỗi contrast trong kết quả suite. Không bao phủ mọi trạng thái UI ngoài các probe harness |
| Focus ring 2px | Chưa đủ số liệu kết luận | Harness ghi outline width nhưng không tổng hợp xác nhận mọi focus target đạt 2px; không đánh dấu PASS độc lập |
| Overflow | PASS trong probe đã chạy | `pageOverflow`/card overflow trong tuyến đều rỗng; workspaceCardOverflowCount = 0. Bao phủ theo route và viewport harness, không phải toàn bộ trạng thái động |
| Console/runtime errors | 2 lỗi 501 | Hai console error ở Agent Ticket Workspace light/dark, cùng request fixture RAG thiếu; các suite còn lại không báo lỗi runtime bất ngờ quan trọng |

## Findings

| ID | Mức độ | Loại | Mô tả và tái hiện | Bằng chứng / nghi vấn |
| --- | --- | --- | --- | --- |
| P7B-F01 | Trung bình · cổng harness | Tuyến/fixture | Mở `/agent-workspace/tickets/10000000-0000-0000-0000-000000000001` với vai trò Agent. App gọi `GET /api/tickets/10000000-0000-0000-0000-000000000001/rag-suggestions`; fixture fail-closed trả 501. URL và heading vẫn đúng nhưng suite tính fail. Cùng phát sinh trong dialog `transfer-team`; chưa đủ bằng chứng để quy lỗi cho sản phẩm vì P5C ghi rõ RAG isolated không có trong fixture. | `run-20261224/routes.json`, `escape.json`; screenshot `routes-core__agent__agentticketworkspace__1440x900__light.png` và `...dark.png`. Nghi vấn: `docs/design/p5/P5C/preflight/fixtures.mjs` (thiếu fixture) hoặc `src` consumer RAG chỉ khi xác nhận lỗi live. |
| P7B-F02 | Trung bình · a11y | Escape sớm | Ở `/support-teams`, mở Tạo đội/Sửa và nhấn Escape khoảng 101–112 ms khi motion bình thường, trước khi focus vào `.ant-modal-wrap`: modal vẫn mở. Sau focus thật, Escape đóng và trả focus đúng ở cả 8/8 case, gồm reduced motion. Hành vi trước focus được harness dự liệu là giới hạn `rc-dialog`; nếu yêu cầu sản phẩm là Escape đóng ngay lúc animation thì đây là lỗi cần xử lý. | `run-20261224/escape.json`, ảnh `escape__admin__support-teams-create-team__1366x768__light__normal.png`. Nghi vấn được P5C nêu: `src/shared/ui/ActionModal.tsx` / thời điểm focus của `rc-dialog@9.6.0`. |
| P7B-F03 | Thấp · bằng chứng còn thiếu | A11y | Harness không đưa ra tổng hợp xác nhận độ dày focus ring 2px trên mọi target; do đó tiêu chí này chưa được chứng minh, chưa có finding lỗi thị giác tái hiện được. | `run-20261224/a11y.json`; cần đo trực quan các trạng thái focus của các màn hình trọng tâm nếu cần đóng cổng tuyệt đối. |

### Khác biệt thẩm mỹ

Không ghi nhận khác biệt thẩm mỹ độc lập đủ bằng chứng để lập finding. Ảnh được lưu theo từng lượt để đối chiếu; harness hiện tập trung đo layout, contrast, route và tương tác, chưa có chấm điểm thị giác so sánh với mẫu chuẩn.

## Bằng chứng

- JSON tổng hợp: [`summary.json`](run-20261224/summary.json)
- Ma trận: [`matrix.json`](run-20261224/matrix.json)
- Routes: [`routes.json`](run-20261224/routes.json)
- Dialog/Escape: [`escape.json`](run-20261224/escape.json)
- SLA keyboard: [`sla-scroll.json`](run-20261224/sla-scroll.json)
- A11y/contrast/mobile: [`a11y.json`](run-20261224/a11y.json)
- 140 ảnh chụp: [`screenshots/`](run-20261224/screenshots/)

Không sửa source/test/config. RAG citation isolated được P5C đánh dấu NOT_RUN vì cần mount component ngoài dist runtime; báo cáo này không tuyên bố phần đó đã kiểm chứng.
