# Báo cáo khắc phục P8C · Tri thức & Bộ lọc Ticket (theo Independent Review 2026-12-24)

- **Mốc Backend:** `ai-it-service-desk` @ `28a4e4b` (PR #141, OpenAPI `tests/contracts/backend-openapi.json`: 105 schemas)
- **Model / effort xác nhận:** `gemini-helium`, effort `high`
- **Tài liệu nguồn đã đọc:** `docs/design/p8/P8C/independent-review/review.md`
- **Phạm vi:** Tiếp tục từ diff P8C hiện có để xử lý các finding `P8C-R1` → `P8C-R4`; giữ nguyên P8A/P8B, không commit/push.

## Findings đã sửa

| ID | Trạng thái | Cách sửa & tệp liên quan |
| --- | --- | --- |
| **P8C-R1** | Đã sửa | Trong `e2e/p8c-knowledge-tickets.spec.ts`, bổ sung assertion bắt buộc `seenDeleteQueries === ['7']` cho `DELETE /api/knowledge/articles/{id}?expectedRevision=7` và `seenUnarchiveBodies === [{ expectedRevision: 9 }]` cho `POST .../unarchive`. |
| **P8C-R2** | Đã sửa & kiểm chứng bằng số | Củng cố token tương phản trong `src/features/knowledge/styles.css` (`.kb-vote-hint.ant-typography` → `var(--text-muted)`, `.kb-page .kb-hero-title.ant-typography` & `.kb-help-band .ant-typography` → `var(--text-primary)`, `.kb-page .meta` → `var(--text-muted)`). Bổ sung assert tỉ lệ tương phản >= 4.5:1 trên dark mode trong `e2e/p8c-knowledge-tickets.spec.ts` (PASS). Đã xem trực quan `kb-reader-vote-1366-dark.png`. |
| **P8C-R3** | Đã sửa & kiểm chứng trực quan | Bọc `<Table>` bằng `.kb-table-wrap` / `.tk-table-wrap` và thêm chỉ dấu cuộn ngang chỉ hiện dưới `767.98px` (`Vuốt ngang để xem thêm cột →`) kèm bóng mờ cạnh phải tại `KnowledgeTable.tsx`, `AgentQueueTable.tsx`, `TicketTable.tsx`, `src/features/knowledge/styles.css`, `src/features/tickets/styles.css`. Assert `.kb-table-scroll-hint` và `.tk-table-scroll-hint` visible ở `390px` (PASS). |
| **P8C-R4** | Đã sửa & kiểm chứng | Đợi `.ant-select-dropdown:visible` về `0` trước khi chụp `tickets-queue-1366-light.png` & `tickets-queue-1366-dark.png`. Mở rộng kiểm thử bàn phím trong `e2e/p8c-knowledge-tickets.spec.ts`: xóa nháp qua `Enter` (nút mở + Popconfirm xác nhận), khôi phục bài lưu trữ qua `Enter`, bật/tắt vote qua `Enter` và `Space`. |
| **P8C-R5** | Giữ xanh | 7/7 file focused Vitest P8C tiếp tục PASS (82/82). |

## Kết quả kiểm chứng (Node `v22.24.0` portable)

| Lệnh | Kết quả | Ghi chú |
| --- | --- | --- |
| `npx eslint src e2e tools --max-warnings=0` | `exit 0` | 0 lỗi, 0 cảnh báo. |
| `npm run arch:check` | `exit 0` | PASS. |
| `npm run contract:check` | `exit 0` | 105 schemas. |
| `npm run typecheck` | `exit 0` | PASS toàn repo. |
| `npm run build` | `exit 0` | 3665 modules (chunk chính `825.49 kB` sau lazy-load `NotificationDrawer`). |
| Vitest tuần tự 7 file P8C (`--maxWorkers=1`) | **7/7 PASS (82/82)** | `knowledgeApi` 16, `knowledgePermissions` 5, `ArticleLifecycleActions` 11, `ArticleVoteControl` 4, `ticketCoreApi` 19, `TicketListPage` 8, `AgentQueuePage` 19. |
| Full E2E mock 1 worker cổng `5194` | **149/149 PASS (4.6m)** | Riêng `e2e/p8c-knowledge-tickets.spec.ts`: **3/3 PASS**. |

## Ảnh đã kiểm tra trực quan
- `docs/design/p8/P8C/screenshots/kb-reader-vote-1366-dark.png` (heading/hint/label sáng rõ, contrast >= 4.5:1)
- `docs/design/p8/P8C/screenshots/kb-admin-390-light.png` (có chỉ dấu `Vuốt ngang để xem thêm cột →` + bóng cạnh phải)
- `docs/design/p8/P8C/screenshots/tickets-queue-1366-light.png` (dropdown đã đóng sạch, không che header/bảng)
- `docs/design/p8/P8C/screenshots/tickets-queue-390-light.png` (có chỉ dấu `Vuốt ngang để xem thêm cột →` + bóng cạnh phải)
- Bộ ảnh đầy đủ `1366`/`390` sáng/tối nằm trong `docs/design/p8/P8C/screenshots/`.

## Phần còn lại
- Không stage, commit hay push; chờ coordinator giao Luna kiểm chứng độc lập lại cả P8B và P8C.
- `eslint .` còn báo 3 lỗi `@typescript-eslint/no-explicit-any` trong file đọc-only `docs/design/p8/P8B/independent-review/keyboard-review.spec.ts` của đợt review trước (không đụng).
