# P6C · Báo cáo tích hợp `WorkspaceAiPanels` và kiểm thử E2E gợi ý tri thức RAG xuyên tuyến & quyền

- Ngày thực hiện: `2026-12-24`
- Repo frontend: `ai-it-service-desk-web`
- Model / effort được cấu hình trong phiên: `model=gemini-helium`, `effort=high`
- Phiên bản Node thực chạy: `v26.13.0` (`C:\Program Files\nodejs\node.exe` — không tìm thấy `v22.24.0` trên máy)
- Không sửa backend, không sửa `Auth`/`User`/`Contract`, không sửa `src/features/ai-assistance/components/rag/`, không chạy `git stage`/`commit`/`push`/`PR`/`reset`/`stash`.

## 1. Tóm tắt thay đổi

### Bước 1 — Tích hợp `src/app/compositions/WorkspaceAiPanels.tsx`
- Đã nối đầy đủ prop thực xuống `<WorkspaceRagPanel>`:
  - `ticketId`, `ticketRevision` (sẵn có từ `AppRouter.tsx` → `ticket.revision`, không phải sửa caller `AppRouter.tsx` hay `TicketWorkspacePage.tsx`).
  - `sessionVersion` và `isCurrentSession={() => sessionStore.getSnapshot().version === sessionVersion}` (lấy từ `useAuth()` và `sessionStore` theo đúng quy ước hiện hữu của `WorkspaceTriagePanel`).
  - `roles={userRoles}` với `userRoles = status === 'authenticated' ? user?.roles ?? null : null` để tránh gọi API khi phiên chưa xác thực hoặc đang restoring.
  - `knowledgeSearchPath` chỉ truyền `routes.knowledge.path` (`/knowledge`) khi người dùng có quyền truy cập `routes.knowledge.roles`.
  - `sources={ragSources}` giữ nguyên adapter hiện hữu nối sang `publishedSectionLink` và `articleExcerpt`.
  - `enabled={showEvidence}` (không có env flag riêng cho RAG trong repo; chỉ có `VITE_ENABLE_AGENT_AI_PANEL` cho triage và `VITE_API_BASE_URL`), bật cho `Agent`/`Admin` khớp backend `origin/dev` `28a4e4b` nơi `GET /api/tickets/{id}/rag-suggestions` trả `NoEvidence` an toàn khi tắt `pgvector RAG`.
- Đã mở rộng `src/app/compositions/WorkspaceAiPanels.test.tsx` từ `4` lên `7` ca kiểm thử: `Agent`/`Admin` được bật và gọi API đúng `ticketId`, `Requester` và chưa xác thực nhận `0` request RAG và không render panel, đổi `ticketId` gọi lại đúng phiếu và `sessionStore.clear()` xóa sạch nội dung ngay lập tức, hiển thị plain text chống XSS và liên kết `/knowledge/{articleId}` an toàn.

### Bước 2 — P6C E2E xuyên tuyến & quyền
- Tạo `e2e/fixtures/rag.ts`: fixture loopback cho payload `NoEvidence`, `Answered` giả lập, XSS payloads, bộ ghi log mạng đã lược nhạy cảm (`network-log.jsonl`, dùng `appendFileSync`, không lưu token/cookie), giám sát lỗi console/pageerror (tách lỗi HTTP cố ý `401/403/404/503/504` khỏi lỗi thật), và helper kiểm tra tràn ngang (`scrollWidth <= clientWidth`) + chụp ảnh gắn nhãn `[DỮ LIỆU GIẢ LẬP (MOCK)]` chỉ trong DOM lúc chụp.
- Tạo `e2e/rag-suggestions.spec.ts`: **17 kịch bản** bao phủ đủ 6 nhóm theo `P5-P7-PLAN.md` và bộ ảnh chụp `360x800`, `390x844`, `1366x768` ở cả theme sáng/tối.
- Cập nhật tối thiểu `e2e/fixtures.ts`: thêm default handler cho `GET /api/tickets/{id}/rag-suggestions` (kiểm tra role `Agent`/`Admin` trả `403` nếu không đủ quyền, ngược lại trả `NoEvidence` khớp backend `origin/dev` `28a4e4b`), vì fixture chung từ chối mọi request `/api/**` chưa khai báo.
- Cập nhật 1 dòng kỳ vọng trong `e2e/flows.spec.ts` (dòng 164): bổ sung ``GET /api/tickets/${ticketA.id}/rag-suggestions`` vào danh sách request kỳ vọng của ca `Admin workspace preserves UI with commands and live timeline` (giống `/triage` đã được thêm trước đó khi bật triage panel).

## 2. Danh sách tệp sửa/tạo

