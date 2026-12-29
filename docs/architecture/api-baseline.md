# Frontend API compatibility baseline

> Mục “Quyền hiện hành” và phần đối chiếu ngày 13/11 ghi lại các mốc được nêu trong từng mục. Web `dev` đã mở `/tickets/new` cho Agent và Admin tại `5492618`.

## Snapshot hiện hành từ Backend `28a4e4b` (PR #141, đồng bộ trước P6B)

`tests/contracts/backend-source.json` ghim `28a4e4bc3335d94a15c7d62d0d7100f97654ffac` (fast-forward từ `4cc3264c818ec82cd83995b442449c40c65a186f`, bao gồm PR #137, #139, #141). Snapshot có **91 paths**, **101 operations** và **105 schemas**, với SHA-256 theo chuẩn LF là `73030aac2a2294ebc613f83e388fb099ca3b328b1c640b50e8ae305ae4523a69`. `synthetic.json` không đổi (`13c330ec...`). So với snapshot trước (`3527dc3`: 67 paths, 73 operations, 77 schemas), bản này thêm **24 paths**, **28 operations**, **28 schemas** và đổi định nghĩa **7 operations**, **9 schemas** (không xóa endpoint hay schema nào).

| Phạm vi | Thay đổi trên Backend `28a4e4b` | Trạng thái trên Web |
| --- | --- | --- |
| Auth & bảo mật tài khoản | Đổi `POST /api/auth/login` (thêm mã `403`, `AuthSessionResponse` cho phép `token`/`user` nullable và thêm `requiresEmailVerification`, `requiresMfa`, `mfaChallengeToken`, `mfaChallengeExpiresInSeconds`). `UserInfo` thêm `departmentId`, `departmentName`, `avatarUrl`, `emailConfirmed`, `mfaEnabled`, `mustChangePassword`. Thêm 14 ops: `verify-email`, `resend-verification`, `me/avatar/{upload-url,confirm}`, `DELETE me/avatar`, `login/mfa`, `mfa/{setup,enable,disable,recovery-codes/regenerate}`, `sessions`, `DELETE sessions/{sessionId}`, `sessions/revoke-others`, `me/security-events`. `RefreshAuthRequest` thêm `ipAddress`, `deviceInfo`. `UpdateCurrentUserProfileRequest` thêm `avatarUrl`, `clearAvatar`. | **Đã vá tương thích tối thiểu** ở `authApi`, `loginErrorMessage` và kiểu `User`: xử lý `403` (email chưa xác minh), `200` với `requiresMfa: true` / `requiresEmailVerification: true` (trả `AppError` có mã riêng, không lưu phiên rỗng/hỏng, không ném `invalid-response`), chấp nhận và bảo toàn các trường tùy chọn mới (kể cả `mustChangePassword`). **Hoãn sang P8:** màn hình MFA, xác minh email, hồ sơ/avatar, quản lý phiên, nhật ký bảo mật cá nhân và redirect cưỡng bức `mustChangePassword`. |
| RAG (`GET /api/tickets/{id}/rag-suggestions`) | Cập nhật mô tả runtime: dùng pgvector RAG khi `KnowledgeIndex/Ai` bật và đủ bằng chứng; nếu tắt hoặc thiếu bằng chứng vẫn trả `NoEvidence` với `answer: null`, `citations: []`. Schema `RagSuggestionView`, tham số `id` và mã phản hồi (`200/401/403/404`) **không đổi**. | Contract P6A (`readRagSuggestion`, `aiApi.getTicketRagSuggestions`) **không bị ảnh hưởng**. Nối `WorkspaceRagPanel.tsx` thuộc phạm vi P6B. |
| Knowledge | Thêm 4 ops: `DELETE /api/knowledge/articles/{id}`, `POST .../unarchive`, `PUT/DELETE .../vote`. `GET /api/knowledge/articles` và `/search` thêm query `visibility` và mã `400`. `ArticleDto` thêm `visibility`, `helpfulCount`, `notHelpfulCount`, `myVote`. Request tạo/sửa/republish thêm `visibility` tùy chọn. | Chưa nối UI mới; các contract đọc/ghi cũ tương thích. **Hoãn sang P8:** phân quyền `visibility`, xóa/khôi phục bài lưu trữ, bình chọn hữu ích. |
| Users / Admin | Thêm `POST /api/admin/users`, `PUT /api/users/{id}/department`. `GET /api/admin/users` thêm query `query`, `departmentId`. `AdminUserRow` thêm `departmentId`, `departmentName`, `avatarUrl`, `emailConfirmed`, `mfaEnabled`, `mustChangePassword` (cùng `email`, `isActive`, `isLockedOut` đã có từ đợt trước). | Kiểu `AdminUserRow` và `isAdminRow` chấp nhận các trường tùy chọn mới mà không làm gãy fixture cũ. **Hoãn sang P8:** tạo user bởi Admin, gán phòng ban, lọc theo phòng ban. |
| Tickets | `GET /api/tickets/me` thêm query `query`, `status`. `GET /api/tickets/queue` thêm query `query`, `teamId`, `assigneeId`. | Chưa dùng các bộ lọc mới trên UI; tương thích ngược với caller hiện tại. |
| Notifications | Thêm 4 ops: `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`. | **Hoãn sang P8.** |
| Routing rules | Thêm 3 ops: `GET /api/support-teams/routing-rules`, `PUT/DELETE /api/support-teams/routing-rules/{categoryId}`. | **Hoãn sang P8.** |
| SecurityAuditLog | Thêm `GET /api/admin/security-audit-logs` (cùng `GET /api/auth/me/security-events` thuộc nhóm Auth). | **Hoãn sang P8.** |

## Snapshot trước đó từ Backend `6094598` (04/12/2026)

`tests/contracts/backend-source.json` ghim `6094598bd8a64ba4dff989fe4f3b538e8516c1b2`. Snapshot có 66 paths và 70 schemas, với SHA-256 theo chuẩn LF là `d723a904657a2d879b2c7e711a1971b082d344e4d34556a666042226428cc197`. Bản này bổ sung chín đường dẫn vào snapshot.

| Phạm vi | Đối chiếu trên Web |
| --- | --- |
| Classify draft và AI triage | `aiApi` gửi classify draft với hai trường đã trim và đọc projection Requester. Hook đợi cả hai trường hợp lệ, tối đa 200 và 10000 ký tự sau trim. Luồng Agent theo #61 dùng `/triage`, `/ai-analyze` và `/triage/decision`. |
| Ticket SLA, Support Teams và upload | `ticketApi` và `ticketContract` giữ cách đọc SLA và Support Teams của #59. Resolver MIME #53 và regression #62 áp dụng cho hai luồng upload. Các route mới `/api/sla-policies` và `/api/tickets/{id}/similar` có trong snapshot và chưa có luồng Web nối vào. |
| Admin status và unlock, CSV export | Snapshot có `isActive` bắt buộc, `reason` tùy chọn, các dạng response `message`, `error`, `errors` và lỗi binding theo từng operation. CSV là tệp binary `text/csv` UTF-8 BOM có `Content-Disposition`. Web chưa gọi các route này. |
| Báo cáo AI, RAG và Attachment DELETE | Snapshot ghi nhận báo cáo AI, RAG `NoEvidence` với `answer: null` và `citations: []`, cùng DELETE `204` cho việc xóa metadata. Các luồng này chưa gọi API từ Web. Phạm vi báo cáo Agent, chức năng truy xuất RAG và bảo đảm dọn object thuộc quyết định Backend. |

Form tạo và sửa phiếu kiểm tra mô tả tối đa 10.000 đơn vị UTF-16 sau khi bỏ khoảng trắng đầu/cuối, giống `Ticket.Create` và `Ticket.Update`; input sai được giữ để sửa, không gửi request.

## Cập nhật snapshot lên backend `321fa72` (PR #54, đối chiếu ngày 30/11/2026)

Snapshot trong `tests/contracts/` đổi từ backend `2863c05` (trên Web `dev`) sang `321fa72a07f3f2fd0c82ee8db894c956fa32ce00` (sha256 `19ded6ed…`), theo mục 22 của [AGENTS.md](../../AGENTS.md). Cả hai bản đều có 63 thao tác và không thêm hay bỏ đường dẫn nào.

| Thay đổi | Cách web xử lý |
| --- | --- |
| `TicketDto` thêm `supportTeamId` và `allowedActions` (`TicketAllowedActionsDto`: `claim`, `resolve`, `pend`, `resume`, `assign`, `unassign`, `transfer`, `update`, `reopen`, `close`, `cancel`). Backend không gửi `supportTeamName` | Web đọc quyền thao tác từ `allowedActions`, không tự suy từ vai trò; thiếu `allowedActions` thì không hiện thao tác nào (PR #54). Tên đội lấy từ `GET /support-teams` theo `supportTeamId` (PR #55) |
| `POST /tickets/{id}/transfer` nhận `targetTeamId` kiểu Guid, `reason`, `expectedRevision`; không có người phụ trách mới | Web gọi `/transfer` và bỏ ô chọn kỹ thuật viên mới. Backend tự gỡ phân công nếu người đang phụ trách không thuộc đội mới (PR #55) |
| `POST /tickets/{id}/pending` (body `status`, `expectedRevision`) và `POST /tickets/{id}/resume` (query `expectedRevision`) | Nút Tạm dừng và Tiếp tục xử lý trên màn workspace (PR #56) |
| `AgentTriageView` thêm `analysisId`, `analyzedTicketRevision`, `isStale`, `decisionStatus`; `TriageDecisionRequest` thêm `analysisId` | Đã bật ở nhánh `feat/enable-agent-ai-panel` (Agent/Admin); gọi `/triage`, `/ai-analyze` và `/triage/decision` kèm revision |

36 thao tác đổi định nghĩa so với `2863c05`; bản này chưa liệt kê chi tiết từng thao tác.

**Khoảng lệch tại mốc này** gồm `POST /ai/classify-draft`, `GET` và `POST /tickets/{id}/ai-analysis`, `POST /ai/suggestions/{id}/decision`. Web #61 đã chuyển sang `GET /tickets/{id}/triage`, `POST /tickets/{id}/ai-analyze` và `POST /tickets/{id}/triage/decision`. Snapshot hiện hành cũng có `POST /api/ai/classify-draft`.

## Quyền hiện hành

Đối chiếu ngày 21/11/2026 tại Web `dev@89eabc4` và Backend `dev@3640c33`. Route Web kiểm vai trò để vào màn hình. Backend kiểm quyền theo từng thao tác và tài nguyên.

| Luồng | Có route trên Web | Được gọi API |
| --- | --- | --- |
| Tạo phiếu | `/tickets/new` chỉ có Requester | `POST /api/tickets` nhận Requester, Agent và Admin |
| Chi tiết và trao đổi công khai | `/requester-dashboard/tickets/:id` nhận cả ba vai trò | Chủ phiếu đọc phần công khai của phiếu mình tạo. Agent có thêm quyền theo nhóm đang hoạt động hoặc phân công trực tiếp. Admin đọc mọi phiếu |
| Hàng đợi và ghi chú nội bộ | `/agent-workspace` và `/agent-workspace/tickets/:id` dành cho Agent và Admin | Agent xử lý phiếu của nhóm đang hoạt động mà mình là thành viên hoặc phiếu được gán trực tiếp. Admin có phạm vi toàn hệ thống. Nếu chỉ có quyền chủ phiếu thì timeline chỉ có nội dung công khai |
| Phân công | Danh bạ chọn người mặc định lọc Agent. Admin có thể tự gán nếu điều kiện của Web cho phép | API kiểm người gọi Agent trong phạm vi xử lý hoặc Admin và nhận người được gán có vai trò Agent hoặc Admin. Kiểm membership đội đích thuộc thiết kế chuyển đội |
| Đọc Kho tri thức | `/knowledge` và `/knowledge/:id` cho cả ba vai trò xem bài đã xuất bản | Requester chỉ đọc bài đã xuất bản. Agent đọc thêm bài của mình. Admin đọc mọi bài |
| Biên soạn và xuất bản Kho tri thức | `/knowledge/manage` và các route con dành cho Agent và Admin | Agent hoặc Admin tạo bản nháp. Agent là tác giả hoặc Admin được sửa bản nháp, xuất bản và lưu trữ theo trạng thái bài và revision |

Phiếu ngoài phạm vi thao tác trả `404`. Luồng xác nhận đội nhận và chuyển đội còn chờ triển khai. [Route Web](../../src/app/router/routeConfig.ts)

### Nhãn Category cần đối chiếu trong pilot

Theo GetTicketCategoriesUseCase, `ACC` là tài khoản và đăng nhập, `ACCESS` là quyền truy cập thư mục và tài nguyên chia sẻ. Giữ nguyên mã lưu trữ và thứ tự enum AI.

Trong bộ checkout liên kho, xem [ma trận quyền Backend](https://github.com/supportflow-ai/ai-it-service-desk/blob/docs/dong-bo-tai-lieu-2026-11-21/docs/architecture/rbac-permission-matrix.md) và [phương án SupportTeam](https://github.com/supportflow-ai/ai-it-service-desk/blob/docs/dong-bo-tai-lieu-2026-11-21/docs/adr/ADR-016-support-team-routing-and-agent-scope.md#phương-án-supportteam-đã-chốt). Các tài liệu trên GitHub theo mốc hợp nhất của [kho Backend](https://github.com/supportflow-ai/ai-it-service-desk/tree/main/docs).

## Đối chiếu ngày 2026-11-13

Snapshot hiện hành và mã SHA-256 được ghi tại [backend-source.json](../../tests/contracts/backend-source.json). Dùng npm run contract:check và đối chiếu với bản OpenAPI ở commit đã ghim.

Ứng dụng và Vitest đều cấu hình HTTP bằng configureSessionClient trước khi gửi yêu cầu. Import authApi không thay đổi cấu hình. Đăng nhập tạo phiên mới qua setTokens. Khi refresh thành công, rotateTokens giữ nguyên phiên để dữ liệu đang hiển thị vẫn thuộc đúng người dùng.

## Khoảng lệch contract: SLA (TC-232, đối chiếu ngày 2026-11-20)

> Hồ sơ trước khi Backend hợp nhất PR #82. Backend `dev@b3cc19a` đã có SLA và bản OpenAPI cập nhật tại `9363928`.

Hiển thị SLA (badge, mục SLA trong workspace, bộ lọc At Risk/Breached ở hàng đợi) bám code backend ở nhánh `feat/ticketing-hoan-thien-backend` (`562e332`, các commit `412203b`, `bc3d8e0`, `a221b35`, `9d36ada`). Nhánh này **chưa vào `dev`** và `contracts/backend/openapi-baseline.json` của nó **chưa có** schema SLA hay tham số `slaStatus`, nên snapshot ghim trong `tests/contracts/` **không đổi**; nhánh đó còn kéo theo thay đổi khác (vai trò Lead) chưa thuộc phạm vi web.

| Thành phần | Contract theo code backend | Cách web xử lý |
| --- | --- | --- |
| `TicketDto.sla` (`GET /tickets/queue`, `GET /tickets/{id}`) | `SlaSummaryDto`: `isApplicable`, `evaluatedAt`, `overallStatus` (`OnTrack`, `AtRisk`, `Breached`, `Completed`, `NotApplicable`), `firstResponse` và `resolution` (`targetMinutes`, `elapsedMinutes`, `remainingMinutes`, `deadline`, `isBreached`, `state`) | Trường tùy chọn; kiểm tra runtime ở `ticketCoreContract.ts`; thiếu thì hiện "Chưa có thông tin SLA", không tự tính ở client |
| `GET /tickets/queue?slaStatus=` | `All`, `OnTrack`, `AtRisk`, `Breached` (giá trị khác trả 400) | Chỉ gửi khi chọn bộ lọc; backend chưa hỗ trợ sẽ bỏ qua tham số, nên nếu có ticket không kèm `sla` thì trang hàng đợi cảnh báo danh sách chưa được lọc |

Việc cần làm khi backend merge: lấy `openapi-baseline.json` từ đúng SHA backend, cập nhật snapshot và checksum, chạy `contract:generate` và `contract:check` (mục 22 của [AGENTS.md](../../AGENTS.md)), rồi bỏ cảnh báo "chưa hỗ trợ lọc" nếu không còn cần. Chưa kiểm với backend thật; Playwright chỉ chạy với API giả.

## Cập nhật snapshot trên Web `dev` (`756502a`)

**Đã đồng bộ vào snapshot** theo mục 22 của [AGENTS.md](../../AGENTS.md): snapshot nay ghim backend `ef4390d116038dc12cf1efef3a60ef35aba6916c` (sha256 `c60fa717…`, tệp baseline không đổi từ `dcd104e`). Khác biệt so với mốc `0f189b5` chỉ là mã phản hồi: thêm `429 Too Many Requests` cho 5 thao tác auth và `503 Service Unavailable` cho `attachments/confirm`; kiểu sinh `backend.generated.ts` không đổi. Giao diện đã báo 429 (commit `ac04b20`), còn 503 rơi vào thông báo chung "Máy chủ chưa thể xử lý yêu cầu. Vui lòng thử lại."; tải lên xong mà xác nhận lỗi thì cho xác nhận lại mà không gửi lại tệp.

Từ backend PR #64 (B1-PR3, [ADR-016](https://github.com/supportflow-ai/ai-it-service-desk/blob/main/docs/adr/ADR-016-support-team-routing-and-agent-scope.md)), Agent dùng phạm vi nhóm đang hoạt động hoặc phân công trực tiếp cho thao tác của nhân viên. Chủ phiếu có quyền công khai trên phiếu mình tạo, kể cả khi có vai trò Agent. Admin đọc toàn hệ thống. Phiếu ngoài phạm vi của thao tác trả `404`. Các đoạn bên dưới nói hàng đợi trả mọi phiếu cho mọi nhân viên, hoặc Lead và phạm vi nhóm chưa có, mô tả mốc backend cũ hơn. Giao diện hàng đợi đã có lời giải thích theo quyền đọc mới (commit `eb7d0e5`); chưa kiểm lại từng màn hình với backend thật.

## Việc cần sửa: Agent và Admin cũng tạo được phiếu (quyết định 2026-11-13)

Chủ dự án xác nhận Agent và Admin cũng phải tạo được phiếu. Hiện giao diện chỉ cho Requester (commit `6c8981d`), trong khi API cho phép cả ba vai trò (`RequireRequester` gồm Requester, Agent, Admin) và bảng "Screens and roles" bên dưới vẫn ghi `/tickets/new` cho "Every role". Mã còn ghi chú rằng chỉ Requester tạo yêu cầu theo PRD J-01 và Spec UC-02/UC-05; người sửa cần đối chiếu với quyết định mới và cập nhật ghi chú đó.

| Vị trí | Việc cần sửa |
| --- | --- |
| `src/app/router/routeConfig.ts` | `create.roles` thêm `Agent` và `Admin`; sửa chú thích |
| `src/app/navigation/navigationConfig.ts` | Đưa mục "Tạo yêu cầu" vào `staffMenu` (hiện chỉ `requesterMenu` có) |
| `src/app/router/AppRouter.tsx` | `helpPath` dùng `routes.create.roles` nên tự theo thay đổi; kiểm lại luồng điều hướng sau đăng nhập của nhân viên |
| `src/features/tickets/pages/TicketListPage.tsx`, `src/features/tickets/components/queue/RequesterDashboard.tsx` | Kiểm tra liên kết "Tạo yêu cầu" hiển thị đúng cho vai trò nhân viên |
| Kiểm thử | `navigationConfig.test.ts` (thứ tự menu Agent, Admin), `MainLayout.test.tsx`, `HomePage.test.tsx`, `e2e/flows.spec.ts` |
| Tài liệu | Bảng "Screens and roles" ở dưới; `docs/project` của kho infra |

Chưa kiểm: nhân viên tạo phiếu thì phiếu thuộc về chính họ (`requesterId` là người đăng nhập) và vẫn đi vào hàng đợi phân loại thủ công; cần xác nhận hiển thị trong giao diện hàng đợi và phạm vi đọc theo nhóm hỗ trợ (ADR-016) cho phiếu do Agent tự tạo.

## Đối chiếu tích hợp MVP ngày 05/11/2026

Bảng này giữ kết quả của bản chụp. Bộ checkout liên kho có phạm vi nghiệm thu theo `AI-02` trong `supportflow-ai-infra/docs/project/mvp.md`.

Đối chiếu [Web `main@ade7af4`](https://github.com/supportflow-ai/ai-it-service-desk-web/commit/ade7af4e1b88e7834c8d9b225f68eb7ebd75f9fe) với [Backend `main@bf38ef9`](https://github.com/supportflow-ai/ai-it-service-desk/commit/bf38ef903f46f6ea21f80da44c11d437391a9efb). Snapshot Web ghim Backend `dev@febb4d7` và khớp từng byte với OpenAPI trên Backend `main@bf38ef9`. [Mốc nguồn và checksum](../../tests/contracts/backend-source.json)

| Luồng | Điểm đối chiếu |
| --- | --- |
| Danh bạ Agent | Bộ đọc chấp nhận `userId` và `fullName` tùy chọn theo dữ liệu trả về từ `GET /api/users?role=Agent` |
| Nhận và hủy phân công | Agent và Admin nhận phiếu theo trạng thái và người phụ trách. Giao diện chỉ cho hủy phân công ở trạng thái `Assigned` |
| Revision | `update` và `assign` gửi `expectedRevision` trong body. Các lệnh vòng đời và hủy phân công gửi qua query. Khi nhận `409`, giao diện cho tải lại phiếu |
| Hàng đợi | Giao diện hỗ trợ lọc và sắp xếp theo độ ưu tiên qua `priority` và `sortByPriority` |
| Knowledge và AI | Knowledge đã có giao diện đọc và quản trị theo quyền. Phạm vi Knowledge cần quyết định riêng. Luồng AI xử lý và lưu quyết định gợi ý từ đầu đến cuối thuộc giai đoạn sau |

Nghiệm thu theo phiên bản Backend thực tế với tài khoản Requester, Agent và Admin. Kiểm tra phân công, nhận phiếu, ghi chú nội bộ và vòng đời tệp trên môi trường tích hợp. [Bộ đọc phản hồi](../../src/features/tickets/api/ticketCoreContract.ts) · [Điều kiện hiển thị thao tác](../../src/features/tickets/model/ticketPermissions.ts) · [Bản đồ truy cập Kho tri thức](knowledge-ui-access-map.md)

## Mốc đối chiếu 03/11/2026

Phạm vi là working tree của đợt W2–W3 sau hợp nhất backend tại `659289c3a1cf8e4b9da86a15ea890ee59bcc3e6d`, cộng thay đổi `UploadUrlResult.formData`. Backend dùng thống nhất AttachmentUploadGrant, giữ confirm idempotent và nhận grant PUT cũ còn hạn; đường dẫn/payload frontend không thay đổi qua bước hợp nhất. Nguồn và checksum tại [backend-source.json](../../tests/contracts/backend-source.json), bản OpenAPI tại [backend-openapi.json](../../tests/contracts/backend-openapi.json). SHA nền chưa phải SHA của thay đổi chưa commit. Các phần tiếng Anh bên dưới giữ mốc lịch sử cũ để truy vết.

| Luồng | Hành vi hiện tại |
| --- | --- |
| DTO | Đọc requesterId, assignedToId/At, updatedAt, revision, priority, impact, urgency khi backend cung cấp; dữ liệu thiếu không được thay bằng số revision giả |
| Danh sách Agent | `GET /users?role=Agent`, chọn người phụ trách và dùng ID backend trả |
| Ghi trạng thái/phân công | Revision bắt buộc ở frontend; assign gửi body expectedRevision, các lệnh còn lại gửi query; 409 giữ input và cho tải lại, không retry ghi tự động |
| Attachment | Xin URL → POST multipart khi có formData (tương thích PUT nếu không có) → confirm → danh sách từ `GET /attachments` |
| Confirm lỗi | Giữ yêu cầu chờ và cho xác nhận lại, không upload lại binary, không báo hoàn tất trước confirm |
| Phiên/ticket | Query key gồm phiên và ticket; kết quả từ phiên cũ bị bỏ, các panel có state được remount khi đổi ticket |
| AI | UI vẫn ở trạng thái chưa nối backend; HTTP adapter backend vừa có chưa cung cấp endpoint analysis/review |

Kiểm tra contract: `npm run contract:check`. Sinh lại kiểu sau review: `npm run contract:generate`. Kiểm tra với đúng checkout backend: `node tools/backend-contract.mjs --backend-file ../ai-it-service-desk/contracts/backend/openapi-baseline.json`. CI kiểm tra checksum và kiểu sinh; kiểm tra xuyên repo cần cung cấp đúng checkout tương ứng. Không tự lấy nhánh di động rồi gán là contract đã duyệt.

Các trường DTO được bổ sung vẫn optional để nhận diện backend cũ. Khi thiếu revision, frontend khóa lệnh trạng thái/phân công. Backend đang giữ ExpectedRevision tùy chọn cho caller cũ; việc bắt buộc phía server còn cần lộ trình tương thích.

OpenAPI giữ một số chuỗi nullable do metadata C#; runtime reader vẫn yêu cầu các trường bắt buộc dùng để hiển thị hợp lệ. Kiểu trong `backend.generated.ts` do công cụ sinh; các kiểu trong feature và kiểm tra runtime được viết tay. Browser test mock HTTP chứng minh luồng trình duyệt, còn nghiệm thu backend/storage thật phải chạy riêng.

## Historical baseline before hardening

This is a pinned compatibility baseline, **not a claim about the latest backend**.
Source backend commit: `f6a0adae01bd642753f02d2beae10abff6f410e3`, preserved in this repository's Git history.
Frontend starting commit: `e6186246e7d01c4dab699eae121a7fda1a5314df`.

## Implemented endpoints

All paths below are relative to the build-time API base URL (`/api` by default).

| Method/path | Request | Success response | Authentication |
| --- | --- | --- | --- |
| POST /auth/login | email, password | token, user | Anonymous |
| POST /auth/register | email, password, fullName | token, user | Anonymous |
| GET /auth/me | None | userId, email, nullable fullName, roles | Session |
| GET /tickets/me | page, pageSize query | items, page, pageSize, totalCount | All three roles; own tickets |
| GET /tickets/{id} | GUID path | TicketDto | All three roles; server enforces visibility |
| POST /tickets | title, description, categoryId | Full TicketDto, status Submitted | All three roles |

TicketDto contains id, ticketNumber, title, description, categoryId, numeric status,
createdAt and optional/nullable requesterDepartmentId; since backend dev `007a258` it also
carries `revision` (see below). The UI does not invent priority, assignment or resolution
data, and never makes up a revision. DTOs already suit the current UI; there is no identity
mapper. Runtime readers validate required response fields.

Source files at the pinned SHA:
- `src/backend/ServiceDesk.Api/Endpoints/{AuthEndpoints,TicketEndpoints}.cs`
- `src/backend/ServiceDesk.Application/Identity/Models/{LoginRequest,UserInfo}.cs`
- `src/backend/ServiceDesk.Application/Ticketing/{Commands/CreateTicketCommand,Dtos/TicketDto}.cs`
- `src/backend/ServiceDesk.Domain/{Identity/RoleNames,Ticketing/Ticket,Ticketing/TicketStatus}.cs`
- `src/backend/ServiceDesk.Api/Program.cs` for policy role unions.

`tests/contracts/ticket-status.json` pins numeric enum values. Auth compile contracts and
MSW response fixtures are handwritten checks against this baseline, not generated OpenAPI.
Keep the source SHA with any coordinated contract update. An approved, versioned OpenAPI
can replace this mechanism later; do not silently switch to another document's wire shape.

## Sprint 2 ticket collaboration endpoints

Pinned to backend `dev` commit `8fe5c43a6832dd22908d8162b94fab6e3bee4735` (PR #31, 2026-10-28),
source `src/backend/ServiceDesk.Api/Endpoints/TicketEndpoints.cs` and the matching
`ServiceDesk.Application/Ticketing/*UseCase.cs`. Used by TC-291, TC-297, TC-302, TC-306 and TC-310.

| Method/path | Request | Success response | Who may call (use case check) |
| --- | --- | --- | --- |
| GET /tickets/queue | page, pageSize (1–100), optional status, category, scope (`unassigned`/`my`) | items, page, pageSize, totalCount; newest first | Agent or Admin |
| POST /tickets/{id}/assign | agentId (GUID) | TicketDto | Agent or Admin; not Closed/Cancelled; Submitted → Assigned |
| POST /tickets/{id}/unassign | None | TicketDto | Agent or Admin; not Closed/Cancelled; Assigned → Submitted |
| POST /tickets/{id}/claim | None | TicketDto | Agent role only; Submitted/Assigned → InProgress |
| POST /tickets/{id}/resolve | None | TicketDto | Agent or Admin; InProgress → Resolved |
| POST /tickets/{id}/close | None | TicketDto | Owner or Admin; Resolved → Closed |
| POST /tickets/{id}/reopen | None | TicketDto | Owner or Admin; Resolved → InProgress |
| POST /tickets/{id}/cancel | None | TicketDto | Owner or Admin; Submitted → Cancelled |
| GET /tickets/{id}/timeline | None | TimelineItemDto[] | All three roles; internal notes only for Agent/Admin |
| POST /tickets/{id}/comments | content (2–4000 chars) | TimelineItemDto, 201 | All three roles |
| POST /tickets/{id}/internal-notes | content (2–4000 chars) | TimelineItemDto, 201 | Agent or Admin |
| POST /tickets/{id}/attachments/upload-url | fileName, fileSizeBytes, contentType | uploadUrl, storageKey, expirySeconds | All three roles; PDF/PNG/JPG/DOCX/TXT/ZIP, ≤ 10 MB |
| GET /tickets/{id}/attachments/download-url | storageKey query | downloadUrl | All three roles |

TimelineItemDto contains id, ticketId, authorId, authorName, authorRole, content, isInternal
and createdAt. Presigned URLs must be absolute http(s); uploads go straight to storage with
a separate HTTP client so the API bearer token is never sent there.

### Revision and attachment metadata

Pinned to backend `dev` commit `007a2589086970157a99f51d7792b9a418ed0487` (2026-11-03), same
source files plus `ServiceDesk.Application/Ticketing/{Contracts/AttachmentContracts,ConfirmAttachmentUpload/*,GetTicketAttachments/*}.cs`
and `ServiceDesk.Infrastructure/Storage/MinioObjectStorageService.cs`. This changes the rows above:

| Method/path | Request | Success response | Notes |
| --- | --- | --- | --- |
| Every TicketDto response | — | adds `revision` (non-negative integer) | Required by the reader; a ticket without it is an invalid response |
| POST /tickets/{id}/assign | agentId, expectedRevision (body) | TicketDto | Stale revision → 409 |
| POST /tickets/{id}/{unassign,claim,resolve,close,reopen,cancel} | `expectedRevision` query, no body | TicketDto | Stale revision → 409 |
| POST /tickets/{id}/attachments/upload-url | unchanged | adds nullable `formData` (string map) | Present: multipart POST of every field, then `file`. Absent/null: raw PUT |
| POST /tickets/{id}/attachments/confirm | fileName, fileSizeBytes, contentType, storageKey (as sent to upload-url) | TicketAttachmentDto, 201 | Required: without it the file is not attached to the ticket |
| GET /tickets/{id}/attachments | None | TicketAttachmentDto[], newest first | All three roles, same ticket scope as detail |

TicketAttachmentDto contains id, ticketId, fileName, fileSizeBytes, contentType, storageKey
(the confirmed, ticket-owned key used for download-url), uploadedBy and createdAt.

Status and assignment commands send the revision of the ticket on screen. A 409 shows
"ticket was changed by someone else" with a reload button; reloading clears that error, and the
write is never retried. The backend's revision is the PostgreSQL `xmin`. An upload is done only
after confirm succeeds; the list is then refreshed from the server.

### Priority, agent directory and ended tickets

Pinned to backend `dev` commit `f82f0b2` (PR #38, `fix/sprint2-backend-review`, 2026-11-04),
source `ServiceDesk.Api/Endpoints/{AuthEndpoints,TicketEndpoints}.cs`,
`ServiceDesk.Application/Identity/GetUsersByRole/*`, `ServiceDesk.Application/Ticketing/*UseCase.cs`
and `ServiceDesk.Infrastructure/Ticketing/PostgresTicketQueries.cs`. This changes the rows above:

| Method/path | Request | Success response | Notes |
| --- | --- | --- | --- |
| Every TicketDto response | — | nullable `priority`: `P1`–`P4` | Computed by the backend (impact × urgency); any other value is an invalid response |
| GET /tickets/queue | adds optional `priority` (`P1`–`P4`) and `sortByPriority` (bool) | unchanged | Sorted P1 → P4, then newest; unknown priority → 400 |
| GET /users | `role=Agent` (Agent or Admin only) | `{ userId, fullName }[]`, no email | 403 for a requester; `fullName` may be null |
| Every status and assignment command | `expectedRevision` now required | unchanged | Missing or 0 → 400 |
| POST /tickets/{id}/claim | unchanged | unchanged | An Assigned ticket held by another agent → 403, unless Admin |
| POST /tickets/{id}/unassign | unchanged | unchanged | Only an Assigned ticket |
| POST /tickets/{id}/comments, attachments/upload-url, attachments/confirm | unchanged | unchanged | Closed or Cancelled ticket → 400. Internal notes and downloads are still accepted |
| POST /auth/register | unchanged | unchanged | `fullName` is now stored, so it comes back from login and `/auth/me` |
| POST /tickets | optional `Idempotency-Key` header | unchanged | Same key and content within 10 minutes returns the ticket already created; same key, other content → 409 |
| POST /tickets/{id}/update | title, description, categoryId, expectedRevision (body) | TicketDto | Owner or Admin; only Submitted (else 400); same field rules as create; stale revision → 409 |

Rejected lifecycle transitions return 400, permission failures 403 and out-of-scope
tickets 404. The UI explains each case and offers a reload for 400/409; it never retries a write.

How the UI follows backend `007a258` (TicketDto also carries `requesterId` and nullable
`assignedToId`, both required by the reader):
- Close/reopen/cancel are shown to the ticket's requester (`requesterId` = the signed-in user,
  whatever their role) and to Admin, as the use cases allow.
- Claim and self-assign are shown to Agent and Admin. Claim is offered on Submitted tickets and
  on Assigned tickets held by the viewer; an Admin may also claim one held by someone else.
- "Phụ trách" reads `assignedToId`: none → "Chưa phân công", the signed-in user → "Bạn",
  anyone else → their name from `GET /api/users?role=Agent` (staff only), or "Đã phân công"
  if they are not listed. An agent without a name is shown with the start of their id.
- Staff can assign any ticket that has not ended to an agent picked by name from that list.
- Unassign is offered only on Assigned tickets, as the backend requires.
- On a Closed or Cancelled ticket the requester screen takes no reply and no new file; the
  workspace keeps internal notes only. Existing files stay downloadable.
- Creating a ticket sends an `Idempotency-Key`: the same key while the content is unchanged (so
  resending after a failure or a lost response cannot create a duplicate), a new one once the
  content changes or a ticket was created.
- Login answers a bare 401 for a wrong password and for an account locked after 5 failures (15
  minutes), so the login page says both in one message.
- "Sửa yêu cầu" is offered to the requester on their screen and to Admin on the workspace while
  the ticket is Submitted. The dialog opens on the ticket as loaded and saves with its revision;
  on 400/409 it keeps the typed changes and offers a reload.
- Files can be chosen on the create screen (US-062), checked against the upload limits as they
  are picked. Upload needs a ticket id, so the ticket is created first and each file then goes
  through upload-url → storage → confirm. A failed file does not undo the ticket: its page names
  the files to attach again.
- Queue scopes filter on the assignee and leave out Closed/Cancelled; the tab descriptions say so.
- Status and assignment changes appear in the timeline as `authorRole: "System"` entries,
  shown as "Hệ thống". `authorName` of people is the account's user name, today its email.
- Priority is shown in the queue and the workspace sidebar ("Chưa có" when null). The queue
  filters by it and can sort highest priority first; both are kept in the URL
  (`priority=P1`, `sort=priority`). New tickets get the default P3.
- The historical TC-294 team-membership policy is not implemented.

## Screens and roles

Product source: PRD v1.1 and Implementation Specification v1.2 (baseline 28/08/2026), mapped onto
what backend `007a258` implements. Every screen shows one perspective, whatever roles the viewer has.

| Screen | Who | What it offers |
| --- | --- | --- |
| `/` Tổng quan | Requester-only accounts (Agent/Admin are sent to `/agent-workspace`, PRD J-02) | Own tickets from `GET /tickets/me` (up to 100, counted by status); empty/loading/error states, never sample data; knowledge base locked |
| `/tickets/new`, `/requester-dashboard/tickets` | Every role (Agent and Admin may raise a request too, owner's decision 2026-11-13) | Create (with files, attached once the ticket exists) and list own tickets (PR-01, US-062) |
| `/requester-dashboard/tickets/:id` | Every role, as the ticket's requester (US-021) | Owner commands only (edit/cancel while Submitted, close/reopen when Resolved, when `requesterId` is the viewer), public timeline and public comments, attachments. No internal notes, internal composer, claim or resolve, even for staff viewing their own request. Staff opening someone else's ticket here are sent to `/agent-workspace/tickets/:id` |
| `/agent-workspace`, `/agent-workspace/tickets/:id` | Agent, Admin | Queue, assignment, claim, resolve, public comment and internal note (UX-05); Admin may also close/reopen/cancel, as the backend allows |
| `/admin-panel` | Admin | Lists users and changes their roles: `GET /users`, `PUT /users/{id}/roles` |

The menu follows the same split (Requester: Tổng quan, Tạo yêu cầu, Yêu cầu của tôi, Kho tri thức; staff: Hàng
đợi xử lý, Kho tri thức, Tạo yêu cầu, plus Quản trị hệ thống for Admin; "Yêu cầu của tôi" is shown to Requesters only) and the sidebar names the
real roles. Signing out returns to a clean login page, so the next account never lands on the
previous one's page; only an expired session returns to where it was. Every tab follows a sign-in,
account switch or sign-out made in another tab.

Required by the PRD/Spec but not implemented by the backend, so not offered in the UI: the Lead
role and team scope (FR-AUTH-05/06; the queue returns every ticket to any staff member), Draft and
Submit as separate steps, Triage, Start, Request information/Resume, a required resolution summary
and reopen reason (FR-TKT-05/06), knowledge base, AI analysis and decisions, attachment delete
(FR-FILE-05). Accounts created before PR #38 have no stored full name, so they are greeted by
email.

## Knowledge Base

Backend dev `1506a5b` (PR #39) adds `/api/knowledge/articles`; `ced117c` (PR #40) fixes gaps G1 and G6. The routes, actions and permissions
the UI will follow, and the gaps against the team contract, are in
[knowledge-ui-access-map.md](knowledge-ui-access-map.md) (TC-332). The Agent/Admin UI (TC-218) is
built against them:
- `/knowledge/manage` (Agent, Admin) lists `GET /knowledge/articles` with status/tag/query filters
  kept in the URL. Since `ced117c` an Agent's list holds Published articles and their own, an Admin's
  every article. A row the user could only open on 404 (what `1506a5b` listed, gap G1) stays locked.
- `/knowledge/manage/new` and `/knowledge/manage/:id/edit` (TC-338) create with `POST /knowledge/articles`
  and save with `PUT /knowledge/articles/{id}/draft`, checked like the Article domain (title ≤ 200,
  content ≥ 10, ≤ 10 tags of ≤ 50, tags lower case without duplicates). The revision is always sent,
  and required since `ced117c` (gap G6; missing or 0 is a 400); it is the one the form opened on, so a background
  refetch cannot turn a save into an overwrite. 409 and 422 offer a reload that keeps the typed text.
  Only the author or an Admin edits, and only a Draft: published articles cannot be versioned (gap G3).
- The editor's "Xem trước" tab (TC-339) renders the Markdown as readers will see it with
  `react-markdown` + `remark-gfm` (tables, task lists, strikethrough). The backend stores content as
  typed, so the preview is the XSS boundary (NFR-SEC-04): React elements only, never innerHTML; raw
  HTML is shown as text (not dropped, so "Nhấn <Enter>" keeps its words); links and images keep only
  http(s), mailto, irc(s), xmpp and relative URLs, so `javascript:`, `data:` and `vbscript:` lose their
  target; links open in a new tab with `rel="noopener noreferrer nofollow"`. `rehype-raw` must not be added.
- Publish and archive (TC-340) are offered on the list rows and, for publish, in the draft editor,
  each after a confirmation: `POST /knowledge/articles/{id}/publish|archive` with `{ expectedRevision }`
  in the body. Author or Admin only, as the use cases do (the contract's Admin-only default, KB-05/06,
  awaits TC-330). The editor holds publishing back while the form has unsaved changes, and ends on
  the article's page. 409/422 explain and offer a reload; status and version come from the returned
  article (version stays 1, gap G3).
- `/knowledge/manage/:id` (TC-341) is the staff view of one article in any status the backend serves
  (`GET /knowledge/articles/{id}`): rendered Markdown, status, tags, dates, and the edit, publish and
  archive actions the user may take. 403 and 404 read the same (UX-04); a failed refresh keeps the
  article on screen with a retry. List → article → editor carry the list's normalized search in router
  state (`{ listSearch }`, accepted only as `?…`), so "back" returns to the same filters. The list tells
  apart an empty base, filters that match nothing, a page past the end and a failed load. Unsaved
  changes ask before the tab closes or reloads (`beforeunload`); moves inside the app are not
  intercepted, since `BrowserRouter` has no navigation blocker.

The reader side (TC-219) is open to every signed-in role, as `GET /knowledge/articles/search` and
`GET /knowledge/articles/{id}` are (RequireRequester admits Requester, Agent and Admin):
- `/knowledge` (TC-342, in the Requester menu) searches `GET /knowledge/articles/search` with
  `status=1` always: an Agent would otherwise also get their own drafts, and a Requester's status is
  ignored by the backend. Keyword (`q` in the URL, `query` to the API: ILIKE on title or content), tag
  and paging live in the URL. Results are cards, newest published first, with a plain-text excerpt
  (never rendered as Markdown), the tags (each narrowing the search) and the publish date. Empty
  states tell apart nothing published, nothing matching (clear the search, or ask for help with a
  request, PRD J-03) and a page past the end; a failed search offers a retry. The requester overview
  hosts a knowledge card (search box, the 3 newest articles) through a slot, so tickets does not
  depend on knowledge.
- `/knowledge/:id` (TC-343) reads `GET /knowledge/articles/{id}` and shows a Published article only:
  title, tags (each opening the search for it), "Phiên bản N · Xuất bản … · Cập nhật …" and the
  Markdown through the same safe renderer as the editor preview (NFR-SEC-04). No author is shown (the
  DTO has no name, G9). A Requester gets 404 for anything else, shown like a missing article (UX-04);
  an unpublished article that is served anyway (staff: their drafts; Admin: archived ones) opens its
  management page instead, and anyone else sees not found. "Back" returns to the results it was
  opened from (`{ resultsSearch }` router state, `?…` only); a reader it did not help goes on to a
  request (PRD J-03).

Semantic search (TC-223) has no backend yet: backend dev `febb4d7` has only a NoOp
`IEmbeddingService` and no search endpoint, and `ai-service` has only ticket classification; the
embedding model, dimension and retrieval contract are still open (ai-service
`docs/backend-alignment.md`). The UI is built against its own `SemanticMatch` shape, onto which the
client of TC-360 will map the endpoint of AISD-S3-07-T03. What the UI needs per hit, for that contract:
- `articleId`, `title`, `tags`, `version` and `publishedAt` of the Published version the passage
  comes from (Spec §8.3: the current published version only; drafts and archived excluded, FR-KB-06);
- `section` (the heading the chunk sits under, or null) and `snippet` (the chunk text,
  `KnowledgeEmbedding.Content`);
- `score`, higher is closer, with its scale stated.
- Still to agree with backend AI: the no-match threshold and the High/Medium/Low cut-offs (the UI
  uses provisional 0.55 / 0.75 on a [0, 1] similarity, `relevancePolicy`), whether the backend drops
  hits below the threshold itself, and Top-K.

TC-361 shows the hits as one card per source article: its closest passage first (section and the
passage as plain text, never rendered as Markdown), the other passages that matched, and the source
line (title, version, publish date, tags). Relevance is "Độ liên quan: Cao/Trung bình/Thấp"; the
model score appears only in the tooltip, as "Điểm mô hình 0.82" with the note that it ranks results
and is not a probability, never as a percentage (Spec §11.3, PRD §8.1).

TC-362 opens each source from its card: the title at the closest passage's section, and every other
passage at its own (`/knowledge/:id` with `{ resultsSearch, section }` router state; a section is
only a string of up to 200 characters, or null for the opening). The reader checks the section
against the article's own headings: found, it scrolls to the heading, marks and focuses it, and says
where the match is ("Tới mục này" scrolls again); gone from the current version, it says so and
shows the whole article; the opening is named as such. Hits below the relevance threshold are never
shown (provisional 0.35, `relevancePolicy.threshold`), so loosely related passages are not offered as
an answer: when some came back but none clears it, and when none came back, the results area has its
own empty state with "Tìm theo từ khóa" (when the page offers it) and "Tạo yêu cầu hỗ trợ" — apart
from the keyword search's empty states and from a failed search.

## Not enabled

AI HTTP endpoints are not used yet: backend dev febb4d7 still exposes no triage result or review
decision endpoint, persists no AIAnalysis/AISuggestion, and its classifier is a NoOp (TC-277
records "dev integration BLOCKED"). The workspace AI slot (`WorkspaceTriagePanel`, injected by
the App) therefore shows the not-enabled state. Review decisions (accept, override with a
required reason, reject) are built against an injected handler and stay locked with a stated
reason until a review endpoint and a ticket revision exist; `reason` has no backend field yet
(`AISuggestion.Override` takes only the final value). Their UI remains
visibly unsupported/disabled. There is no production mock, endpoint probing, guessed `If-Match`,
self-assignment identity or default ticket revision. AI panels remain available as presentation
components with async callbacks for a later reviewed integration. Missing revision, stale and
manual-only suggestions cannot be applied.

Confidence and decision states (TC-367) follow the backend domain at dev `febb4d7`, which still has
no AI endpoint: the band comes from `ConfidencePolicy` (Low < 0.4, High ≥ 0.75), never recomputed
in the UI, and each band gets the reviewer guidance `ConfidenceBand` documents: Low "Cần xem xét
kỹ", Medium "Nên rà soát", High no flag; a missing band (no score, or one the policy rejects) reads
like Low and says the score is missing. The panel counts what needs a careful check and how many
suggestions are decided. Each decision status has an icon and says what it did to the ticket
(applied the AI value; another value chosen instead, the AI value struck through; nothing applied;
expired because the ticket changed, with "phân tích lại"), with the review time when the backend
records one (`ReviewedAt`; Expired has none, `MarkExpired`). `ReviewedBy` is a user id with no name,
so it is not shown. A requester sees only the band and, when it is Low or missing, that a technician
will check the category; never a score. Blocked by AISD-S3-09-T03 (TC-365, held-out evaluation): if
it moves the band thresholds, only the backend policy changes.

## RAG evidence panel (TC-229: TC-384, TC-385, TC-386)

Backend công bố `GET /api/tickets/{id}/rag-suggestions`. Phản hồi hiện tại là `NoEvidence` với
`answer: null` và `citations: []`. `WorkspaceRagPanel` hiển thị trạng thái chưa bật cho Agent/Admin
theo route `workspaceTicket`. Luồng truy xuất chờ nghiệm thu và tích hợp. Khi nối luồng, adapter
ánh xạ HTTP vào các kiểu hiển thị trong `rag.types.ts`.

What the panel already renders (`RagEvidencePanel`, covered by tests):

- Suggestion (TC-384): the suggested reply as plain text, the model name, the confidence band
  (the raw score only in a tooltip, never a percentage; Spec §11.3) and the same review hint as
  triage. It only shows: the agent writes and sends the reply (auto-send is out of scope).
- Evidence (TC-385): every citation with article title, section ("Phần mở đầu" when none),
  passage, version, publication date and model score. The title opens the Published article at
  that section through the existing `{ section }` router state (`publishedSectionLink`), so the
  reader marks and scrolls to the heading. A citation whose id is not an article id has no link
  and says so. Passages are plain text; the App supplies the link and excerpt helpers because
  ai-assistance must not depend on knowledge.
- States (TC-386), worded apart: not enabled; request running (status with skeleton);
  AI unavailable or timed out (warning, fixed text, the provider's message is never shown, retry
  only when the host passes a handler); no evidence (info, "không phải lỗi hệ thống", link to the
  knowledge search). An answer that arrives without a citation is treated as no evidence and its
  text is not shown, so nothing unsourced reads as an answer.

Known gap: the article page's "back" link still goes to the knowledge base, not the ticket, because
a citation carries no `resultsSearch`; the browser's back button returns to the ticket.

The existing create endpoint supports optional Idempotency-Key, but this refactor preserves
the existing request behavior and disables automatic write retries. Create is not advertised
as retry-safe. A future idempotency change needs stable per-intent keys and dedicated tests.

## Architecture and validation

Read the root AGENTS.md for ownership and agent workflow. App bootstrap injects HTTP config
and Auth callbacks; Shared never imports App or accesses session storage. Query keys include a
monotonic session version, never the token. Session transitions cancel and clear private queries.
Writes to an existing ticket go through `useTicketWrite` (never retried, mutation key
`['tickets', version, 'write', ticketId, change, action]`; while any `state` write for a ticket
is pending, every status and assignment control for it is disabled; a 404 reloads the ticket so
the workspace shows not-found instead of stale data) and invalidate per `ticketInvalidation` in
`api/ticketQueries.ts`: a status or assignment change refreshes the ticket, its timeline, the
requester list and the agent queue; public feedback refreshes these same reads because it can resume a pending ticket and change SLA data. An internal note refreshes only the timeline;
a confirmed upload refreshes only the attachment list; a new ticket refreshes the two lists.
A 403/404 on a ticket, timeline or attachment read hides the cached copy on both the requester
detail page and the agent workspace.

### Phụ thuộc giữa các feature

| Feature | Phụ thuộc trực tiếp | Mục đích |
| --- | --- | --- |
| auth | Không | Phiên, mật khẩu, vai trò hiện tại |
| users | auth | Danh bạ theo phiên, phòng ban, cấp vai trò |
| support-teams | auth, users | Kiểm tra phiên và chọn thành viên từ danh bạ |
| tickets | auth, users, support-teams | Phân quyền, tên nhân sự và phòng ban, chọn đội xử lý |
| knowledge | auth | Quyền đọc và biên tập |
| ai-assistance | tickets | Dùng kiểu và danh mục phiếu qua cổng công khai |

Các feature chỉ dùng nhau qua `index.ts` ở gốc. App ghép panel AI vào màn hình phiếu tại `src/app/compositions/`.
Danh bạ Agent và Admin dùng chung truy vấn theo vai trò và phiên với màn hình quản trị. Khi đổi vai trò, hook vô hiệu hóa các truy vấn có tiền tố `['auth', 'users']`. Dữ liệu nhóm vẫn phân tách theo phiên và truy vấn chi tiết dùng chung tiền tố với danh sách.

`npm run lint` kiểm tra phụ thuộc tĩnh, động, kiểu, re-export và chu trình. Trong `src/`, mỗi thư mục được chứa tối đa 8 tệp nguồn JS/TS trực tiếp (kể cả JSX/TSX), bỏ qua test, khai báo kiểu và `index.ts`. Mốc 300 dòng cho TypeScript chỉ phát cảnh báo. Bộ kiểm thử kiến trúc ở `tests/architecture/dependencies.test.ts`.
`model/` giữ kiểu, quyết định nghiệp vụ và biến đổi dữ liệu thuần. `lib/` giữ bộ định dạng, ánh xạ lỗi, xây dựng URL và thao tác trình duyệt. Dữ liệu kiểm thử mới dùng các hàm tạo độc lập trong `tests/builders/`.

Vitest/MSW integration and Playwright/HTTP-fixture browser smoke tests do not prove a live
backend integration. Run backend acceptance separately against an explicitly selected version.

## Đồng bộ củng cố production ngày 28/11/2026

> **Ghi chú cập nhật (06/12/2026):** Mục dưới đây giữ lại lịch sử mốc 28/11/2026. Hiện tại Web `dev`/`main` đã nối 3 route `/triage`, `/ai-analyze`, `/triage/decision` và bật panel AI triage cho Agent/Admin (xem mục đầu tệp).

Snapshot OpenAPI và kiểu sinh đã đối chiếu với backend `Refactor-2`, commit cục bộ `afc0e965bae73111c72d9946336078e8923742b5` (chưa push); checksum và trạng thái nguồn nằm trong `tests/contracts/backend-source.json`. GET `/api/tickets/{id}/triage` công bố hai hình chiếu bằng `anyOf`. Hình chiếu Agent thêm `analysisId`, `analyzedTicketRevision`, `isStale`, `decisionStatus`. Accept/Reject phải gửi `analysisId` đã hiển thị, không tự chọn analysis mới nhất; Accept/Override gửi `expectedRevision` của phiếu. Quyết định có thể trả 409 hoặc 503 kèm `Retry-After`.

Panel AI tại `WorkspaceAiPanels` vẫn tắt. Adapter và component cũ đang theo quyết định từng suggestion và các route dự kiến `/ai-analysis`, `/ai/suggestions/...`; chúng **chưa tương thích** với quyết định toàn analysis của backend. Đồng bộ snapshot không xác nhận UI đã nối đầu cuối. G7-02 cần thay adapter/luồng duyệt bằng ba route backend thực tế (`/triage`, `/ai-analyze`, `/triage/decision`), kiểm tra runtime, revision, quyền và lỗi trước khi bật capability. Không thay đổi thiết kế LandingPage hay thiết lập test đang dở của người dùng trong đợt này.

Đợt đồng bộ cũng sửa metadata nullable/allOf của tham chiếu OpenAPI và bộ sinh kiểu: `sla` có thể là null đúng với API. Fixture typecheck hiện có được giữ nguyên. Các thay đổi này mô tả đúng dữ liệu đang có, không thêm thao tác nghiệp vụ.

## C01 — Quản trị vai trò

Chỉ Admin dùng `GET /api/admin/users?page=1&pageSize=20` (tối đa 100). Bộ lọc `role` tùy chọn không làm mất các vai trò khác của tài khoản. Mỗi dòng có userId, fullName, roles và version. Danh bạ `GET /api/users` chỉ dùng để tra cứu Agent hoặc Admin.

`PUT /api/users/{id}/roles` nhận toàn bộ roles và expectedVersion từ lúc mở form. Thiếu version trả 400, phiên bản cũ trả 409, phải tải lại trước khi sửa. Không ghi khi quyền không đổi. Nâng cấp hai phía cùng đợt, tạm đóng chỉnh sửa khi client chưa tương thích.

## Kiểm chứng hợp đồng C07

Bản chụp gồm 73 thao tác. Ba phản hồi 204 không có nội dung. Phiên đăng nhập bắt buộc có token và user, còn refreshToken có thể null khi đăng ký.
Dữ liệu synthetic.json được xuất từ SyntheticWireExampleMatchesHttpSerializer bằng cấu hình HTTP của API. Khi cập nhật, soát cả OpenAPI và dữ liệu mẫu trước khi đồng bộ sang tests/contracts của frontend.
Phiếu dùng mã danh mục dạng chuỗi và thời gian tạo theo ISO 8601. assignedToId có thể null nhưng phải có mặt. sla có thể null hoặc vắng mặt. Giá trị số của enum AI được ghim theo tên trong dữ liệu mẫu.

## Lỗi HTTP công khai

ApiErrorFilter, giới hạn tần suất, lỗi trạng thái Knowledge và trang lỗi HTTP cung cấp status, code dạng http_409, title và traceId theo yêu cầu. Trường error cũ vẫn được giữ khi có. Các API cũ có thể trả errors dạng danh sách hoặc theo tên trường, hoặc trả nội dung rỗng.
Frontend dùng thông báo theo mã HTTP, không hiển thị trực tiếp title hay exception. Retry-After có thể là số giây hoặc ngày HTTP. Khi có thời hạn hợp lệ, frontend báo thời gian chờ và không tự thử lại truy vấn. Mutation không tự thử lại theo chính sách React Query.

## Nguồn dữ liệu khi ghi phiếu

Hook giữ ticketId trong đường dẫn. Form sửa giữ revision khi mở, kể cả khi bộ nhớ đệm được làm mới.

| Thao tác | Vị trí expectedRevision |
|---|---|
| update, assign, pending, transfer | JSON body |
| claim, unassign, resolve, resume, close, reopen, cancel | Query string |
| comments, internal-notes | Không dùng revision |

## Vòng đời phân tích AI

App truyền phiên cho form gợi ý. Khóa truy vấn nháp chỉ giữ phiên, mã form và lần sửa, không chứa tiêu đề hoặc mô tả. Kết quả mới trong 10 giây và được thu hồi khi không còn nơi sử dụng. Đổi phiên tạo lại panel. Điều kiện phân loại nháp vẫn cho phép nội dung ngắn hơn yêu cầu tạo phiếu.
Phân tích phiếu gắn với phiên, mã phiếu và revision. Sửa tiêu đề, mô tả hoặc danh mục làm tăng revision và yêu cầu đọc lại trạng thái từ API. Các thay đổi khác tăng revision cũng có thể phát sinh lần đọc này.

## Gửi lại bình luận và ghi chú

Hai endpoint comments và internal-notes nhận Idempotency-Key dạng UUID. Trong 10 phút, cùng người gửi, phiếu, loại thao tác và khóa sẽ nhận lại kết quả 201 nếu nội dung sau Trim trùng nhau, hoặc 409 khi nội dung khác. Quyền được kiểm tra trước khi phát lại. Thiếu khóa thì áp dụng quy tắc cũ trong 30 giây.
Khóa chỉ tồn tại trong form cho đến khi sửa nội dung hoặc gửi thành công. Khi mất mạng hãy thử lại trên cùng form. Sau 10 phút, tải lại trang hoặc đổi phiên có thể tạo thao tác mới. Triển khai schema trước API và frontend. Khi quay lại ứng dụng cũ, giữ bảng conversation_receipts. Bản ghi hết hạn được xóa khi có thao tác dùng khóa tiếp theo trên phiếu. Hạ migration sẽ mất khả năng phát lại nhưng giữ bình luận.

## Tải mã theo trang

Auth, Ticket và Knowledge xuất các trang React.lazy từ pages/lazyPages.ts qua public index. Component và hook dùng chung vẫn được import trực tiếp qua public index. AppRouter dùng Suspense để hiển thị trạng thái chờ. Vite giữ nhóm React riêng và tự tách Ant Design theo đồ thị import.
Đo bằng bản build có manifest và Chromium context mới cho từng route. So với trước, lượng JavaScript giải nén giảm 34,0% ở Landing, 34,9% ở Login, 19,2% ở danh sách phiếu và 25,6% ở chi tiết phiếu. Chi tiết phiếu tải 16 tệp JS thay vì 5. Các phép đo trên localhost không dự báo LCP của mạng triển khai.

### Phiên web dùng cookie HttpOnly

Gửi `X-Web-Session: 1` cho login, register, refresh và revoke. Dùng HTTPS và cùng site với API, ưu tiên `/api` cùng origin. CORS phải cho phép origin cụ thể và credentials. Cài backend hỗ trợ chế độ web trước khi cập nhật SPA. Người dùng phiên cũ đăng nhập lại.

Trong chế độ này hai trường token và refreshToken là mã đối chiếu CSRF dạng `web-…`. Chúng không phải JWT hay refresh token thực. Ghi cả cặp trong sd.session (v=1, id, token, refreshToken) bằng một lần ghi. Khi nâng cấp, chuyển cặp hợp lệ từ sd.accessProof và sd.refreshProof một lần rồi bỏ khóa cũ để các tab đồng bộ. Access token và refresh token do trình duyệt quản lý trong cookie Secure, HttpOnly, SameSite=Strict. API đòi hỏi đúng cặp cookie và mã. Không ghi thông tin phiên vào log. Khi đăng xuất xóa mã ngay và yêu cầu server thu hồi, xóa cookie. Nếu mất mạng, không thể bảo đảm việc thu hồi phía server.

Nếu không thể lấy khóa Web Locks hoặc lease dự phòng IndexedDB, dừng refresh và yêu cầu đăng nhập lại. Không chuyển cơ chế giữa chừng khi lỗi mạng trong callback.

CI tải hai tệp từ đúng commit backend ở tests/contracts/backend-source.json. Khi phát hành phải đối chiếu pin với commit của cặp phát hành và cập nhật nếu đổi hợp đồng. Push commit BE trước FE. Kho riêng cần BACKEND_CONTRACT_READ_TOKEN chỉ có Contents read trên kho BE. Thiếu quyền hoặc SHA chưa tồn tại làm job thất bại. Không cấp token cho PR không tin cậy. Kiểm cục bộ bằng npm run contract:check -- --backend-file ../ai-it-service-desk/contracts/backend/openapi-baseline.json.
