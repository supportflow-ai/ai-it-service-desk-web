# Báo cáo P8B · Vận hành & Cộng tác

- **Mốc Backend:** `ai-it-service-desk` @ `28a4e4b` (PR #141, OpenAPI `tests/contracts/backend-openapi.json`: 105 schemas)
- **Model/effort xác nhận:** `gemini-helium`, effort `high` (Gemini Helium (High))
- **Môi trường kiểm thử:** Node `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64`)
- **Commit/Push:** Không stage, không commit, không push; giữ nguyên P8A chưa commit.
- **Phạm vi loại trừ:** Không sửa `knowledge`, `tickets`, `auth`, `account`, `audit`, `routeConfig.ts`, `navigationConfig.ts`, `AppRouter.tsx` (P8A/P8C). Không sửa BE/live.

## Danh sách endpoint đã nối (đối chiếu OpenAPI `28a4e4b` & C# BE)

| Endpoint | Method | Trạng thái | Ghi chú |
| --- | --- | --- | --- |
| `/api/notifications` | `GET` | Đã nối | Hỗ trợ `unreadOnly`, `page`, `pageSize` (mặc định 20), chuẩn hóa `items: null -> []`, validate schema đầy đủ. |
| `/api/notifications/unread-count` | `GET` | Đã nối | Poll mỗi 30s khi authenticated và tab hiển thị (`refetchIntervalInBackground: false`). Hiển thị badge trên nút chuông ở `MainLayout.tsx`. |
| `/api/notifications/{id}/read` | `POST` | Đã nối | Đánh dấu đã đọc khi click item; sau đó điều hướng theo `entityType === 'Ticket'` tới `/agent-workspace/tickets/{id}` (staff) hoặc `/requester-dashboard/tickets/{id}` (requester). |
| `/api/notifications/read-all` | `POST` | Đã nối | Nút "Đánh dấu tất cả đã đọc", vô hiệu khi `unreadCount === 0`, làm mới badge và danh sách. |
| `/api/admin/users` | `GET` | Đã mở rộng | Bổ sung query param lọc `departmentId` trong `AdminUsersToolbar` (dropdown tìm kiếm phòng ban). |
| `/api/admin/users` | `POST` | Đã nối | Modal "Tạo người dùng mới": `email`, `fullName`, `phoneNumber`, `departmentId`, `roles`, chọn `sendInvite` hoặc `initialPassword`. Xử lý `400`, `403`, `409` (email trùng), `503` (dịch vụ email mời tạm ngưng). Hiển thị thông báo theo `inviteQueued`. |
| `/api/users/{id}/department` | `PUT` | Đã nối | Modal "Gán phòng ban" trên từng dòng user, hỗ trợ gán mới hoặc gỡ phòng ban (`departmentId: null`). |
| `/api/support-teams/routing-rules` | `GET` | Đã nối | Tab "Quy tắc định tuyến" trong `/support-teams`, ghép danh mục từ `/api/categories` với rule hiện có. |
| `/api/support-teams/routing-rules/{categoryId}` | `PUT` | Đã nối | Modal cấu hình/chỉnh sửa rule (`supportTeamId`, `isActive`). Chặn chỉnh sửa phía UI nếu không phải `Admin`. Xử lý `403`/`404`. |
| `/api/support-teams/routing-rules/{categoryId}` | `DELETE` | Đã nối | Popconfirm xác nhận xóa rule (`204 No Content`), đưa danh mục về hàng đợi phân loại mặc định. |
| `/api/categories` | `GET` | Đã nối | Lấy danh sách metadata danh mục sự cố để hiển thị đầy đủ các hàng trong bảng quy tắc định tuyến. |

**Endpoint P8B chưa nối:** Không có.

## Lưu ý tích hợp & file chung đã chạm

