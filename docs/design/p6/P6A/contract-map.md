# P6A · Bản đồ hợp đồng `GET /api/tickets/{id}/rag-suggestions`

## 1. Nguồn hợp đồng và mã backend đã kiểm tra (chỉ đọc)

| Nguồn | Đường dẫn / Dòng | Kết quả đối chiếu |
| --- | --- | --- |
| Web OpenAPI snapshot | `tests/contracts/backend-source.json` | `baseCommit`: `3527dc3a9b042f4429bc6f0cfd03c471e1d0cb50`, LF SHA-256: `d5135b087924f6122ef02518d11504a25f6ad6f9e8e366d9a946c721b79f9165` |
| Web OpenAPI endpoint | `tests/contracts/backend-openapi.json#L251-L290` | `GET /api/tickets/{id}/rag-suggestions`, `operationId`: `GetTicketRagSuggestions`, param `id` (`path`, `required: true`, `string`, `format: uuid`), responses `200`, `401`, `403`, `404` |
| Web OpenAPI description | `tests/contracts/backend-openapi.json#L256` | `"Runtime hiện trả NoEvidence với answer null và citations rỗng."` |
| Web OpenAPI schemas | `tests/contracts/backend-openapi.json#L4218-L4226`, `#L4516-L4595` | `ConfidenceBand` (`0 \| 1 \| 2`), `RagCitationDto`, `RagSuggestionView` (`additionalProperties: false`) |
| Backend checkout HEAD | `ai-it-service-desk` @ `4cc3264c818ec82cd83995b442449c40c65a186f` | Toàn file OpenAPI khác checksum (`d7e38012...` so với `d5135b08...`), **nhưng** path `/api/tickets/{id}/rag-suggestions`, `RagSuggestionView`, `RagCitationDto` và `ConfidenceBand` khớp JSON 100% |
| Backend endpoint mapping | `src/backend/Modules/AIAssistance/Presentation/AiTriageEndpoints.cs#L97-L112` | `group.MapGet("/{id:guid}/rag-suggestions", ...)`, `.WithName("GetTicketRagSuggestions")`, `.RequireAuthorization("RequireAgent")`, `.Produces<RagSuggestionView>(200)` và `401/403/404` |
| Policy `RequireAgent` | `src/backend/Hosts/Api/Program.cs#L39` | `p.RequireRole(RoleNames.Agent, RoleNames.Admin)` |
| Backend use case | `src/backend/Modules/AIAssistance/Application/Rag/GetTicketRagSuggestionsUseCase.cs#L15-L83` | Kiểm `AuthenticatedActor.RequireId`, vai trò `Agent \|\| Admin`, ticket tồn tại (`404`), `snapshot.CanTriage` (`403`), fallback `NoEvidence` khi index chưa bật/rỗng/lỗi |
| Backend ticket scope bridge | `src/backend/Modules/Ticketing/Application/Triage/TicketTriageBridge.cs#L20-L36` | `CanTriage = true` chỉ khi `TicketPermissions.IsStaff(currentUser)` và ticket nằm trong `ReadScopeFor`; chủ phiếu (kể cả có vai trò `Agent` ngoài phạm vi) nhận `CanTriage = false` → `403` |
| Backend DTO & synthesizer | `src/backend/Modules/AIAssistance/Application/Contracts/AiRagAndReportContracts.cs#L5-L21`, `Infrastructure/Contracts/V1/KnowledgeRagContract.cs#L219-L280`, `Infrastructure/HttpRagSynthesizer.cs#L22-L100` | Chỉ trả `"Answered"` hoặc `"NoEvidence"` trên HTTP `200`; `Answered` bắt buộc có ≥ 1 citation hợp lệ; lỗi provider/circuit-open fallback về `NoEvidence` kèm `answer: null`, `citations: []` |
| Backend error filter | `src/backend/BuildingBlocks/SharedKernel.Web/ApiErrorFilter.cs#L31-L61` | `UnauthorizedAccessException` → `403`, `KeyNotFoundException` → `404`, `ServiceUnavailableException`/`RetryLaterException` → `503` (có thể kèm `Retry-After`) |
| Backend domain confidence | `src/backend/Modules/AIAssistance/Domain/ConfidenceBand.cs#L8-L18`, `ConfidencePolicy.cs#L10-L50` | `Low = 0`, `Medium = 1`, `High = 2`; score hợp lệ nằm trong `[0.0, 1.0]` hữu hạn |

> [!NOTE]
> Tài liệu OpenAPI và baseline ghi rõ runtime hiện trả `NoEvidence` với `answer: null` và `citations: []`. Mã phía backend có sẵn luồng `pgvector` RAG khi cấu hình bật (`indexClient.IsEnabled`), nhưng P6A giữ nguyên sự thật hợp đồng: không cam kết và không bịa câu trả lời thật từ AI.