| Tệp | Hành động | Số dòng | SHA-256 |
| --- | --- | ---: | --- |
| `src/app/compositions/WorkspaceAiPanels.tsx` | Cập nhật | 66 | `75e9011a661416e2f3404a8cef94b7c0d60197a9845b29d7ad2642f7694d75aa` |
| `src/app/compositions/WorkspaceAiPanels.test.tsx` | Cập nhật | 201 | `6c7949f300605965b8fc00896fc826252af9189876eef2f5e45969a7fd536d9f` |
| `e2e/fixtures.ts` | Cập nhật (tối thiểu) | 288 | `5d9a3ea2ec0409ce6ee08ffbdffae65ea81c3b70a2b9d991ad5533468a3b2ebf` |
| `e2e/fixtures/rag.ts` | Thêm mới | 192 | `596160c700ddc5d3636e90a8e97ab856a3886d5e4607514744f63075cca0749d` |
| `e2e/rag-suggestions.spec.ts` | Thêm mới | 593 | `ca51367de7655489560cb2552560ce13f985cbf800d3df3f82b0f8faca1bad05` |
| `e2e/flows.spec.ts` | Cập nhật (1 dòng kỳ vọng) | 341 | `11abf1fe6d5b7f1c655664ee698d3e88c4f71b803fd2ea4d918697bf03caa156` |

## 3. Bảng kịch bản E2E `e2e/rag-suggestions.spec.ts` (17/17 PASS)

| Nhóm / Kịch bản | Kết quả | Xác minh chính |
| --- | --- | --- |
| `1. Valid ticket with NoEvidence abstains safely and links to knowledge search` | PASS | Không bịa câu trả lời, không render vùng nguồn, nhấn `Tìm trong Kho tri thức` đi tới `/knowledge`, 1 request RAG. |
| `2. Simulated Answered renders plain text against XSS, shows raw score, navigates to source, and never auto-writes` | PASS | Payload `<img onerror=...>` / `<script>` không thực thi (`window.__ragXss === null`, 0 thẻ `img[src="x"]`/`script`), hiển thị `Điểm mô hình: 0.87` (không `%`), đi đúng `/knowledge/{id}`, 0 request tự ghi `comments`/`internal-notes`/`triage/decision`. |
| `3a. Answered with empty citations abstains instead of displaying uncited text` | PASS | Ẩn câu trả lời thiếu nguồn, hiện thông báo từ chối an toàn và link Kho tri thức. |
| `3b. Malformed or dangerous citation IDs are rejected with no unsafe links and preserve back navigation` | PASS | Payload `javascript:alert(1)` bị từ chối hợp đồng, 0 thẻ `<a>` nguy hiểm (`javascript:`, `//`, `data:`), giữ đường `Quay lại hàng đợi`. |
| `3c. Revoked source article returns 404 safely without leaking stale content` | PASS | Nhấn nguồn bài đã thu hồi (`404`) hiển thị `Không tìm thấy bài viết` an toàn. |
| `4a. Requester is blocked by route guard and sends ZERO rag-suggestions requests` | PASS | Chuyển `/403`, **0 request** `rag-suggestions` cả trong `recorder` lẫn `api.requests`. |
| `4b. Expired session (401 on rag-suggestions) clears prior answer and redirects to login` | PASS | Đang xem câu trả lời A → chuyển B trả `401` → xóa sạch `sd.session`, chuyển `/login`, không còn text A. |
| `5a. Switching A → B (403/404) never shows answer from A on B, and logout wipes content` | PASS | A → B (`403` / `404`) ẩn sạch dữ liệu A và không lộ `SECRET_PROVIDER_REASON`; `Đăng xuất` xóa sạch câu trả lời và về `/login`. |
| `5b. Out-of-order response (slow A arrives after B) never overwrites B` | PASS | Response chậm từ A được release sau khi B đã hiển thị; B vẫn giữ nguyên, 0 text muộn từ A. |
| `6a. 503 hides raw provider error, retries via keyboard keeping focus, and keeps ticket actions usable` | PASS | Không lộ `RAW_PROVIDER_STACK_TRACE_503`, ô `Nội dung bình luận` vẫn nhập/enable nút `Gửi bình luận`, bấm `Enter` trên `Thử lại` khôi phục dữ liệu (tổng 3 call: 1 + 1 auto-retry + 1 manual retry). |
| `6b. 504 timeout and empty response fail safely with manual retry keeping focus on failure` | PASS | Không lộ `UPSTREAM_TIMEOUT_RAW`, Enter `Thử lại` khi lỗi tiếp vẫn giữ focus trên `Thử lại`; response `{}` báo lỗi định dạng an toàn, nút `Nhận xử lý` vẫn dùng được. |
| `screenshots 360x800 light/dark` (2 test × 7 trạng thái) | PASS | 14 ảnh, 0 tràn ngang, 0 lỗi console ngoài dự kiến. |
| `screenshots 390x844 light/dark` (2 test × 7 trạng thái) | PASS | 14 ảnh, 0 tràn ngang, 0 lỗi console ngoài dự kiến. |
| `desktop 1366x768 light/dark answered screenshot` (2 test) | PASS | 2 ảnh, 0 tràn ngang, 0 lỗi console ngoài dự kiến. |