- `tools/architecture.mjs`: thêm 1 dòng `notifications: ['auth'],`.
- `src/app/styles.css`: thêm 1 dòng `@import '../features/notifications/styles.css';`.
- `src/app/layouts/MainLayout.tsx`: mở khóa nút chuông -> `<NotificationBell />`; giữ nguyên thanh tìm kiếm bị khóa (`disabled`) vì chưa có endpoint search.
- `e2e/fixtures.ts`: thêm 1 dòng mock `GET /api/notifications/unread-count` trả `{ count: 0 }` để ngăn các test E2E dùng `fixtures.ts` fail với `Unexpected API requests`. Coordinator cần lưu ý file này khi tích hợp với P8C.

## Tệp đã tạo mới / sửa đổi

### Tạo mới
- `src/features/notifications/model/notification.types.ts`
- `src/features/notifications/api/notificationContract.ts`
- `src/features/notifications/api/notificationApi.ts`
- `src/features/notifications/api/notificationQueries.ts`
- `src/features/notifications/hooks/useNotifications.ts`
- `src/features/notifications/lib/notificationLabels.ts`
- `src/features/notifications/components/NotificationBell.tsx`
- `src/features/notifications/styles.css`
- `src/features/notifications/index.ts`
- `src/features/notifications/api/notificationApi.test.ts`
- `src/features/notifications/components/NotificationBell.test.tsx`
- `src/features/users/components/CreateAdminUserModal.tsx`
- `src/features/support-teams/components/RoutingRuleModal.tsx`
- `src/features/support-teams/components/RoutingRulesCard.tsx`
- `src/features/support-teams/components/RoutingRulesCard.test.tsx`
- `e2e/operations-collab.spec.ts`
- `docs/design/p8/P8B/playwright.p8b.config.ts`
- `docs/design/p8/P8B/report.md`

### Sửa đổi
- `tools/architecture.mjs`
- `src/app/styles.css`
- `src/app/layouts/MainLayout.tsx`
- `src/app/layouts/MainLayout.test.tsx`
- `src/features/users/model/user.types.ts`
- `src/features/users/api/userApi.ts`
- `src/features/users/api/userApi.test.ts`
- `src/features/users/hooks/useUserDirectory.ts`
- `src/features/users/components/AdminUsersToolbar.tsx`
- `src/features/users/components/AdminUserModals.tsx`
- `src/features/users/pages/AdminUsersPage.tsx`
- `src/features/users/pages/AdminUsersPage.test.tsx`
- `src/features/users/styles.css`
- `src/features/support-teams/model/team.types.ts`
- `src/features/support-teams/api/supportTeamContract.ts`
- `src/features/support-teams/api/supportTeamQueries.ts`
- `src/features/support-teams/api/supportTeamApi.ts`
- `src/features/support-teams/api/supportTeamApi.test.ts`
- `src/features/support-teams/hooks/useSupportTeams.ts`
- `src/features/support-teams/hooks/useSupportTeamWrites.ts`
- `src/features/support-teams/pages/TeamManagementPage.tsx`
- `src/features/support-teams/styles.css`
- `e2e/fixtures.ts`

## Kết quả kiểm tra thật trên Node `v22.24.0`

| Lệnh | Exit code | Ghi chú |
| --- | --- | --- |
| `npm run lint` (`eslint . --max-warnings=0 && npm run arch:check`) | `0` | 0 lỗi, 0 cảnh báo sau khi tách `RoutingRuleModal.tsx`; `Architecture boundaries and dependency graph: PASS`. |
| `npm run contract:check` | `0` | `Backend contract OK: 105 schemas; base 28a4e4bc3335d94a15c7d62d0d7100f97654ffac`. |
| `npm run typecheck` (phạm vi P8B) | `0` lỗi P8B | Toàn repo exit `2` chỉ do 1 lỗi ở `e2e/p8c-knowledge-tickets.spec.ts(173,11)` (thuộc P8C đang chạy song song, không đụng). |
| Focused Vitest P8B (`notifications`, `users`, `support-teams`, `app/layouts`) | `0` (sau re-run 3 file) | Lần 1: 9/11 file pass (sửa import path ở `NotificationBell.test.tsx` và regex label ở `AdminUsersPage.test.tsx`). Re-run 3 file (`NotificationBell.test.tsx`, `AdminUsersPage.test.tsx`, `RoutingRulesCard.test.tsx`): **12/12 pass**. Tổng 11/11 file (55/55 test) PASS. |
| `npx vite build` | `0` | Build production hoàn tất (3664 modules, 8.51s). |
| Playwright E2E mock cổng `5191` (`docs/design/p8/P8B/playwright.p8b.config.ts`) | `0` | Output riêng `test-results-p8b` và `playwright-report-p8b`. **6/6 pass** (28.1s): `operations-collab.spec.ts` (3/3) + `support-teams.spec.ts` (3/3). |
| Re-run chụp ảnh settled Drawer (`-g "notification center"`) | `0` | **1/1 pass** (7.2s) sau khi thêm chờ animation Drawer 400ms. |
| `git diff --check` (phạm vi P8B) | `0` | Không có lỗi whitespace. |

