# P6B · Báo cáo triển khai bảng gợi ý tri thức và nguồn trích dẫn trong Ticket Workspace

- Ngày thực hiện: `2026-12-24`
- Repo frontend: `ai-it-service-desk-web`
- Model / effort được cấu hình trong phiên: `model=gemini-helium`, `effort=high`
- Phiên bản Node thực chạy: `v26.13.0` (`C:\Program Files\nodejs\node.exe` — không tìm thấy `v22.24.0` trên máy)
- Không thực hiện `git stage`, `commit`, `push`, `PR`, `reset`, `stash`; không sửa backend, `Auth`/`User`/`Contract`, `src/app/compositions/WorkspaceAiPanels.tsx`, hoặc `e2e/`.

## 1. Tóm tắt thay đổi

1. Thay giá trị `result={null}` cố định trong `WorkspaceRagPanel.tsx` bằng dữ liệu thực từ `useTicketRagSuggestions`, tuân thủ các prop `ticketId`, `ticketRevision`, `sessionVersion`, `roles`, `isCurrentSession`, `enabled` (mặc định `false` để bảo vệ caller hiện hữu và tránh gọi API trái phép).
2. Bổ sung `ragSafety.ts` (không import từ `api/` để giữ đúng kiến trúc `ui` không phụ thuộc `api`):
   - `isValidArticleId`: kiểm tra UUID trước khi tạo liên kết citation.
   - `isSafeInternalPath` & `sanitizeSourceLink`: chỉ cho phép đường dẫn nội bộ bắt đầu bằng một dấu `/`, chặn `//`, scheme (`javascript:`, `https:`, …), backslash, ký tự điều khiển và đoạn `..`.
   - `hasRagAccess`: gate cục bộ theo chính sách `RequireAgent` (`Agent` | `Admin`) khi caller truyền `roles`. Khi `roles` là `null`, mảng rỗng hoặc `Requester`, panel chặn gọi HTTP và hiển thị trạng thái `forbidden`.
3. Cập nhật `RagEvidencePanel.tsx` và `RagFallbackNotice.tsx` để nhận `clientState?: RagClientState` (giữ tương thích ngược với `result` / `loading`) và tách biệt rõ mọi trạng thái UI, giữ `role="status"`, `aria-live="polite"`, `aria-busy="true"`, chiều cao tối thiểu khi loading (`minHeight: 96`) và cơ chế giữ/khôi phục focus khi người dùng bấm/Enter `Thử lại`.
4. Cập nhật `RagCitationList.tsx` để hiển thị văn bản thuần (không Markdown/HTML, không `dangerouslySetInnerHTML`), kiểm tra `isValidArticleId` và `sanitizeSourceLink`, xử lý an toàn trường thiếu (`title`/`snippet`), giữ `overflowWrap: 'anywhere'` cho màn hình `360/390 px`, không chuyển `score` thành `%` và không tự áp dụng phản hồi.
5. Export thêm các type công khai `WorkspaceRagPanelProps`, `RagClientState`, `RagClientErrorKind` qua named re-export tại `src/features/ai-assistance/index.ts`.
6. Mở rộng unit & integration test trong `RagEvidencePanel.test.tsx` và `WorkspaceRagPanel.test.tsx`.

## 2. Danh sách tệp trong phạm vi P6B

| Tệp | Hành động | Số dòng | SHA-256 |
| --- | --- | ---: | --- |
| `src/features/ai-assistance/components/rag/ragSafety.ts` | Thêm mới | 43 | `644cffcb09633fb7ab119fbbecb07dd840a621fe1630ff493ecc03af94d633c2` |
| `src/features/ai-assistance/components/rag/RagCitationList.tsx` | Cập nhật | 94 | `52334ee77e23bd2a1a47d9efa4dee40f90fd25e1bf72a960e25180f6cdadd2ca` |
| `src/features/ai-assistance/components/rag/RagFallbackNotice.tsx` | Cập nhật | 153 | `3d9f5fd80f3666a63ea43872e79fbd0f49f961161d552afa97b9371fdc4a28af` |
| `src/features/ai-assistance/components/rag/RagEvidencePanel.tsx` | Cập nhật | 129 | `d97f8407318e866a9e454bf19fb71fed68fba5acd597d7fe3cd0cf1f8179a565` |
| `src/features/ai-assistance/components/rag/WorkspaceRagPanel.tsx` | Cập nhật | 81 | `a23bc092b93da359de3de1e16160137e810f8eda15e71e85ed00cd16d90db8d7` |
| `src/features/ai-assistance/components/rag/RagEvidencePanel.test.tsx` | Cập nhật | 299 | `8e5743be07f41286ec08dc00d01f1d5a5ca5093fa896efdaf48d24bb84853e28` |
| `src/features/ai-assistance/components/rag/WorkspaceRagPanel.test.tsx` | Cập nhật | 229 | `b49b4b0cae2dc4b1e8a59ac85f6738401cdfda0579b1c57c0c6d906de6eadadd` |
| `src/features/ai-assistance/index.ts` | Cập nhật | 10 | `12871683b23d63e9147cdd8f0a37e78bcfbcb3a1dfd8d49868cf025f26802332` |

