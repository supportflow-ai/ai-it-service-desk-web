# Báo cáo P6.5 · Sửa lỗi giữ dữ liệu cũ (stale cache) sau 401/403/404 refetch

## 1. Môi trường & thông tin phiên

- **Repo:** `ai-it-service-desk-web` (nhánh `p0-dev-integration`)
- **Node mặc định trên máy:** `v26.13.0` (`C:\Program Files\nodejs\node.exe`)
- **Node dùng để kiểm tra:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`) — xem [node-version.txt](./node-version.txt)
- **Model & effort:** Gemini Helium (High) (`model=gemini-helium`, `effort=high`)
- **Ngày chạy:** 2026-12-24 (UTC+07:00)

## 2. Nguyên nhân gốc (Root cause)

TanStack Query giữ lại `data` cũ từ lần tải `200` trước đó khi một lần background refetch thất bại. Ở phần còn lại của feature `tickets` (`TicketDetailPage`, `TicketWorkspacePage`, `TicketTimeline`, `TicketAttachmentSection`, `AgentQueuePage`), UI đã ẩn dữ liệu cũ khi mất quyền. Tuy nhiên hai màn hình phiếu cá nhân chưa làm tương tự (đã ghi nhận tại `docs/design/SCREEN_INVENTORY.md`):

1. **`TicketListPage.tsx`**: điều kiện render bảng là `(!tickets.error || tickets.data)`. Khi refetch trả `401`/`403`/`404` và `tickets.data` còn cache cũ, bảng vẫn render toàn bộ dòng phiếu cũ cùng tổng số phân trang ngay bên dưới `ErrorState`.
2. **`RequesterDashboard.tsx`**: đọc trực tiếp `ticketsQuery.data` cho cả khối thống kê (`StatCard` + ghi chú `Tính trên X yêu cầu gần nhất...`), khối `Empty` (`Bạn chưa có yêu cầu nào.`) và bảng yêu cầu gần đây (`tk-recent-table`). Khi refetch trả `401`/`403`/`404`, toàn bộ dữ liệu cũ vẫn hiển thị kèm `ErrorState`.
3. **`ticketErrorMessage.ts`**: helper `isAccessLostError` mới chỉ kiểm tra `403` và `404`, chưa bao gồm `401` (lớp phòng vệ bổ sung nếu một lỗi `401` đi tới `query.error` trước/ngoài luồng xóa phiên).

Ghi chú về `401` và cơ chế retry:
- Ở tầng HTTP (`apiClient.ts` + `AuthProvider.tsx`), `401` trên request có phiên đã gọi `onUnauthorized` để xóa phiên và `queryClient.clear()`. Bổ sung `401` vào `isAccessLostError` bảo đảm cả tầng render cũng không hiển thị dữ liệu cũ nếu `query.error` giữ `401`.
- `AppProviders.tsx` cấu hình `retry: shouldRetryQuery`, trong đó `401`/`403`/`404` không bao giờ tự retry (`false`), còn lỗi mạng/`5xx` tự retry tối đa 1 lần (`failureCount < 1`). Nút `Thử lại` trên `ErrorState` cho phép người dùng chủ động tải lại mà không tạo vòng lặp retry vô hạn.
- Các thông báo lỗi tiếng Việt lấy từ `normalizeError` (`src/shared/api/httpError.ts`), không lộ lỗi thô từ server/provider:
  - `401`: `Thông tin đăng nhập hoặc phiên đăng nhập không hợp lệ.`
  - `403`: `Bạn không có quyền thực hiện thao tác này.`
  - `404`: `Không tìm thấy dữ liệu yêu cầu.`

## 3. Thay đổi tối thiểu đã thực hiện

| Tệp | Số dòng | Thay đổi |
| --- | ---: | --- |
| [ticketErrorMessage.ts](../../../../src/features/tickets/lib/ticketErrorMessage.ts) | 38 | Mở rộng `isAccessLostError` để trả `true` cho `401`, `403`, và `404`. |
| [TicketListPage.tsx](../../../../src/features/tickets/pages/TicketListPage.tsx) | 41 | Tính `result = isAccessLostError(tickets.error) ? undefined : tickets.data`; chỉ render `<Card><TicketTable ... /></Card>` khi `!tickets.error || result`. Giữ nguyên hành vi cho `200`, loading ban đầu, và refetch `5xx`/mạng (giữ dữ liệu cũ kèm lỗi và nút `Thử lại`). |
| [RequesterDashboard.tsx](../../../../src/features/tickets/components/queue/RequesterDashboard.tsx) | 207 | Tính `ticketData = isAccessLostError(ticketsQuery.error) ? undefined : ticketsQuery.data` và dùng `ticketData` thay cho `ticketsQuery.data` ở `tickets`, `totalCount`, khối `StatCard` và khối `Empty`. Giữ nguyên hành vi cho `200`, loading ban đầu, `Kho tri thức`, và refetch `5xx`/mạng. |
| [TicketListPage.test.tsx](../../../../src/features/tickets/pages/TicketListPage.test.tsx) | 137 | Test mới (7 ca): `200` có dữ liệu, `200` rỗng, refetch `403`, refetch `404`, `query.error` `401`, refetch `500` giữ dữ liệu cũ + nút `Thử lại`, initial `500` không hiện empty wording; kiểm tra không lộ chuỗi lỗi thô và giữ nguyên phiên khi `403`/`404`. |
| [RequesterDashboard.test.tsx](../../../../src/features/tickets/components/queue/RequesterDashboard.test.tsx) | 194 | Bổ sung 5 ca (tổng 11 ca): refetch `403`, refetch `404`, `query.error` `401`, `200` rỗng -> refetch `403`, refetch `500` giữ dữ liệu cũ + nút `Thử lại`; kiểm tra ẩn toàn bộ dòng phiếu, `StatCard`, ghi chú tổng số và không lộ chuỗi lỗi thô. |

Tuân thủ kiến trúc & phạm vi:
- Không gọi HTTP trực tiếp từ UI, không hardcode màu mới, tất cả file đều `< 300` dòng.
- Không sửa backend, `src/features/ai-assistance/`, `e2e/`, Auth/User/Contract.
- Không thực hiện git stage/commit/push/PR/reset/stash.

## 4. Kết quả tái hiện trước fix vs xác nhận sau fix

### Trước khi sửa code sản xuất (`TicketListPage.test.tsx` + `RequesterDashboard.test.tsx`)

- **Exit code:** `1`
- **Tổng hợp:** `2 failed (2)` test files · **`7 failed | 11 passed (18)`** tests · `Duration: 13.16s`
- **Bằng chứng:** [before-vitest.log](./before-vitest.log), [before-vitest.json](./before-vitest.json)
- **7 ca lỗi đúng nguyên nhân:**
  1. `TicketListPage hides stale rows and shows a safe message when refetch returns 403`
  2. `TicketListPage hides stale rows and shows a safe message when refetch returns 404`
  3. `TicketListPage hides stale rows when query holds a 401 error`
  4. `hides stale tickets, counts and notes when refetch returns 403`
  5. `hides stale tickets, counts and notes when refetch returns 404`
  6. `hides stale tickets and counts when query holds a 401 error`
  7. `hides empty state when an empty 200 refetch turns into 403`

### Sau khi sửa code sản xuất (focused Vitest: `src/features/tickets` + `src/app/pages/HomePage.test.tsx`)

- **Exit code:** `0`
- **Tổng hợp:** `29 passed (29)` test files · **`231 passed (231)`** tests · `Duration: 211.98s`
- **Các file trọng tâm:**
  - `src/features/tickets/pages/TicketListPage.test.tsx`: `7/7` passed
  - `src/features/tickets/components/queue/RequesterDashboard.test.tsx`: `11/11` passed
  - `src/app/pages/HomePage.test.tsx`: `4/4` passed
- **Bằng chứng:** [after-vitest.log](./after-vitest.log), [after-vitest.json](./after-vitest.json)

## 5. Kết quả kiểm tra tuần tự (Node `v22.24.0` portable)

| Bước | Lệnh | Exit code | Ghi chú / bằng chứng |
| --- | --- | ---: | --- |
| 1 | `npm run lint` (gồm `arch:check`) | `0` | `eslint . --max-warnings=0` + `Architecture boundaries and dependency graph: PASS` · [lint.log](./lint.log) |
| 2 | `npm run typecheck` | `0` | App/test/contracts đều pass · [typecheck.log](./typecheck.log) |
| 3 | `npm run contract:check` | `0` | `Backend contract OK: 105 schemas; base 28a4e4bc3335d94a15c7d62d0d7100f97654ffac` · [contract-check.log](./contract-check.log) |
| 4 | `npx vitest run src/features/tickets src/app/pages/HomePage.test.tsx` | `0` | `29 passed (29)`, `231 passed (231)` · [after-vitest.log](./after-vitest.log), [after-vitest.json](./after-vitest.json) |
| 5 | `npm run build` | `0` | `built in 9.98s`; có cảnh báo chunk > 500 kB tồn tại sẵn của Vite · [build.log](./build.log) |

Tổng hợp exit code: [exit-codes.txt](./exit-codes.txt).

## 6. Ghi chú / việc còn lại

- `AgentQueuePage.tsx` vẫn tự kiểm tra `errorStatus === 403 || errorStatus === 404` (chưa dùng `isAccessLostError` gồm `401`) và được giữ nguyên vì nằm ngoài phạm vi P6.5.
- `docs/design/SCREEN_INVENTORY.md` có thể được cập nhật mục #1 ở bước rà soát tài liệu/gate tiếp theo sau khi P6.5 được nghiệm thu.
- Chưa chạy E2E (ngoài phạm vi P6.5); không có thay đổi nào tới backend, `ai-assistance/`, `e2e/`, Auth/User/Contract.