## 4. Nhật ký mạng đã lược nhạy cảm (`evidence/network-log.jsonl`)

Tổng số request được ghi lại (RAG + bài đã thu hồi): **21** (chỉ ghi `test`, `method`, `path`, `status`, `hadAuthorization`, `note` — **không có token, cookie, header bí mật hay PII**).

| Kịch bản | Số request | Ghi chú |
| --- | ---: | --- |
| `4a-requester-blocked` | **0** | Xác nhận Requester **0 request RAG** |
| `1-no-evidence` | 1 | `200 NoEvidence` |
| `2-answered-xss-safe` | 1 | `200` giả lập `Answered` + XSS payload |
| `3a-uncited-answer` | 1 | `200 Answered` thiếu citations |
| `3b-invalid-citation-id` | 1 | `200` `articleId` độc hại |
| `3c-revoked-source` | 2 | 1 RAG + 1 `GET /api/knowledge/articles/...` trả `404` |
| `4b-session-401` | 2 | A `200`, B `401` |
| `5a-switch-403-logout` | 5 | A `200` → B `403` → A `200` → B `404` → A `200` |
| `5b-out-of-order` | 2 | B nhanh `200`, A chậm release sau `200` |
| `6a-503-retry-focus` | 3 | 1 gốc + 1 auto-retry (`503`) + 1 Enter `Thử lại` (`200`) |
| `6b-504-and-empty` | 3 | `504` (không auto-retry) + `504` manual retry + `200 {}` |

## 5. Kết quả kiểm tra tuần tự & exit code thật

Tất cả bằng chứng nằm trong `docs/design/p6/P6C/evidence/`.

| Lệnh | Exit code | Thời lượng (ms) | Kết quả | Log |
| --- | ---: | ---: | --- | --- |
| `npm run lint` (`lint-final`, gồm `arch:check`) | `0` | `8218` | PASS (0 cảnh báo, kiến trúc PASS) | `evidence/lint-final.stdout.log` |
| `npm run typecheck` (`typecheck-final`: app/test/contracts) | `0` | `17361` | PASS | `evidence/typecheck-final.stdout.log` |
| `npm run contract:check` | `0` | `781` | PASS (`105 schemas; base 28a4e4bc...`) | `evidence/contract-check.stdout.log` |
| `npx vitest run src/features/ai-assistance src/app/compositions/WorkspaceAiPanels.test.tsx --reporter=default --reporter=json --outputFile.json=docs/design/p6/P6C/evidence/vitest-focused.results.json` | `0` | `70257` | **17/17 files, 186/186 tests PASS** (`WorkspaceAiPanels.test.tsx`: 7/7) | `evidence/vitest-focused.stdout.log`, `evidence/vitest-focused.results.json` |
| `npm run build` | `0` | `16671` | PASS | `evidence/build.stdout.log` |
| `npx playwright test e2e/rag-suggestions.spec.ts --workers=1 --reporter=list,json` (`e2e-rag-final`) | `0` | `45082` | **17/17 PASS** | `evidence/e2e-rag-final.stdout.log` |
| `npx playwright test e2e/flows.spec.ts e2e/knowledge.spec.ts e2e/knowledge-reader.spec.ts e2e/session.spec.ts --workers=2 --reporter=list` (`e2e-regression`) | `1` | `42832` | 55/56 PASS (`knowledge`: 4/4, `knowledge-reader`: 5/5, `session`: 8/8; duy nhất `flows.spec.ts:161` thiếu request RAG kỳ vọng cũ — đã sửa ngay sau đó) | `evidence/e2e-regression.stdout.log` |
| `npx playwright test e2e/flows.spec.ts --workers=2 --reporter=list` (`e2e-flows-rerun`) | `0` | `29973` | **39/39 PASS** | `evidence/e2e-flows-rerun.stdout.log` |
| `npx playwright test e2e/responsive.spec.ts --grep agent-workspace/tickets --workers=2 --reporter=list` (`e2e-responsive-ws`) | `0` | `7581` | **3/3 PASS** (`laptop`, `tablet landscape`, `tablet portrait`) | `evidence/e2e-responsive-ws.stdout.log` |
| `git diff --check` (các tệp đã sửa) | `0` | — | PASS | — |