## 2. Phán quyết phân quyền theo vai trò

| Vai trò | Được phép gọi `GET /api/tickets/{id}/rag-suggestions`? | Kết quả backend | Hành vi FE (P6A → P6B) |
| --- | --- | --- | --- |
| `Requester` | **Không** | `403 Forbidden` (chặn bởi `RequireAgent` và use case) | Không gọi API; hook mặc định `enabled = false` và P6B giữ gate theo vai trò `routes.workspaceTicket.roles` |
| `Agent` ngoài phạm vi (kể cả chủ phiếu) | **Không** | `403 Forbidden` (`snapshot.CanTriage === false`) | Xóa cache cục bộ của ticket và chuyển sang trạng thái `forbidden` (`canRetry: false`) |
| `Agent` trong phạm vi xử lý | **Có** | `200 OK` (hoặc `404` nếu không tồn tại) | Cho phép gọi khi `enabled = true`, UUID hợp lệ và phiên còn hiệu lực |
| `Admin` | **Có** | `200 OK` (hoặc `404` nếu không tồn tại) | Cho phép gọi khi `enabled = true`, UUID hợp lệ và phiên còn hiệu lực |
| Chưa xác thực / phiên hết hạn | **Không** | `401 Unauthorized` | `apiClient` xử lý refresh/expire theo phiên; hook xóa cache và chuyển `unauthorized` |

**Kết luận:** Hợp đồng quyền **đủ rõ** cho `Agent` (trong phạm vi) và `Admin`, và **chặn rõ** `Requester`. Không tạo truy vấn RAG cho `Requester`.

## 3. Lược đồ phản hồi (`RagSuggestionView` & `RagCitationDto`)

| Trường | OpenAPI / Wire | Kiểm tra runtime trong `readRagSuggestion` (`aiContract.ts`) | Ghi chú |
| --- | --- | --- | --- |
| `outcome` | `string \| null` | **Bắt buộc**, chỉ nhận `'Answered'` hoặc `'NoEvidence'` | Giá trị khác (kể cả `null`, số, `'Unavailable'`, `'Timeout'`, chuỗi lạ) → `invalid-response` |
| `answer` | `string \| null` | `string \| null \| undefined`; nếu `NoEvidence` thì ép `null` | `Answered` nhưng `answer` rỗng/`null` được hook map sang `no-evidence` (`reason: 'uncited'`) |
| `citations` | `RagCitationDto[] \| null` | Mảng hợp lệ hoặc `null`/`undefined` (→ `[]`); nếu `NoEvidence` thì ép `[]` | `Answered` nhưng `citations` rỗng được hook map sang `no-evidence` (`reason: 'uncited'`) |
| `model` | `string \| null` | `string \| null \| undefined` (→ `null` khi thiếu) | Không bịa tên model mặc định |
| `confidence` | `0 \| 1 \| 2 \| null` | Nhận số `0/1/2` hoặc tên `'Low'/'Medium'/'High'`, hoặc `null`/`undefined`; trên `NoEvidence` ép `null` | Giá trị ngoài enum → `invalid-response` |
| `score` | `number \| null` | Số hữu hạn trong `[0, 1]` hoặc `null`/`undefined`; trên `NoEvidence` ép `null` | Điểm thô xếp hạng, không phải xác suất |
| `generatedAt` | `string (date-time) \| null` | Chuỗi parse được bởi `Date.parse` hoặc `null`/`undefined` | Sai định dạng ngày → `invalid-response` |
| `citations[].articleId` | `string (uuid)` | **Bắt buộc** đúng định dạng UUID | Sai UUID → `invalid-response` |
| `citations[].title` | `string \| null` | **Bắt buộc** chuỗi không rỗng sau trim | Thiếu/rỗng → `invalid-response` |
| `citations[].section` | `string \| null` | `string \| null \| undefined`; rỗng sau trim → `null` | Sai kiểu → `invalid-response` |
| `citations[].snippet` | `string \| null` | **Bắt buộc** chuỗi không rỗng sau trim | Thiếu/rỗng → `invalid-response`; hiển thị dạng văn bản thuần ở P6B |
| `citations[].score` | `number \| null` | Số hữu hạn trong `[0, 1]` hoặc `null`/`undefined` | Ngoài khoảng → `invalid-response` |
| `citations[].version` | `integer \| null` | Số nguyên ≥ `1` hoặc `null`/`undefined` | `0`, âm hoặc số thực → `invalid-response` |
| `citations[].publishedAt` | `string (date-time) \| null` | Chuỗi parse được bởi `Date.parse` hoặc `null`/`undefined` | Sai định dạng → `invalid-response` |

