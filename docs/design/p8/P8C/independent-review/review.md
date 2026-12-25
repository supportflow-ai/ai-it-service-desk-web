# Rà soát độc lập P8C — checkpoint 2026-12-24

## Trạng thái

Rà soát độc lập đang dở dang; không commit/push, không sửa code/test và không đụng phạm vi P8B. Đã xác nhận diff P8C hiện đang nằm trong working tree chung với các thay đổi P8B và phạm vi khác, nên báo cáo này chỉ đánh giá Knowledge visibility/unarchive/delete draft/vote và ticket filters `me`/`queue`.

## Mốc và trạng thái diff

- Contract baseline: backend `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`; snapshot `tests/contracts/backend-openapi.json`.
- Có thay đổi trong Knowledge API/contract/model/permissions, query/mutation/UI và tests; gồm visibility, unarchive, delete draft, vote. Có thay đổi Ticket API/query/model/UI/tests cho `me` query/status và queue query/teamId/assigneeId.
- E2E đã đổi payload tạo/lưu draft để gửi `visibility: 0`.
- `git status` cho thấy nhiều file tracked ngoài P8C (P8B và các feature khác) cùng nhiều artifact untracked. Không thể quy toàn bộ working tree cho P8C; giữ nguyên phạm vi này để coordinator phân luồng.

## Kiểm tra đã chạy

| Lệnh | Kết quả |
|---|---|
| Node | `v22.24.0` (portable runtime từ Temp) |
| `npm run typecheck` | PASS, exit 0; chạy `tsc -b`, test TS và contract TS. Lỗi spec ở dòng 173 không tái hiện trong lần chạy này. |
| Focused Vitest | Lần chạy nhóm ban đầu chỉ in RUN rồi dừng; các file được chạy lại riêng sau đó, kết quả 82/82 pass ở mục tiếp theo. |
| E2E mock P8C trên port 5192 | Chưa chạy; chưa có kết quả. |

## Screenshot

Đã xác nhận có artifact `kb-admin-1366-{light,dark}.png`, `kb-admin-390-light.png`, `kb-reader-vote-1366-{light,dark}.png`, `kb-reader-vote-390-dark.png`, `tickets-me-1366-light.png`, `tickets-queue-1366-{light,dark}.png`, `tickets-queue-390-light.png`. Chưa thực hiện đánh giá trực quan/đối chiếu quyền từ ảnh; kiểm tra sự hiện diện không được tính là kiểm chứng UI.

## Findings tạm thời

- Typecheck hiện qua được, vì vậy chưa xác nhận được lỗi spec dòng 173 được nêu trong yêu cầu. Cần coordinator cung cấp/đối chiếu lỗi cụ thể nếu lỗi đến từ lần chạy hoặc revision khác.
- Tại checkpoint ban đầu còn thiếu focused Vitest/E2E/ảnh; đã hoàn tất phần kiểm thử và đánh giá ảnh ở mục tiếp theo. Các findings giao sửa UI còn mở.
- Cần tiếp tục đối chiếu request/response và quyền từng action/query với OpenAPI 28a4e4b, sau đó giao sửa theo findings đã tái hiện.

## Checkpoint bàn giao

Không có thay đổi code. Checkpoint ban đầu được cập nhật bằng kết quả tiếp tục ở dưới.

## Tiếp tục kiểm tra — 2026-12-24

### OpenAPI và quyền

Đối chiếu trực tiếp `tests/contracts/backend-openapi.json` tại backend `28a4e4b`:

