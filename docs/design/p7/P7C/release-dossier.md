# Hồ sơ phát hành & hoàn tác P5–P7 (SupportFlow FE / BE)

- **Ngày lập:** `2026-12-24` (Asia/Bangkok)
- **Tác giả tổng hợp:** P7C (chỉ đọc mã nguồn/git/bằng chứng, chỉ ghi trong `docs/design/p7/P7C/`)
- **Cấu hình phiên:** `model=gemini-helium`, `effort=high` (Gemini Helium, High)
- **Trạng thái tổng thể trước khi đóng P7B & live:** **Chờ chốt P7B (`docs/design/p7/P7B/`) và xác minh live (`NOT_VERIFIED` — xem [report.md](report.md)).** Hồ sơ này **không** thực hiện phát hành, **không** ghi Git và **không** tự động rollback.

---

## 1. Revision & trạng thái working tree

| Kho | Nhánh | HEAD revision | Trạng thái working tree | Ghi chú |
| --- | --- | --- | --- | --- |
| BE `ai-it-service-desk` | `p0-dev-integration` | `28a4e4bc3335d94a15c7d62d0d7100f97654ffac` | **Clean** (`0` dòng) | Fast-forward từ `4cc3264c818ec82cd83995b442449c40c65a186f` (gồm PR #137, #139, #141). |
| FE `ai-it-service-desk-web` | `p0-dev-integration` | `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49` | **Dirty** (`151` dòng: `126` modified, `25` untracked) | Khớp manifest [P7A/git-status.txt](../P7A/git-status.txt). Chứa toàn bộ thay đổi S1–S6, P5–P7, P6.5 và `docs/design/`. |
| AI `ai-service` | `p0-dev-integration` | `753da137821db5c403901d4ea6bb17e3d9e5bb1d` | **Clean** (`0` dòng) | Tham chiếu liên kho; mặc định `embedding_provider = "noop"`. |
| Infra `supportflow-ai-infra` | `p0-dev-integration` | `a64bf9410fba028e261e024ffcfef12a028f8e8f` | `1` tệp untracked | `docs/infra/ec2-deployment-framework.svg` (ngoài phạm vi P5–P7). |

OpenAPI snapshot ghim trong FE (`tests/contracts/backend-source.json`):
- `baseCommit`: `28a4e4bc3335d94a15c7d62d0d7100f97654ffac` (`PR #141`)
- LF SHA-256: `73030aac2a2294ebc613f83e388fb099ca3b328b1c640b50e8ae305ae4523a69`
- Quy mô: **91 paths**, **101 operations**, **105 schemas** (so với `3527dc3`: `+24 paths`, `+28 operations`, `+28 schemas`, đổi `7 operations` và `9 schemas`, không xóa endpoint/schema nào).
- `synthetic.json` không đổi (`13c330ecc2cc0533a85d72b73808797a8ea2a6c915d21ae02417a6319ea89a20`).

---

## 2. Tổng hợp kết quả mọi cổng P5–P7

| Cổng / Gói | Node thực chạy | Kết quả kiểm thử / số đo chính | Verdict | Bằng chứng |
| --- | --- | --- | --- | --- |
| **P5A** (Sửa 12 test file Auth, Tickets/Users, Other) | `v22.24.0` portable | Targeted `70/70` (`maxWorkers=1` & `maxWorkers=2`); full Vitest **`93/93` files, `673/673` tests**, `0` fail, `0` skipped, `440.37s`, exit `0`. Không đổi mã sản phẩm, không tăng timeout toàn cục, không bỏ assertion. | **PASS** (Review độc lập Luna: **PASS có giới hạn**) | [s7-final-integration/run-final-20261223-2048/vitest-summary.md](../../s7-final-integration/run-final-20261223-2048/vitest-summary.md), [p5/independent-review/review.md](../../p5/independent-review/review.md) |
| **P5B** (Lazy routes tại `src/app/router/AppRouter.tsx`) | `v22.24.0` portable | Entry raw `783,376` → **`779,053 B`** (`-4,323 B` / `-0.55%`), gz `252,092` → `250,295 B`; `4/4` route budget pass (không đổi ngưỡng); `flows/session` `47/47`, `knowledge` `9/9`, `extra-route-checks` `8/8`, `RELEASE_ASSET_BASE=/supportflow/` build OK; `lint`/`typecheck`/`unit-route` (`3/3`)/`build` exit `0`. | **ĐẠT** (Review độc lập Luna: **PASS WITH CAVEATS** — lợi ích giảm tải nhỏ, tổng JS +4,498 B) | [p5/P5B/report.md](../../p5/P5B/report.md), [p5/P5B/independent-review/review.md](../../p5/P5B/independent-review/review.md) |
| **P5C** (Harness UI tái chạy + sửa cuộn phím `AgentQueueTable`) | `v22.24.0` portable | `run-final-20261223`: matrix `63/63 + 21/21` (`systemSwitchPass: true`), routes `34/34 + 10/10`, escape `8/8` sau focus (`4` pre-focus findings) + `6/6` modal, a11y pass, `sla-scroll` ban đầu `10/12` → sau khi sửa `AgentQueueTable` (thêm `tabindex`/region name), Luna chạy lại `run-luna-review-20261223`: **`12/12` pass**, `overallPass: true`, `dbWrites: 0`. | **PASS WITH CAVEATS** (Luna review độc lập `sla-scroll`) | [p5/P5C/preflight/README.md](../../p5/P5C/preflight/README.md), [p5/P5C/independent-review/agentqueue-keyboard-review.md](../../p5/P5C/independent-review/agentqueue-keyboard-review.md) |
| **BE-sync + OpenAPI + Auth/User compat** | `v26.13.0` *(caveat)* | BE ff `4cc3264` → `28a4e4b`; contract FE khớp 100% BE (`105` schemas); vá `403`/challenge `200` (`requiresEmailVerification`, `requiresMfa`) và trường tùy chọn `User`/`AdminUserRow`. Worker: `24/24` files / `234/234` tests; Luna review: **`27/27` files / `240/240` tests**, `contract/lint/typecheck` exit `0`. | **PASS WITH CAVEATS** (Node `v26.13.0` + dirty FE tree; đã được P7A kiểm lại trên `v22.24.0`) | [p6/BE-sync-auth-compat/report.md](../../p6/BE-sync-auth-compat/report.md), [p6/BE-sync-auth-compat/independent-review/review.md](../../p6/BE-sync-auth-compat/independent-review/review.md) |
| **P6A** (Hợp đồng & hook RAG `useTicketRagSuggestions`) | `v22.24.0` portable | Adapter `aiApi.getTicketRagSuggestions`, `readRagSuggestion`, query key cô lập phiên/ticket/revision/role, cancel/abort, retry hữu hạn. `7/7` files, **`93/93` tests**; `eslint`/`arch:check`/`typecheck`/`contract:check` (`77` schemas tại mốc `3527dc3`) exit `0`. | **PASS** (được gộp review chung P6) | [p6/P6A/contract-map.md](../../p6/P6A/contract-map.md), [p6/P6A/evidence/vitest-focused.stdout.log](../../p6/P6A/evidence/vitest-focused.stdout.log) |
| **P6B** (Panel gợi ý tri thức & `ragSafety.ts`) | `v26.13.0` *(caveat)* | Nối `WorkspaceRagPanel`, `RagEvidencePanel`, `RagCitationList`, `RagFallbackNotice`; chặn XSS/đường dẫn độc hại; giữ `enabled={false}` mặc định. **`17/17` files, `183/183` tests**; `lint`/`typecheck`/`contract:check` (`105` schemas)/`build` exit `0`. | **PASS** (được gộp review chung P6) | [p6/P6B/report.md](../../p6/P6B/report.md) |
| **P6 wiring + P6C** (`WorkspaceAiPanels.tsx` + E2E RAG) | `v26.13.0` *(caveat)* | Bật `WorkspaceRagPanel` cho `Agent`/`Admin` (`Requester` = **0 request RAG**); `e2e/rag-suggestions.spec.ts` **`17/17`** pass, `flows.spec.ts` **`39/39`**, `knowledge`/`reader`/`session` `17/17`, `responsive` ws `3/3`, `30` ảnh 360/390/1366px sáng/tối không tràn; focused Vitest **`17/17` files / `186/186` tests**. Luna review phát hiện `P6-IR-01` (thấp: `rag-suggestions.spec.ts` 593 dòng). | **PASS WITH CAVEATS** (Luna review độc lập P6) | [p6/P6C/report.md](../../p6/P6C/report.md), [p6/independent-review/review.md](../../p6/independent-review/review.md) |
| **P6.5** (Ẩn dữ liệu cũ sau `401/403/404` trên 2 màn phiếu cá nhân) | `v22.24.0` portable | Mở rộng `isAccessLostError` gồm `401/403/404`; cập nhật `TicketListPage.tsx` và `RequesterDashboard.tsx` (giữ `5xx` + retry). Trước fix: `7 failed / 11 passed (18)`; sau fix: **`29/29` files, `231/231` tests**; `lint`/`typecheck`/`contract`/`build` exit `0`. Luna review trong P7A: **PASS** (không có finding chặn). | **PASS** | [p6/P6.5/report.md](../../p6/P6.5/report.md), [p7/P7A/report.md](../P7A/report.md) |
| **P7A** (Kiểm chứng tích hợp toàn FE sau P5–P6.5) | `v22.24.0` portable | `lint`/`arch:check` exit `0` (`13.18s`), `typecheck` exit `0` (`23.51s`), `contract:check` exit `0` (`0.78s`, `105` schemas), full Vitest **`97/97` files / `779/779` passed** (`0` fail, `0` skip, `607.74s`, `+4 files / +106 tests` so với P5A), `build` exit `0` (`20.87s`, entry `index-ZC9SnPg5.js` = **`780,806 B` raw / `251.33 kB` gz**, `+1,753 B` / `+0.23%` so với P5B), `test:e2e` **`135/135` passed** (`123.15s`), **`4/4` route budget pass**. | **PASS WITH CAVEATS** (cảnh báo chunk > 500 kB, dirty tree, `diff --check` CRLF/whitespace) | [p7/P7A/report.md](../P7A/report.md), [p7/P7A/git-status.txt](../P7A/git-status.txt) |
| **P7B** (Thị giác, a11y & phân quyền `63+21+34+10`) | *(đang chạy)* | **Đang chạy song song tại `docs/design/p7/P7B/` — sẽ chốt sau khi P7B xong.** | **PENDING** | `docs/design/p7/P7B/` *(chưa chốt)* |
| **P7C** (Live services chỉ đọc + hồ sơ phát hành) | — *(không chạy Node build/test)* | `5173`/`5000`/`8000`/`5432`/`6379` đều `NOT_LISTENING` / `UNREACHABLE`; Docker daemon `Stopped`. Đã hoàn tất hồ sơ phát hành & hoàn tác P5–P7. | Live: **`NOT_VERIFIED`** | [report.md](report.md), [release-dossier.md](release-dossier.md) |

### Tóm tắt số đo Route Budget mới nhất (P7A, cold production preview)

| Tuyến | JS giải mã | Ngưỡng | JS requests | Ngưỡng | Kết quả |
| --- | ---: | ---: | ---: | ---: | --- |
| `/` | `1,049,623 B` | `1,100,000 B` | `7` | `8` | PASS |
| `/login` | `1,021,663 B` | `1,100,000 B` | `6` | `6` | PASS |
| `/requester-dashboard/tickets` | `1,289,246 B` | `1,350,000 B` | `8` | `11` | PASS |
| `/requester-dashboard/tickets/:id` | `1,174,696 B` | `1,250,000 B` | `15` | `18` | PASS |

---

## 3. Giới hạn đã biết & rủi ro còn lại

| ID | Nhóm | Mô tả & bằng chứng | Mức độ | Hướng xử lý đề xuất |
| --- | --- | --- | --- | --- |
| **K1** | Bundle | Entry `dist/assets/index-ZC9SnPg5.js` = **`780,806 B` raw / `251.33 kB` gz** (`+1,753 B` so với P5B `779,053 B`); Vite cảnh báo chunk > `500 kB`. CSS toàn cục `index-BSipDRfT.css` = `156.07 kB` raw / `21.56 kB` gz chưa có budget riêng. | Thấp | Theo dõi; chỉ tách thêm (`ChangePasswordModal` lazy hoặc tách entry `@/features/tickets`) nếu đo được lợi ích mà không vượt trần JS request. |
| **K2** | Chất lượng mã test | `e2e/rag-suggestions.spec.ts` dài **`593` dòng** (finding `P6-IR-01`), vượt ngưỡng `300` dòng hướng dẫn. | Thấp | Tách nhóm kịch bản/screenshot sang module/spec riêng khi sửa E2E đợt tiếp theo. |
| **K3** | Git / Vệ sinh working tree | FE working tree **dirty** (`126` modified + `25` untracked = `151` dòng) gồm cả S1–S6, P5–P7, P6.5 và `komorebi-atelier-style-theme-pack*`. `git diff --check` in cảnh báo LF→CRLF trên `11` tệp và dòng trống cuối `src/app/styles/layout.css:1157`. | Trung bình | Rà soát, tách commit theo từng gói hợp lý và chuẩn hóa line ending trước khi phát hành thật (không làm trong P7C). |
| **K4** | Tài liệu kiểm kê | [SCREEN_INVENTORY.md](../../SCREEN_INVENTORY.md) chưa cập nhật cho: (a) P6.5 đã khắc phục rủi ro stale cache trên `TicketListPage` & `RequesterDashboard`, (b) P6 đã nối RAG thật thay cho `result={null}`, (c) `28` operation mới từ BE `28a4e4b`. | Thấp | Cập nhật tài liệu ở lượt dọn hồ sơ sau khi P7B chốt. |
| **K5** | Phạm vi hoãn sang **P8 Item 42** | Các luồng mới của BE `28a4e4b` mới chỉ vá tương thích tối thiểu: MFA UI (`login/mfa`, `setup/enable/disable/recovery-codes`), xác minh email (`verify-email`, `resend-verification`), redirect cưỡng bức `mustChangePassword`, hồ sơ/avatar, quản lý phiên (`sessions/*`), nhật ký bảo mật cá nhân/admin, Notifications (`4` ops), Category routing rules (`3` ops), Admin tạo user/gán & lọc phòng ban, Knowledge `visibility`/`DELETE`/`unarchive`/`vote`, bộ lọc mới của `/tickets/me` và `/tickets/queue`. | Trung bình | Tách riêng và lập kế hoạch triển khai ở **P8 Item 42**. |
| **K6** | Dịch vụ live & tích hợp thật | Toàn bộ stack loopback (`5173`, `5000`, `8000`, `5432`, `6379`) đang tắt và Docker daemon `Stopped` → **`NOT_VERIFIED`**. Chưa kiểm chứng runtime thật cho: `pgvector RAG` (`embedding_provider` mặc định `"noop"`), `SMTP`/email verification, `MFA`, `AccessToken` revocation, R2 storage, AI S2S auth. | Cao *(chặn phát hành prod)* | Bật stack trên môi trường staging/local được phép, chạy smoke chỉ đọc rồi nghiệm thu live có xác thực trước khi release production. |
| **K7** | Khả năng truy cập & phòng vệ phụ | (a) P5C ghi nhận `4` finding `Escape` trong pha animation mở `~220ms` của `rc-dialog` tại `/support-teams` (`ActionModal.tsx`); sau khi nhận focus thật đều đóng và trả focus đúng (`8/8`). (b) `AgentQueuePage.tsx` vẫn kiểm `errorStatus === 403 \|\| errorStatus === 404` thay vì dùng `isAccessLostError` (gồm `401`). (c) Chưa có env flag `VITE_ENABLE_RAG_*` để tắt riêng panel RAG ở FE. (d) Cảnh báo MSW stderr cho `GET /api/auth/me` trong ca expiry notice của `LoginPage.test.tsx`. | Thấp | Xử lý tùy chọn theo ưu tiên sau P7B; không phải blocker P5–P7. |
| **K8** | Phiên bản Node ở các lượt trước | Các lượt BE-sync, P6B, P6C và Luna review P6 chạy trên Node `v26.13.0` do máy thiếu `v22.24.0` trên PATH. **Đã giảm thiểu:** P7A chạy lại toàn bộ cổng tích hợp trên Node `v22.24.0` portable và đạt exit `0`. | Thấp (đã giảm thiểu) | Cấu hình CI ghim đúng Node `22.24.0` theo `.nvmrc`. |
| **K9** | P7B chưa hoàn tất | P7B (`63+21+34+10` visual/a11y/RBAC) đang chạy song song tại `docs/design/p7/P7B/`. | Trung bình *(chờ chốt)* | Không phát hành cho tới khi P7B xong và mọi finding nghiêm trọng (nếu có) được xử lý. |

---

## 4. Phương án hoàn tác theo từng gói (tài liệu hướng dẫn — KHÔNG tự động thực hiện)

> [!WARNING]
> Working tree FE hiện đang **dirty** (`126` tệp modified + `25` untracked chưa commit). **Tuyệt đối không** dùng `git reset --hard`, `git checkout .` hay `git clean -fd` trên toàn kho vì sẽ làm mất thay đổi S1–S6 và gói khác. Chỉ hoàn tác đúng danh sách tệp của gói lỗi sau khi đối chiếu diff với bản gốc và lưu backup patch.

| Gói | Phạm vi tệp / revision | Cách hoàn tác an toàn (manual) | Lưu ý phụ thuộc & kiểm tra lại sau hoàn tác |
| --- | --- | --- | --- |
| **BE fast-forward (`28a4e4b` → `4cc3264`)** | Repo `ai-it-service-desk`, nhánh `p0-dev-integration` | Chỉ thực hiện khi được chủ dự án duyệt: tạo nhánh backup tại `28a4e4b`, rồi đưa nhánh về `4cc3264c818ec82cd83995b442449c40c65a186f` (hoặc deploy lại artifact/image tương ứng `4cc3264`). Kiểm tra migration DB nếu đã áp dụng schema PR #139/#141. | Phải đồng bộ lại OpenAPI FE (`tests/contracts/*`) về đúng snapshot tương ứng BE sau rollback. |
| **OpenAPI / Auth & User compat** | `tests/contracts/{backend-openapi.json,backend-source.json,backend.generated.ts}`, `docs/architecture/api-baseline.md`, `src/features/auth/{model/auth.types.ts,lib/loginErrorMessage.ts,api/authApi.ts,api/authApi.compat.test.ts}`, `src/features/auth/hooks/AuthProvider.test.tsx`, `src/features/auth/pages/LoginPage.test.tsx`, `src/features/users/{model/user.types.ts,api/userApi.ts,api/userApi.test.ts}` | Phục hồi đúng nhóm tệp contract/auth/users về bản trước BE-sync (giữ nguyên phần S4–S6 trong `LoginPage`/`AuthProvider` nếu có — kiểm từng hunk bằng `git diff -p` hoặc bản sao lưu trước đợt). Xóa file mới `authApi.compat.test.ts`. | **Chỉ hoàn tác nếu BE cũng rollback**; nếu BE vẫn ở `28a4e4b`, rollback lớp compat sẽ làm FE ném `invalid-response` khi nhận `403`/challenge `200`. Chạy lại `contract:check`, `typecheck`, `lint`, Vitest `auth`/`users`. |
| **P6A (RAG contract & hook)** | `src/features/ai-assistance/api/{aiApi.ts,aiContract.ts,aiQueries.ts,ragApi.test.ts}`, `src/features/ai-assistance/hooks/{useTicketRagSuggestions.ts,useTicketRagSuggestions.test.tsx}`, `src/features/ai-assistance/model/rag.types.ts` | Phải hoàn tác **sau** P6C/wiring và P6B (vì P6B phụ thuộc hook này). Gỡ bỏ các tệp mới và phần hunk thêm `getTicketRagSuggestions`/`readRagSuggestion`/`ticketRagSuggestions`. | Chạy `lint`/`arch:check`, `typecheck`, Vitest `src/features/ai-assistance`. |
| **P6B (RAG UI & safety)** | `src/features/ai-assistance/components/rag/{ragSafety.ts,RagCitationList.tsx,RagFallbackNotice.tsx,RagEvidencePanel.tsx,WorkspaceRagPanel.tsx,RagEvidencePanel.test.tsx,WorkspaceRagPanel.test.tsx}`, `src/features/ai-assistance/index.ts` | Hoàn tác hunk P6B để trả `WorkspaceRagPanel.tsx` về truyền `result={null}` (không gọi API), xóa `ragSafety.ts` và gỡ re-export type mới trong `index.ts`. | **Phải hoàn tác P6 wiring/P6C trước** để tránh lỗi thiếu prop ở `WorkspaceAiPanels.tsx`. Chạy `typecheck`, `build`, Vitest `ai-assistance`. |
| **P6 wiring + P6C (E2E RAG)** | `src/app/compositions/{WorkspaceAiPanels.tsx,WorkspaceAiPanels.test.tsx}`, `e2e/rag-suggestions.spec.ts`, `e2e/fixtures/rag.ts`, hunk handler RAG trong `e2e/fixtures.ts`, 1 dòng kỳ vọng trong `e2e/flows.spec.ts` | Trả `WorkspaceAiPanels.tsx` về không truyền `enabled`/session props sang `WorkspaceRagPanel` (hoặc truyền `enabled={false}` để ngắt nhanh mà giữ UI an toàn); gỡ 1 dòng `/rag-suggestions` ở `e2e/flows.spec.ts`, handler mặc định ở `e2e/fixtures.ts`, và 2 tệp E2E mới. | Cách ly nhanh nhất mà không mất mã: đặt `enabled={false}` tại `WorkspaceAiPanels.tsx` (1 dòng). Sau rollback chạy `flows.spec.ts`, `WorkspaceAiPanels.test.tsx`, `build`. |
| **P6.5 (Stale cache `401/403/404`)** | `src/features/tickets/lib/ticketErrorMessage.ts`, `src/features/tickets/pages/{TicketListPage.tsx,TicketListPage.test.tsx}`, `src/features/tickets/components/queue/{RequesterDashboard.tsx,RequesterDashboard.test.tsx}` | Chỉ hoàn tác khi gây lỗi hồi quy rõ ràng: khôi phục riêng 5 tệp trên (xóa `TicketListPage.test.tsx` mới). | **Rủi ro:** hoàn tác sẽ tái hiện lỗi lộ dữ liệu phiếu cũ sau khi mất quyền `401/403/404`. Nếu hoàn tác, chạy lại Vitest `src/features/tickets` và `HomePage.test.tsx`. |
| **P5B (Lazy routes)** | `src/app/router/AppRouter.tsx` | Đổi `HomePage`, `WorkspaceAiPanels`, `CreateTicketAiPanel` và 6 trang `@/features/knowledge` về import đồng bộ ban đầu (giữ nguyên guard `ProtectedRoute` và `routes`). | Không ảnh hưởng API/DB/auth. Chạy lại `typecheck`, `build`, `e2e/route-budget.spec.ts`, `flows.spec.ts`, `session.spec.ts`. |
| **P5A / P5C (Test & cuộn phím bảng)** | 12 tệp test P5A (chỉ test) + `src/features/tickets/components/queue/AgentQueueTable.tsx` & `AgentQueuePage.test.tsx` | Hoàn tác `AgentQueueTable.tsx` chỉ cần gỡ `tabIndex`/region name nếu gây xung đột focus. 12 tệp test P5A chỉ tác động kiểm thử. | Hoàn tác P5A có thể làm tái hiện timeout Vitest ở `maxWorkers=2`. |

---

## 5. Checklist trước khi phát hành chính thức

- [x] P5A, P5B, P5C hoàn tất và đã qua review độc lập.
- [x] BE-sync `28a4e4b`, OpenAPI `105` schemas, Auth/User compat hoàn tất và đã qua review độc lập.
- [x] P6A, P6B, wiring, P6C hoàn tất và đã qua review độc lập.
- [x] P6.5 hoàn tất và đã được P7A review `PASS`.
- [x] P7A toàn bộ cổng FE tích hợp trên Node `v22.24.0` portable (`97/97` Vitest `779/779`, `build` exit `0`, `135/135` E2E, `4/4` route budget).
- [ ] **P7B** (`docs/design/p7/P7B/`) hoàn tất và chốt kết luận visual/a11y/RBAC.
- [ ] **P7C live** (`report.md`) xác minh khi stack `5173`/`5000`/`8000`/`5432` được bật lại trên môi trường được phép.
- [ ] Xử lý/xác nhận **dirty FE working tree**, `git diff --check` CRLF/whitespace, và tách commit theo gói (ngoài phạm vi P7C).
- [ ] Cập nhật `SCREEN_INVENTORY.md` (P6.5, RAG wiring, `28` ops mới của BE `28a4e4b`).
- [ ] Lập kế hoạch **P8 Item 42** cho các luồng mới của BE `28a4e4b`.
- [ ] Quyết định phát hành và nghiệm thu live có xác thực (`pgvector RAG`, `SMTP`, `MFA`, `AccessToken` revocation, R2) từ chủ dự án.