Các trường ngoài hợp đồng (`error`, `failureReason`, `rawPayload`, stack trace, v.v.) **bị loại bỏ hoàn toàn** tại `readRagSuggestion`.

## 4. Chiến lược Query Key, Phiên, Hủy yêu cầu và Cache Isolation

- **Query key:** `aiQueryKeys.ticketRagSuggestions(ticketId, sessionVersion, revision, roleScope)` →
  `['ai-assistance', 'tickets', ticketId, 'rag-suggestions', sessionVersion, revision ?? null, roleScope ?? null]`
- **`sessionVersion`:** số nguyên đơn điệu lấy từ `useAuth()` (`AuthProvider`), không chứa token, cookie, CSRF proof hay PII.
- **`revision`:** revision hiện tại của ticket (tùy chọn, `null` khi không truyền) để đổi revision không tái sử dụng gợi ý cũ.
- **`roleScope`:** `normalizeRoleScope(roles)` sắp xếp và loại trùng danh sách vai trò (ví dụ `['Agent', 'Admin', 'Agent']` → `'Admin,Agent'`), giúp cách ly cache khi đổi vai trò trong cùng phiên.
- **Không tự chứa token/bí mật:** Khóa chỉ gồm hằng namespace, `ticketId` (UUID), `sessionVersion`, `revision`, và `roleScope`.
- **Hủy và bỏ qua kết quả đến muộn:**
  - `AbortSignal` của TanStack Query được truyền thẳng xuống `aiApi.getTicketRagSuggestions(ticketId, signal)` → `apiClient.get`.
  - Khi đổi `ticketId`, `sessionVersion`, `revision`, hoặc `roleScope`, `useEffect` gọi `cancelQueries` và `removeQueries` cho key cũ (`exact: true`).
  - Trong `queryFn`, cờ `isCurrent()` kiểm tra `activeRef.current && !signal.aborted && latestKeySignatureRef.current === requestSignature && (isCurrentSession?.() ?? true)` cả trước và sau `await`. Nếu lỗi thời, ném `AppError(..., 'canceled')` để không ghi đè dữ liệu của ticket B hoặc phiên mới.
- **Logout / đổi phiên / mất quyền:**
  - Cơ chế sẵn có của app (`AuthProvider.tsx#L14-L17`) lắng nghe `sessionStore.subscribe` và chạy `queryClient.cancelQueries()` + `queryClient.clear()` ngay khi đăng xuất, hết hạn hoặc đổi tài khoản.
  - Hook đặt `gcTime: 0` nên entry không bị giữ lại sau khi unmount.
  - Khi nhận `401`, `403`, `404`, hoặc `invalid-response`, hook ghi đè cache entry hiện tại bằng `null` để ẩn dữ liệu cũ.
- **Retry hữu hạn (`shouldRetryRagQuery`):**
  - Tối đa **1 lần retry** cho lỗi tạm thời `network` (không phải timeout) hoặc HTTP `500`/`502`/`503` **không có** `Retry-After`.
  - **Không retry** đối với timeout (`ECONNABORTED`/`ETIMEDOUT`/`504`), `400`, `401`, `403`, `404`, `429`, `invalid-response`, `canceled`, hoặc bất kỳ lỗi nào có header `Retry-After`.

## 5. Bảng ánh xạ HTTP / Phản hồi → Trạng thái Client (`RagClientState`)