Tất cả tệp nguồn production và test đều giữ dưới ngưỡng 300 dòng. Thư mục `src/features/ai-assistance/components/rag/` có 5 tệp nguồn production (dưới giới hạn tối đa 8 tệp/thư mục của `arch:check`).

## 3. Bảng trạng thái UI

| Trạng thái (`kind`) | Gọi API | Alert / Ngữ nghĩa | Thông điệp chính | Nút `Thử lại` | Dọn dữ liệu cũ |
| --- | --- | --- | --- | --- | --- |
| `not-enabled` / `disabled` | Không | `Alert type="info"` | `Gợi ý trả lời từ tri thức chưa được bật cho ticket này.` | Không | Không giữ dữ liệu cũ |
| `loading` | Đang gọi | `role="status"`, `aria-live="polite"`, `aria-busy="true"`, `minHeight: 96`, `tabIndex={-1}` | `AI đang tìm bằng chứng trong Kho tri thức…` + Skeleton | Không | Ẩn kết quả cũ; giữ focus nếu đang thao tác trong panel |
| `no-evidence` (`abstained`) | Đã trả `NoEvidence` | `Alert type="info"` | `Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý.` | Không | Không hiển thị answer hay citation; hiện lối `Tìm trong Kho tri thức` nếu `knowledgeSearchPath` là đường dẫn nội bộ hợp lệ |
| `no-evidence` (`uncited`) | Đã trả `Answered` thiếu answer/citations | `Alert type="info"` | `AI có câu trả lời nhưng không kèm nguồn nên không được hiển thị.` | Không | Ẩn answer không có nguồn; hiện lối `Tìm trong Kho tri thức` nếu hợp lệ |
| `answer` | Đã trả `Answered` hợp lệ | `Card` + `StatusTag` `Có nguồn` | Answer văn bản thuần + `RagCitationList` + ghi chú không tự gửi | Không | `key={ticketId}` + query key theo `ticketId`/`sessionVersion`/`revision`/`roleScope` |
| `unauthorized` | Chặn trước hoặc `401` | `Alert type="warning"` | `Phiên đăng nhập không hợp lệ hoặc đã hết hạn.` | Không | Đã xóa cache / ẩn dữ liệu cũ |
| `forbidden` | Chặn theo role hoặc `403` | `Alert type="warning"` | `Bạn không có quyền xem gợi ý tri thức cho ticket này.` | Không | Đã xóa cache / ẩn dữ liệu cũ |
| `not-found` | `404` | `Alert type="warning"` | `Không tìm thấy ticket để tải gợi ý tri thức.` | Không | Đã xóa cache / ẩn dữ liệu cũ |
| `error` (`invalid-ticket-id`, `invalid-response`) | Chặn trước hoặc payload sai hợp đồng | `Alert type="error"` | Thông điệp cố định tiếng Việt từ `toRagClientState` | Không | Đã xóa cache / ẩn dữ liệu cũ |
| `error` (`timeout`, `network`, `unavailable`) | `504`/timeout/mạng/`5xx`/`429` | `Alert type="warning"` | Thông điệp cố định tiếng Việt, không lộ lỗi thô provider | Chỉ khi `canRetry === true` (không có `Retry-After`) | Không hiển thị answer cũ; khôi phục focus sau khi retry xong |

Không dùng thêm mã màu hardcode mới; tiếp tục dùng token và lớp CSS sẵn có (`.tk-ai-rag-card`, `.tk-ai-citation-card`, `.tk-ai-alert`, `.meta`, `var(--action-primary)`) tương thích sáng/tối và Ant Design 5.

## 4. Kết quả kiểm tra tuần tự

Tất cả log stdout/stderr, JSON và metadata nằm trong `docs/design/p6/P6B/evidence/`.