- `GET /knowledge/articles`: query `query`, `tag`, `status`, `visibility`, `page`, `pageSize`; caller list gửi status/visibility dạng enum số. `searchPublished` cố định `status=Published` và bỏ `visibility`, phù hợp public reader backend lọc theo role.
- `DELETE /knowledge/articles/{id}`: `expectedRevision` query, response 204. `POST .../{id}/unarchive`: OpenAPI có query `expectedRevision` tùy chọn và JSON `UnarchiveArticleRequest`; client gửi revision trong JSON body, đúng body contract. Vote dùng PUT/DELETE, response 200; client gửi `{isHelpful}` cho PUT.
- `/tickets/me` hỗ trợ `query`, `status`; `/tickets/queue` hỗ trợ `query`, `teamId`, `assigneeId` cùng bộ lọc đã có. Param names và kiểu client khớp snapshot.
- UI Knowledge cho Admin/Agent quản lý; edit/lifecycle giới hạn tác giả hoặc Admin và trạng thái phù hợp; vote yêu cầu authenticated, Published, và Internal chỉ staff. Requester đọc Public Published. Queue route dành staff, `/me` theo session hiện tại. Đây là UI eligibility, backend vẫn phải enforce.

### Cache và lỗi

- Ticket list key gồm page/pageSize/filters; queue key gồm toàn bộ filters nên query args đổi không dùng chung cache sai. Query mặc định retry behavior của TanStack Query vẫn áp dụng cho GET; ticket auth loss được xử lý ở page để không hiển thị cache stale.
- Knowledge writes tắt retry; thành công cập nhật detail và invalidate list/version. Delete bỏ detail cache rồi invalidate list/version. Vote cập nhật detail và invalidate list; lỗi 404/409 invalidate detail. Response được validate runtime.
- Delete gửi revision qua query; unarchive gửi revision qua JSON body được khai báo trong schema (query parameter cùng tên optional). Cách gửi hiện tại phù hợp hai operation; E2E mock lifecycle vẫn nên assert revision để chống regression.

### Kết quả thực chạy

- `npm run build`: PASS, exit 0, Node `v22.24.0`. Vite cảnh báo chunk `index-Ch60WPME.js` 953.48 kB > 500 kB.
- E2E P8C mock, port 5192, workers=1: PASS 3/3 trong 23.2s. Các test xác nhận Knowledge visibility filter/unarchive/delete, vote toggle/remove/409/ẩn Internal với Requester, Ticket `/me` và `/queue` filters/URL, 403 không hiển thị row cache và responsive layout. Chạy config riêng `playwright.p8c.config.mjs`; kết quả JSON dưới thư mục `independent-review`.
- Lúc chạy E2E, process khác đang chạy `AdminUsersPage.test.tsx`; sau khi process kết thúc, focused suite P8C được chạy riêng.

### Rà ảnh và bàn phím

E2E tạo lại screenshot desktop/mobile light/dark. Kiểm tra ảnh thực cho thấy:

- `screenshots/kb-reader-vote-1366-dark.png`: heading article, hint vote và prompt phụ có tương phản rất thấp/gần chìm trên nền dark.
- `screenshots/kb-admin-390-light.png`, `tickets-queue-390-light.png`: bảng rộng hơn viewport và nội dung cột bên phải bị cắt; document không overflow ngang (E2E pass) nhưng ảnh cho thấy người dùng mobile có thể không nhận ra vùng bảng cuộn ngang.
- `screenshots/tickets-queue-1366-light.png`: ảnh chụp có dropdown assignee đang mở, overlay che một phần header/bảng; đóng dropdown trước screenshot để evidence phản ánh trạng thái ổn định.
- Keyboard coverage hạn chế: E2E chỉ nhấn Escape trong dropdown rồi click heading; chưa xác minh thao tác filter, modal xác nhận delete/unarchive và vote hoàn toàn bằng Tab/Enter/Space.

### Findings cần sửa/đóng