| Tình huống | Kết quả `aiApi` / `readRagSuggestion` | `RagClientState` (`toRagClientState`) | `canRetry` | Auto-retry | Cache | Thông điệp UI an toàn |
| --- | --- | --- | --- | --- | --- | --- |
| `enabled = false` hoặc `ticketId` rỗng | Không gọi HTTP | `{ kind: 'disabled' }` | — | — | Hủy & xóa | — |
| `ticketId` không phải UUID | Ném `invalid-response` (`code: 'invalid-ticket-id'`), **không gọi HTTP** | `{ kind: 'error', errorKind: 'invalid-ticket-id' }` | `false` | Không | Hủy & xóa | `Mã ticket không hợp lệ.` |
| Đang gọi HTTP | Pending | `{ kind: 'loading' }` | — | — | Ẩn kết quả cũ | — |
| `200` `outcome: 'NoEvidence'` (`answer: null`, `citations: []`) | `RagSuggestionView` (`NoEvidence`, đã xóa `answer`/`citations`/`confidence`/`score`) | `{ kind: 'no-evidence', reason: 'abstained', generatedAt }` | — | — | Lưu `NoEvidence` | Dùng text `ragNoEvidenceMessages.abstained` ở P6B |
| `200` `outcome: 'Answered'`, `citations: []` hoặc `answer` trống/`null` | `RagSuggestionView` (`Answered`) | `{ kind: 'no-evidence', reason: 'uncited', generatedAt }` | — | — | Lưu view nhưng `state` không trả `answer` | Dùng text `ragNoEvidenceMessages.uncited` ở P6B |
| `200` `outcome: 'Answered'`, có `answer` và ≥ 1 citation hợp lệ | `RagSuggestionView` (`Answered`) | `{ kind: 'answer', view, answer, citations }` | — | — | Lưu view | P6B hiển thị văn bản thuần + link qua adapter |
| `200` thiếu trường / `outcome` lạ / `204` rỗng / sai kiểu / sai UUID citation / score ngoài `[0,1]` / ngày lỗi | Ném `AppError(..., 'invalid-response')` | `{ kind: 'error', errorKind: 'invalid-response' }` | `false` | Không | Set `null` | `Phản hồi gợi ý tri thức không đúng định dạng.` |
| `401 Unauthorized` | Ném `AppError(..., 'http', 401)` (sau cơ chế refresh của `apiClient` nếu có) | `{ kind: 'unauthorized' }` | `false` | Không | Set `null` | `Phiên đăng nhập không hợp lệ hoặc đã hết hạn.` |
| `403 Forbidden` | Ném `AppError(..., 'http', 403)` | `{ kind: 'forbidden' }` | `false` | Không | Set `null` | `Bạn không có quyền xem gợi ý tri thức cho ticket này.` |
| `404 Not Found` | Ném `AppError(..., 'http', 404)` | `{ kind: 'not-found' }` | `false` | Không | Set `null` | `Không tìm thấy ticket để tải gợi ý tri thức.` |
| `429 Too Many Requests` | Ném `AppError(..., 'http', 429)` | `{ kind: 'error', errorKind: 'unavailable' }` | `retryAfterSeconds === undefined` | Không | Không giữ `data` | `Bạn thao tác quá nhanh. Vui lòng đợi một lúc rồi thử lại.` |
| Timeout (`ECONNABORTED`, `ETIMEDOUT`) hoặc `504` | Ném `AppError(..., 'network', code: 'timeout')` hoặc `http 504` | `{ kind: 'error', errorKind: 'timeout' }` | `true` | Không | Không giữ `data` | `AI phản hồi quá thời gian cho phép.` |
| Lỗi mạng (`HttpResponse.error()` / offline) | Ném `AppError(..., 'network')` | `{ kind: 'error', errorKind: 'network' }` | `true` | Tối đa 1 lần | Không giữ `data` | `Không thể kết nối tới dịch vụ gợi ý tri thức.` |
| `500`, `501`, `502`, `503` (hoặc HTTP khác) | Ném `AppError(..., 'http', status)` | `{ kind: 'error', errorKind: 'unavailable' }` | `retryAfterSeconds === undefined` | Tối đa 1 lần nếu không có `Retry-After` (và `>= 500`, trừ `504`) | Không giữ `data` | `Dịch vụ AI tạm thời không khả dụng.` |
| `AbortSignal` hủy yêu cầu | Ném `AppError(..., 'canceled')` | `{ kind: 'disabled' }` | — | Không | Bỏ qua kết quả muộn | Không báo lỗi |

> [!IMPORTANT]
> Mọi `message` trong `RagClientState` là thông điệp cố định tiếng Việt. Không bao giờ đưa nội dung lỗi từ nhà cung cấp AI, `error`, `title`, `failureReason`, hay payload thô vào trạng thái hiển thị cho UI.

## 6. Ghi chú cho P6B và P6C

- **Chưa sửa `src/features/ai-assistance/index.ts`:** P6A tuân thủ nghiêm allowlist và chưa nối UI. Khi P6B bắt đầu nối `WorkspaceRagPanel`, có thể import trực tiếp `useTicketRagSuggestions` từ `../../hooks/useTicketRagSuggestions` và `RagClientState` từ `../../model/rag.types` trong cùng feature mà không cần thêm export ra ngoài public index.
- **Tích hợp `RagEvidencePanel` (P6B):** `RagClientState` giữ tách biệt `unauthorized`, `forbidden`, `not-found`, `error` (`invalid-ticket-id`, `invalid-response`, `timeout`, `network`, `unavailable`), `no-evidence` (`abstained` | `uncited`), `loading`, `disabled`, và `answer` để P6B hiển thị đúng mà không rò rỉ dữ liệu cũ.
- **Fixture cho P6C:** Dùng lại cấu trúc `NoEvidence` (mặc định runtime hiện tại) và `Answered` (gắn nhãn giả lập) khớp đúng `readRagSuggestion` tại `src/features/ai-assistance/api/ragApi.test.ts` và `src/features/ai-assistance/hooks/useTicketRagSuggestions.test.tsx`.