| Lệnh | Exit code | Thời lượng (ms) | Kết quả | Bằng chứng |
| --- | ---: | ---: | --- | --- |
| `npm run lint` | `0` | `9133` | ESLint `--max-warnings=0` đạt; `arch:check` báo `Architecture boundaries and dependency graph: PASS` | `evidence/lint.stdout.log`, `evidence/lint.stderr.log` |
| `npm run typecheck` | `0` | `22414` | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` đều đạt | `evidence/typecheck.stdout.log`, `evidence/typecheck.stderr.log` |
| `npm run contract:check` | `0` | `644` | `Backend contract OK: 105 schemas; base 28a4e4bc3335d94a15c7d62d0d7100f97654ffac; Backend origin/dev committed snapshot (PR #141).` | `evidence/contract-check.stdout.log` |
| `npx vitest run src/features/ai-assistance src/app/compositions/WorkspaceAiPanels.test.tsx --reporter=default --reporter=json --outputFile.json=docs\design\p6\P6B\evidence/vitest-focused.results.json` | `0` | `64632` | **17/17 test files, 183/183 tests pass**, 0 fail, 0 skipped (`RagEvidencePanel.test.tsx`: 22/22, `WorkspaceRagPanel.test.tsx`: 11/11, `WorkspaceAiPanels.test.tsx`: 4/4, `useTicketRagSuggestions.test.tsx`: 12/12, `ragApi.test.ts`: 45/45, `ragDisplay.test.ts`: 9/9) | `evidence/vitest-focused.stdout.log`, `evidence/vitest-focused.results.json` |
| `npm run build` | `0` | `16228` | `tsc -b && vite build` thành công trong `8.38s` (3631 modules) | `evidence/build.stdout.log`, `evidence/build.stderr.log` |

> Lưu ý: lần chạy đầu của `vitest-focused` thất bại 1 ca trong `RagEvidencePanel.test.tsx` (`supports keyboard Tab and Enter navigation to open a valid citation link`) do test chỉ gọi `user.tab()` 2 lần thay vì 3 lần (`ConfidenceTag` tooltip → `ReviewHintTag` tooltip → citation link). Đã sửa test kiểm tra rõ cả 3 điểm dừng focus; sau đó chạy lại `vitest-focused`, `lint` và `typecheck` đều `exit 0`. `build` và `contract:check` không bị ảnh hưởng bởi chỉnh sửa tệp test nên giữ kết quả pass cùng phiên.

## 5. Giới hạn / Caveats

1. **Node runtime `v26.13.0`:** Máy hiện tại không cài Node `22.24.0`. Mọi kết quả kiểm tra cần được xác nhận lại trên Node `22.24.0` ở CI/đích nếu đó là yêu cầu bắt buộc.
2. **Chưa bật `enabled` ở `src/app/compositions/WorkspaceAiPanels.tsx`:** Tệp này (và `WorkspaceAiPanels.test.tsx`) nằm ngoài phạm vi ghi P6B. Hiện `WorkspaceRagPanel` mặc định `enabled={false}` để giữ nguyên behavior an toàn và không phá test `WorkspaceAiPanels.test.tsx`. Khi tích hợp thực tế/P6C, `WorkspaceAiPanels.tsx` cần truyền `ticketRevision`, `sessionVersion`, `roles`, `isCurrentSession`, và cờ `enabled` (ví dụ theo env flag hoặc feature gate).
3. **Chưa có ảnh chụp trình duyệt thật 360/390 px sáng/tối:** Phiên P6B là unit/integration test trên jsdom (không chạm `e2e/` và không chạy Playwright). Việc chụp ảnh từng trạng thái và đo tương phản DOM thật thuộc phạm vi P6C/P7B.
4. **Hành vi backend hiện tại:** Theo OpenAPI `28a4e4b`, runtime `GET /api/tickets/{id}/rag-suggestions` hiện trả `NoEvidence` khi `pgvector RAG` chưa bật hoặc thiếu bằng chứng; mọi luồng `Answered` trong unit test đều là fixture giả lập.
5. **Cảnh báo dung lượng Vite có sẵn:** `dist/assets/index-pplGQb2c.js` (`780.24 kB`, gzip `251.08 kB`) vẫn có cảnh báo chunk > `500 kB` từ trước (không thuộc phạm vi P6B).

## 6. Ghi chú cho P6C

- Khi nối `WorkspaceAiPanels.tsx` cho môi trường kiểm thử/E2E:
  ```tsx
  <WorkspaceRagPanel
    ticketId={ticketId}
    ticketRevision={ticketRevision}
    sessionVersion={sessionVersion}
    roles={user?.roles ?? null}
    isCurrentSession={() => sessionStore.getSnapshot().version === sessionVersion}
    enabled={ragSuggestionsEnabled}
    sources={ragSources}
    knowledgeSearchPath={routes.knowledge.path}
  />
  ```
- Cập nhật `WorkspaceAiPanels.test.tsx` tương ứng nếu đổi mặc định `enabled` ở `WorkspaceAiPanels.tsx`.
- Khi chụp ảnh P6C/P7B, gắn nhãn rõ fixture giả lập `Answered` và kiểm tra trực quan ở `360 px` / `390 px` cả theme sáng và tối cho các trạng thái: `disabled`, `loading`, `no-evidence`, `answered`, `forbidden` (`403`), `not-found` (`404`), `error` (`503`/`504`) + focus sau khi bấm `Thử lại`.