> Lưu ý quá trình:
> - Lượt `typecheck` đầu exit `2` do 3 lỗi nhỏ trong file mới `e2e/rag-suggestions.spec.ts` (`entries[0]?.path` và narrowing `releaseA`/`releaseLoading`); đã sửa và `typecheck-final` exit `0`.
> - Lượt `e2e-rag` đầu đạt 16/17 do regex placeholder ở ca `6a` chưa khớp `aria-label="Nội dung bình luận"`; đã sửa và `e2e-rag-final` đạt 17/17 exit `0`.
> - Lượt `e2e-responsive-ws` đầu exit `1` do dấu nháy đơn trong `cmd /c --grep`; đã bỏ dấu nháy đơn và pass 3/3 exit `0`.

## 6. Ảnh chụp trực quan (`docs/design/p6/P6C/screenshots/`)

Tổng **30 ảnh chụp** kiểm chứng trong `evidence/layout-checks.jsonl`: **0 tràn ngang (`scrollWidth <= clientWidth`)**, **0 lỗi console/pageerror ngoài dự kiến**.

- Viewport `360x800` & `390x844`, cả `light` & `dark`:
  - `unauthorized-requester-{viewport}-{theme}.png` (Requester bị chuyển `/403`, 0 request RAG)
  - `loading-{viewport}-{theme}.png` (Skeleton + `role="status"` đang tải)
  - `no-evidence-{viewport}-{theme}.png` (`NoEvidence` + link `Tìm trong Kho tri thức`)
  - `answered-simulated-{viewport}-{theme}.png` (**Dữ liệu giả lập MOCK**, gắn banner nhãn vàng trực tiếp trong ảnh; kiểm chứng XSS escaped dạng plain text)
  - `forbidden-{viewport}-{theme}.png` (`403`, ẩn dữ liệu cũ)
  - `not-found-{viewport}-{theme}.png` (`404`, ẩn dữ liệu cũ)
  - `error-retry-{viewport}-{theme}.png` (`503` + nút `Thử lại`, không lộ lỗi thô provider)
- Viewport desktop `1366x768`, cả `light` & `dark`:
  - `answered-simulated-1366x768-light.png`
  - `answered-simulated-1366x768-dark.png`

Ghi nhận quan sát trực quan:
- Ở `answered-simulated`, `answer` và `title` hiển thị nguyên văn `<img ...>`/`<script ...>` dưới dạng văn bản thuần (bẻ dòng sạch, không tràn ngang); phần `snippet` đi qua `articleExcerpt` của `features/knowledge` nên còn được lược thêm thẻ HTML như lớp bảo vệ thứ hai.
- Nút `Thử lại` và cảnh báo `403`/`503` ở `360 px` sáng/tối dễ đọc, không bị cắt hay đẩy tràn thẻ cha.

## 7. Giới hạn / Caveats

1. **Node runtime `v26.13.0`:** Máy không cài Node `22.24.0`; cần xác nhận lại trên CI/Node `22.24.0` nếu là yêu cầu bắt buộc.
2. **Fixture loopback, chưa kiểm tra live `pgvector` / embedding / S2S:** Toàn bộ kịch bản `Answered`, `401/403/404`, `503/504`, `NoEvidence` trong P6C dùng loopback fixture trên bản build production (`vite preview`). Live stack với backend thật, `pgvector RAG` bật và embedding thật chưa được kiểm chứng trong phạm vi P6C (thuộc P7C/hạ tầng).
3. **Chưa có env flag riêng cho RAG:** Repo chưa có `VITE_ENABLE_RAG_*`, nên `WorkspaceAiPanels` bật RAG cho `Agent`/`Admin` đã xác thực (an toàn vì backend trả `NoEvidence` khi tắt `pgvector RAG` và endpoint yêu cầu `RequireAgent`). Nếu sản phẩm cần công tắc tắt riêng ở frontend thì có thể bổ sung sau khi chủ dự án duyệt.
4. **Hồi quy toàn bộ `e2e/`:** Chưa chạy các spec ngoài phạm vi yêu cầu như `attachments.spec.ts`, `support-teams.spec.ts`, `mock-gaps.spec.ts`, `route-budget.spec.ts` (để dành cho lượt nghiệm thu đầy đủ P7A).
5. **Cảnh báo dung lượng chunk Vite có sẵn:** Không đổi trong P6C.

## 8. Sẵn sàng bàn giao cho Luna High review

Toàn bộ diff trong phạm vi P6B wiring + P6C E2E đã qua `lint`/`arch:check`, `typecheck`, `contract:check`, focused Vitest (`17/17`, `186/186`), `build`, `e2e/rag-suggestions.spec.ts` (`17/17`), `e2e/flows.spec.ts` (`39/39`), `knowledge`/`knowledge-reader`/`session` (`17/17`), `responsive` workspace (`3/3`), `git diff --check`, 30 ảnh chụp sáng/tối không tràn ngang, và nhật ký mạng lược nhạy cảm xác nhận `Requester` = `0` request RAG.