## Ảnh chụp bằng chứng (không chứa bí mật/token)
- `docs/design/p8/P8B/screenshots/notifications-drawer-1366-light.png`
- `docs/design/p8/P8B/screenshots/notifications-drawer-1366-dark.png`
- `docs/design/p8/P8B/screenshots/notifications-drawer-390-light.png`
- `docs/design/p8/P8B/screenshots/notifications-drawer-390-dark.png`
- `docs/design/p8/P8B/screenshots/admin-users-1366-light.png`
- `docs/design/p8/P8B/screenshots/admin-users-390-dark.png`
- `docs/design/p8/P8B/screenshots/routing-rules-1366-light.png`
- `docs/design/p8/P8B/screenshots/routing-rules-1366-dark.png`
- `docs/design/p8/P8B/screenshots/routing-rules-390-light.png`

## Phần còn thiếu & Ghi chú cho tích hợp / Luna review
- Chưa chạy `npm run typecheck` sạch toàn repo vì P8C đang có lỗi TS tại `e2e/p8c-knowledge-tickets.spec.ts(173,11)`. Khi tích hợp sau khi P8C xong, cần chạy lại `npm run typecheck`, `npm run build` (`tsc -b && vite build`), và toàn bộ E2E suite (đã chuẩn bị mock `/api/notifications/unread-count` ở `e2e/fixtures.ts`).
- Ảnh `notifications-drawer-*.png` có hiển thị lỗi mock nền tại `/agent-workspace` ("Phản hồi danh sách ticket không hợp lệ.") do test 1 chỉ mock rút gọn response `/api/tickets` (không ảnh hưởng Drawer thông báo).
- Trên `NotificationBell`, khi người dùng ở trạng thái lỗi tải và bấm "Thử lại" thành công, nút "Thử lại" bị unmount làm focus rớt về `body`; cân nhắc đặt lại focus vào vùng Drawer nếu muốn phím `Escape` đóng ngay sau retry mà không cần click nút `Đóng`.
- Không stage, commit hay push theo yêu cầu task.

## Đợt sửa theo Independent Review (2026-12-24)

- **Model / effort xác nhận:** `gemini-helium`, effort `high`.
- **Tài liệu nguồn đã đọc:** `docs/design/p8/P8B/independent-review/review.md`, `docs/design/p8/P8C/independent-review/review.md`.

