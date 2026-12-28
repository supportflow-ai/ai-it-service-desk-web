# Báo cáo bổ sung TEST-01 (S0)

## Baseline

- Repo: `ai-it-service-desk-web`
- Nhánh: `p0-dev-integration`
- `HEAD`: `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- Node kiểm chứng: `v22.24.0` (đường dẫn `C:\Users\ducan\.grok\runtime\a559578bd459b3b9c26e9126eeabe055512abef32f1bb035c0284c4dfa1b5401\node\bin\node.exe`; `node` mặc định trên PATH máy là `v26.13.0`).
- Diff ban đầu đã lưu tại [baseline-git.txt](./baseline-git.txt), [baseline-TeamManagementPage.test.diff](./baseline-TeamManagementPage.test.diff) và [baseline-TicketWorkspacePage.test.diff](./baseline-TicketWorkspacePage.test.diff) (rỗng — chưa có diff trước vòng này).

## Ba ca xác định từ `review-report.md` và `vitest-full.log`

1. `src/features/support-teams/pages/TeamManagementPage.test.tsx:94` — `deactivates a team from the edit dialog, but not the triage queue` (`TEST-01`, full run timeout `31005ms`).
2. `src/features/tickets/pages/TicketWorkspacePage.test.tsx:108` — `runs the whole agent flow on one screen: self-assign, claim, comment, resolve` (ca nền #1, full run timeout `30885ms`).
3. `src/features/tickets/pages/TicketWorkspacePage.test.tsx:149` — `shows a not-found page with a way back when the ticket does not exist` (ca nền #2, full run fail `1308ms` khi DOM vẫn ở `<PageLoader />` `"Đang tải"`).

## Nguyên nhân đo được trên Node `v22.24.0`

- **Ant Design v5 + jsdom `getComputedStyle`** ([style-growth.log](./style-growth.log)):
  - Trước render: `0` thẻ `<style>`, `0 B`, `10x getComputedStyle = 44.0ms`.
  - Sau `TeamManagementPage`: `36` thẻ `<style>`, `277915 B`, `10x getComputedStyle = 255.7ms`.
  - Sau mở `SupportTeamFormDialog`: `44` thẻ `<style>`, `447027 B`, `10x getComputedStyle = 285.1ms`.
- **Chi phí từng bước ([profile-breakdown.log](./profile-breakdown.log))**:
  - `TeamManagementPage` (`deactivates...`, `11322ms` chạy riêng): `findByRole('button', { name: 'Sửa đội Đội Mạng' })` `3292.6ms` (`getComputedStyle=53`), `getByRole('button', { name: 'Sửa đội Phân loại thủ công' })` `2286.6ms` (`getComputedStyle=35`), `within(dialog).getByRole('switch')` `654.2ms` + `580.5ms`, `actor.click(switch)` `1403.7ms`.
  - `TicketWorkspacePage` (`runs the whole agent flow...`, `20444ms` chạy riêng): 5 lệnh `screen.getByRole/findByRole('button', ...)` cộng lại `17422.2ms` (`85.2%` tổng thời gian), mỗi lệnh gọi `getComputedStyle` `59–61` lần trên toàn workspace (`Xác nhận giải quyết`: `4389.6ms`).
  - `TicketWorkspacePage` (`shows a not-found page...`, `507ms` chạy riêng): `render -> GET /api/auth/me` (`25.4ms`) nối tiếp `GET /api/tickets/:id` (`43.6ms`, 404) -> `findByText('Không tìm thấy ticket')` (`48.9ms`). Hai request nối tiếp dễ chạm ngưỡng chờ mặc định `1000ms` của `@testing-library/dom` `findByText` khi event loop/CPU bão hòa (nhất là ngay sau ca liền trước bị `TestTimeoutError` 30s).

## Thay đổi tối thiểu (chỉ 2 tệp test)

Diff cuối lưu tại [after-two-tests.diff](./after-two-tests.diff). Không sửa mã ứng dụng, config, dịch vụ, SVG, evidence cũ hay Git history. Không dùng `skip`, `retry`, `fireEvent` thay `userEvent`, `pointerEventsCheck: Never`, hay `{ hidden: true }`.

- `src/features/support-teams/pages/TeamManagementPage.test.tsx` (ca `deactivates a team...`):
  - Chờ `await screen.findByText('Đội Mạng', undefined, { timeout: 5000 })` (giữ nguyên timeout 5000 vốn có của ca).
  - Thu hẹp truy vấn nút `Sửa đội ...` vào `within(cardHead(teamName)).getByRole('button', { name: ... })` (chỉ quét `.ant-card-head`, tránh quét `Table`/`Select`/`AddMemberRow`).
  - Giữ nguyên toàn bộ `actor.click`, kiểm tra cảnh báo, payload PUT, đóng dialog, switch disabled và timeout mặc định.
- `src/features/tickets/pages/TicketWorkspacePage.test.tsx` (ca `runs the whole agent flow...`):
  - Dùng chung `const actor = userEvent.setup();`, chờ `await screen.findByText('Thông tin ticket')`.
  - Thu hẹp query các nút vào `within(cardByTitle('Phân công'))`, `within(cardByTitle('Thao tác xử lý'))`, `within(cardByTitle('Soạn phản hồi'))` và `within(resolveDialog)`.
  - Giữ nguyên mọi thao tác người dùng, assertion và timeout `30_000`.
- `src/features/tickets/pages/TicketWorkspacePage.test.tsx` (ca `shows a not-found page...`):
  - Giữ nguyên mã test và timeout mặc định `1000ms` của `findByText` để tuân thủ nghiêm ngặt ràng buộc không nới timeout.

## Số liệu trước / sau trên Node `v22.24.0`

| Ca / chỉ số | Full Vitest cũ | Trước (`w1`) | Trước (`w2`) | Sau (`w1`) | Sau (`w2`) | Giảm (`w1` / `w2`) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `TeamManagementPage` — `deactivates...` | FAIL `31005ms` | `18189ms` | `15806ms` | `10281ms` | `10659ms` | `-43.5%` / `-32.6%` |
| `TicketWorkspacePage` — `runs the whole agent flow...` | FAIL `30885ms` | `19572ms` | `15291ms` | `9977ms` | `10193ms` | `-49.0%` / `-33.3%` |
| `TicketWorkspacePage` — `shows a not-found page...` | FAIL `1308ms` | `406ms` | `342ms` | `435ms` | `508ms` | giữ nguyên |
| Tổng 2 tệp (22 test) | — | `133.37s` | `67.31s` | `100.19s` | `69.54s` | `-24.9%` / `+3.3%` |

Lệnh kiểm chứng:
- Trước: `before-w1.log` (22/22 pass, `EXIT=0`, `133.37s`), `before-w2.log` (22/22 pass, `EXIT=0`, `67.31s`).
- Sau: `after-w1.log` (22/22 pass, `EXIT=0`, `100.19s`), `after-w2.log` (22/22 pass, `EXIT=0`, `69.54s`).
- ESLint (`eslint --max-warnings=0` trên 2 tệp sửa): `eslint.log` (`EXIT=0`).
- `git diff --check` trên 2 tệp sửa: `diff-check.log` (`EXIT=0`).

## Hạn chế và khuyến nghị ngoài phạm vi

- Không chạy full Vitest 93 tệp trong vòng này (chờ ThapCam_Bot tích hợp và giao Luna High nghiệm thu full).
- Hai ca dài khác trong `TeamManagementPage.test.tsx` (`adds a member...` ~12.0–12.8s, `removes a member...` ~12.8–13.8s) nằm ngoài 3 ca được phép sửa nên chưa chạm.
- Ở tầng hạ tầng dùng chung (`tests/setup.ts` / `tests/render.tsx` — ngoài phạm vi), `cssinjs` của Ant Design v5 tích lũy tới ~447 KB `<style>` trong jsdom khiến mọi `getComputedStyle` trên toàn bộ 93 tệp test đều chậm; xử lý tập trung (ví dụ style caching/mocking cssinjs an toàn cho test hoặc tách worker) sẽ giảm rủi ro timeout toàn suite.
- Ca `shows a not-found page...` vẫn phụ thuộc hai request nối tiếp (`auth/me` rồi `tickets/:id` 404) với timeout `findByText` mặc định `1000ms`. Khi full suite bận CPU, nếu vẫn flaky dù ca liền trước không còn timeout, cân nhắc cho phép truyền `{ timeout: 5000 }` riêng cho `findByText` (theo quy ước đã có ở `TeamManagementPage.test.tsx:55,137`).
- Đã kiểm tra nhưng không còn tệp tạm `__tmp_*` nào trong repo.