| ID | Mức | Vị trí | Finding / việc cần làm |
|---|---|---|---|
| P8C-R1 | Closed | `e2e/p8c-knowledge-tickets.spec.ts:102-114` | E2E assert delete `expectedRevision` query và unarchive JSON body theo OpenAPI. |
| P8C-R2 | Closed | `screenshots/kb-reader-vote-1366-dark.png` | Dark contrast assertion >= 4.5:1 pass; token reference title 15.61:1, hint 8.42:1. |
| P8C-R3 | Closed | `screenshots/*390*` | Scroll hint hiển thị và E2E assert trên màn 390px; bảng cuộn ngang trong vùng riêng. |
| P8C-R4 | Closed with caveat | `screenshots/tickets-queue-1366-light.png`, `e2e/p8c-knowledge-tickets.spec.ts:144-166, 216-267` | Screenshot ổn định; Enter/Space test cho hành động chính. Chưa kiểm hết focus path bằng Tab. |
| P8C-R5 | Closed | 7 file Vitest | 82/82 focused tests pass; không còn blocker test trong các file đã rà. |

Tổng kết cập nhật tại mục “Xác minh sau cập nhật Gemini”: PASS WITH CAVEAT; screenshot/keyboard findings đã được xác nhận xử lý.


### Focused Vitest tiếp tục

Do P8B worker test `AdminUsersPage` đã kết thúc, chạy riêng từng file với `--maxWorkers=1 --reporter=verbose`; tất cả đều exit 0:

| File | Tests |
|---|---:|
| `src/features/knowledge/api/knowledgeApi.test.ts` | 16 passed |
| `src/features/knowledge/model/knowledgePermissions.test.ts` | 5 passed |
| `src/features/knowledge/components/admin/ArticleLifecycleActions.test.tsx` | 11 passed |
| `src/features/knowledge/components/reader/ArticleVoteControl.test.tsx` | 4 passed |
| `src/features/tickets/api/ticketCoreApi.test.ts` | 19 passed |
| `src/features/tickets/pages/TicketListPage.test.tsx` | 8 passed |
| `src/features/tickets/pages/AgentQueuePage.test.tsx` | 19 passed |
| **Tổng** | **82 passed / 7 files** |

Sau test, không còn tiến trình vitest/playwright/vite thuộc lượt này; preview server port 5192 được Playwright đóng. Không dừng tiến trình ngoài lượt này.

### Kết luận cập nhật

Typecheck/build, 82 focused Vitest và P8C E2E mock 3/3 đều đạt. API methods/query, quyền UI, cache và lỗi 403/409 được kiểm thử chính trong phạm vi. Chưa có finding contract nghiêm trọng; `expectedRevision` unarchive body hợp lệ theo OpenAPI. Còn các việc UI: tăng tương phản dark, làm bảng mobile rõ vùng cuộn, chụp lại queue sau khi dropdown đóng và bổ sung keyboard coverage cho modal/action.



## Xác minh sau cập nhật Gemini — 2026-12-24

### E2E và runtime

- Runtime xác nhận `v22.24.0`; không chạy build/Vitest để tránh P8B đang chạy full suite.
- `npx playwright test --config docs/design/p8/P8C/independent-review/playwright.p8c.config.mjs`: PASS 3/3, 23.2s, workers=1, preview `127.0.0.1:5192`. Output JSON và test artifacts nằm dưới `independent-review`; Playwright đã đóng preview server do lượt này mở.
- Test lifecycle xác nhận delete gửi `expectedRevision` query `7`, unarchive body `{ expectedRevision: 9 }`; vote Enter tạo vote và Space bỏ vote. Admin lifecycle delete/unarchive đều thao tác modal bằng Enter.
- Dark contrast assertion chạy trên computed rendered CSS cho title và vote hint và bắt buộc >= 4.5:1; E2E pass. Từ token fg/bg của dark theme, title `#f0f2ee` trên `#161a17` = **15.61:1**, hint `#bcc4bc` trên `#222824` = **8.42:1** (WCAG formula). Đây là cặp token tham chiếu; kiểm tra runtime của test pass riêng trên computed colors.
- Scroll hint hiện thấy rõ trong screenshot `tickets-queue-390-light.png` (“Vuốt ngang để xem thêm cột →”); test assert `.tk-table-scroll-hint` visible cho Knowledge và Ticket mobile.
- Queue screenshot desktop mới (`tickets-queue-1366-light.png`, dark tương ứng) không còn dropdown phủ bảng; mobile 390 light có scroll hint. Reader có desktop light/dark và mobile dark; admin có desktop light/dark, mobile light. No document horizontal overflow assertions pass.