### Các sửa đổi P8B đã thực hiện
1. **P2 — Phục hồi focus về trigger sau `Escape` ở cả 3 luồng:**
   - `src/features/notifications/components/NotificationBell.tsx` + tách mới `src/features/notifications/components/NotificationDrawer.tsx`: giữ `bellButtonRef`, cờ `shouldRestoreFocusRef` (chỉ tắt khi điều hướng rời trang từ notification item), khôi phục focus về nút chuông qua cả `useEffect` (`setTimeout(..., 0)`) lẫn `afterOpenChange(false)`. Đồng thời **lazy-load `NotificationDrawer.tsx`** giúp main chunk `index` giảm từ `953.64 kB` xuống **`825.49 kB` (−128 kB)** và kéo toàn bộ 4/4 bài `e2e/route-budget.spec.ts` quay lại PASS.
   - `src/features/users/components/CreateAdminUserModal.tsx` + `src/features/users/pages/AdminUsersPage.tsx`: thêm prop `onAfterClose` gọi `createButtonRef.current?.focus()` qua `Modal` `afterClose`.
   - `src/features/support-teams/components/RoutingRuleModal.tsx` + `src/features/support-teams/components/RoutingRulesCard.tsx`: lưu `lastTriggerRef` (`HTMLElement | null`) khi mở modal từ nút từng dòng và gọi `lastTriggerRef.current?.focus()` qua `afterClose`.
   - `e2e/operations-collab.spec.ts`: tách 3 test `keyboard Escape` độc lập (chờ `/agent-workspace` ổn định, chờ dialog/drawer nhận focus, nhấn `Escape`, assert dialog ẩn và trigger `toBeFocused()`); bổ sung chờ `.ant-dropdown:not(.ant-dropdown-hidden)` đóng hết trong `setTheme` để ảnh `routing-rules-1366-light.png` sạch popover theme.
2. **P3 — Cập nhật assertion `e2e/flows.spec.ts`:**
   - Bổ sung `'GET /api/notifications/unread-count'` vào danh sách exact expected requests của test `Admin workspace preserves UI with commands and live timeline` (giữ nguyên assertion exact `.sort()`).

### Kết quả kiểm chứng sau sửa (Node `v22.24.0` portable)
| Lệnh | Kết quả | Ghi chú |
| --- | --- | --- |
| `npx eslint src e2e tools --max-warnings=0` | `exit 0` | 0 lỗi, 0 cảnh báo. (`eslint .` còn báo 3 lỗi `@typescript-eslint/no-explicit-any` trong file harness đọc-only của Luna `docs/design/p8/P8B/independent-review/keyboard-review.spec.ts`, không sửa.) |
| `npm run arch:check` | `exit 0` | `Architecture boundaries and dependency graph: PASS`. |
| `npm run contract:check` | `exit 0` | 105 schemas; base `28a4e4bc3335d94a15c7d62d0d7100f97654ffac`. |
| `npm run typecheck` | `exit 0` | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` đều PASS. |
| `npm run build` | `exit 0` | 3665 modules, main chunk `825.49 kB` (giảm từ `953.64 kB`). |
| Vitest tuần tự 7 file P8B (`--maxWorkers=1`) | **7/7 PASS (42/42)** | `notificationApi` 3, `NotificationBell` 3 (đã re-run PASS sau tách lazy `NotificationDrawer`), `userApi` 11, `AdminUsersPage` 6, `supportTeamApi` 4, `RoutingRulesCard` 3, `MainLayout` 12. |
| Full E2E mock 1 worker cổng `5194` (`docs/design/p8/P8B/playwright.p8-full.config.ts`) | **149/149 PASS (4.6m)** | Bao gồm `flows.spec.ts` (strict sort kèm `unread-count`), 3 test `keyboard Escape`, `route-budget.spec.ts` (4/4), `operations-collab.spec.ts` (6/6), `support-teams.spec.ts` (3/3), `p8c-knowledge-tickets.spec.ts` (3/3) và toàn bộ ca hồi quy. |

### Ghi chú cho Luna kiểm chứng độc lập
- Trong `docs/design/p8/P8B/independent-review/keyboard-review.spec.ts` (đọc-only), test notifications mở `page.goto('/')` cho tài khoản `Admin` — do `AppRouter` redirect `/` sang `/agent-workspace` (hai nhánh `<MainLayout>` khác nhau), nếu nhấn `Enter` trước khi `/agent-workspace` render ổn định thì `MainLayout` có thể remount giữa `focus()` và `Enter`. Đề xuất chờ heading `Hàng đợi xử lý` (hoặc mở thẳng `/agent-workspace`) khi chạy lại harness độc lập.
- Không stage, commit hay push; giữ nguyên P8A.