### Đóng finding so với checkpoint trước

- P8C-R1: **Closed/caveat** — contract revision đúng; E2E nay assert query delete và JSON body unarchive.
- P8C-R2: **Closed** — dark text cải thiện; ratio token 15.61:1/8.42:1 và runtime threshold pass.
- P8C-R3: **Closed** — scroll hint được thêm và nhìn thấy trên mobile, bảng giữ scroll ngang nội bộ.
- P8C-R4: **Closed** — ảnh queue ổn định sau khi đóng dropdown; E2E kiểm Enter cho delete/unarchive/vote và Space để gỡ vote. Chưa kiểm mọi focus path bằng Tab theo trình tự đầy đủ.
- P8C-R5: focused Vitest **82/82 pass ở lượt trước**; không rerun vì yêu cầu tránh trùng full Vitest đang chạy cho P8B.

### Verdict

**PASS WITH CAVEAT.** OpenAPI alignment, quyền UI, cache/error handling, screenshot responsive, dark contrast, keyboard action chính, và mock E2E đều đã được kiểm tra; không sửa source/test hay commit. Caveat duy nhất là chưa chạy lại Vitest/build trong lượt xác nhận này do P8B đang chạy đồng thời; bằng chứng Vitest 82/82 là từ lượt review trước trên cùng working tree.


## Audit bàn phím riêng — 2026-12-24

Không chạy suite tổng. Mở Vite preview trên 5192 bằng Node 22.24.0 và chạy script Playwright thuần, không dùng `.focus()` hay thao tác chuột. Bằng chứng chi tiết (mỗi Tab stop tới target, role, accessible name/text, rect, `:focus-visible`, reverse target và popup return) nằm tại `keyboard-tab-audit-results.json`; script tái chạy ở `keyboard-tab-audit.mjs`.

| Viewport | Vai trò/route | Điều khiển tới bằng Tab | Kết quả |
|---:|---|---|---|
| 390, 1366 | Admin `/knowledge/manage` | `Phạm vi hiển thị` | Tab tới input combobox; focus-visible true; Enter mở popup; Escape đóng và trả focus đúng combobox; Shift+Tab quay về button trước. |
| 390, 1366 | Requester `/requester-dashboard/tickets` | `Tìm yêu cầu của tôi` | Tab tới input; focus-visible true; Shift+Tab quay về link trước. |
| 390, 1366 | Requester `/requester-dashboard/tickets` | `Lọc trạng thái yêu cầu` | Tab tới combobox; focus-visible true; Enter/Escape popup; focus trả đúng; Shift+Tab về button trước. |
| 390, 1366 | Agent `/agent-workspace?scope=all` | `Tìm trong hàng đợi` | Tab tới input; focus-visible true; Shift+Tab về button trước. |
| 390, 1366 | Agent `/agent-workspace?scope=all` | `Đội hỗ trợ` | Tab tới combobox; focus-visible true; Enter/Escape popup; focus trả đúng; Shift+Tab về combobox `SLA` (390) hoặc nút tab trước đó (1366). |

Kết quả là **10/10 trường hợp tới đúng target**, tất cả focus được hiển thị; 6/6 popup checks mở được và trả focus đúng; Shift+Tab đi lùi khỏi target, không mắc kẹt trong focus loop. Task không chụp ảnh riêng của focus ring; bằng chứng là browser `:focus-visible` cùng tọa độ phần tử trong JSON.

### Verdict keyboard cập nhật

Caveat keyboard trước đây được đóng cho các điều khiển trên ở hai viewport. Chưa audit từng control của mọi trang P8C (ví dụ từng hành động lifecycle ở mọi status, mọi tổ hợp Tab trong popup) hoặc từng role không nêu trong bảng; không khái quát kết quả thành kiểm toán keyboard toàn ứng dụng. Preview port 5192 do audit mở đã được đóng, không còn listener ở port này.
