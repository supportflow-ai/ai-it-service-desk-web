# GIAI ĐOẠN 1: MÔ HÌNH HÓA HỆ THỐNG HIỆN TẠI (AS-IS SYSTEM MODELING)

**Dự án**: `ai-it-service-desk-web` (SPA Frontend)  
**Ngày kiểm toán**: 22/11/2026  
**Thư mục báo cáo**: `docs/audit/2026-11-22/`  

---

## 1. Độ phủ kiểm toán & Vùng mù (Coverage Floor & Blind Spots)

Kiểm toán đã rà soát toàn bộ cấu trúc dự án `ai-it-service-desk-web` với tỷ lệ bao phủ theo hợp đồng kiểm toán như sau:

| Thành phần kiến trúc | Phạm vi tệp | Tỷ lệ đọc | Trạng thái / Ghi chú |
| :--- | :--- | :---: | :--- |
| **Cấu hình & Manifest** | `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js` | 100% | Đọc toàn bộ manifest, phát hiện xung đột môi trường Node 26. |
| **Router & Route Guards** | `src/app/router/*`, `src/app/navigation/*`, `src/app/layouts/*` | 100% | Đọc toàn bộ bảng route, ProtectedRoute, logic phân quyền menu. |
| **Tầng Xác thực & Phiên (Auth)** | `src/features/auth/**/*` | 100% | Đọc toàn bộ API, sessionStore, hook, token refresh, trang đăng nhập. |
| **Nghiệp vụ Phiếu (Tickets)** | `src/features/tickets/**/*` | 100% | Đọc toàn bộ DTOs, ticketContract, permissions, useTicketWrite, SLA. |
| **Kho tri thức (Knowledge Base)**| `src/features/knowledge/**/*` | 100% | Đọc toàn bộ luồng soạn bài, Markdown sanitizer, tìm kiếm, xem bài. |
| **Trợ lý AI (AI Assistance)** | `src/features/ai-assistance/**/*` | 100% | Đọc panel phân loại, panel RAG trích dẫn, hook duyệt quyết định. |
| **Hạ tầng mạng dùng chung (Shared)**| `src/shared/api/**/*`, `src/shared/lib/**/*` | 100% | Đọc apiClient, uploadClient, httpError, idempotencyKey. |
| **Hợp đồng OpenAPI & Tools** | `tests/contracts/*`, `tools/*` | 100% | Đối soát 29 schemas OpenAPI, mã nguồn `tools/architecture.mjs`. |
| **UI Components dùng chung** | `src/shared/ui/*` | Mẫu (100%) | Đọc `PageLoader`, `ErrorState`, `EmptyState`. |
| **Vùng mù (Blind Spots)** | Backend C# internal implementation | `[BLIND_SPOT]` | Chỉ đối chiếu qua `tests/contracts/backend-openapi.json` và docs liên repo. Không đọc trực tiếp logic nội tại của DB PostgreSQL hay MinIO server. |

---

## 2. Kiến trúc thực tế & Ranh giới tin cậy (As-Is Architecture & Trust Boundaries)

Hệ thống frontend hoạt động theo mô hình SPA (Single Page Application) tương tác với Gateway NGINX và Object Storage qua sơ đồ ranh giới tin cậy dưới đây:

```mermaid
flowchart TD
    subgraph BrowserContext["Trình duyệt Client (Untrusted Runtime Boundary)"]
        subgraph WebSPA["ai-it-service-desk-web (React 19 + Vite)"]
            Router["AppRouter & ProtectedRoute"]
            Session["sessionStore (localStorage: token, refreshToken)"]
            State["TanStack Query Cache (Session Partitioned)"]
            
            subgraph FeatureModules["Feature Modules (Boundary: index.ts)"]
                AuthMod["features/auth"]
                TktMod["features/tickets"]
                KbMod["features/knowledge"]
                AiMod["features/ai-assistance"]
            end
            
            subgraph SharedCore["shared/api"]
                ApiClient["apiClient (Axios: Bearer JWT + Interceptors)"]
                StorageClient["storageClient (Axios: No Bearer Token)"]
            end
        end
    end

    subgraph TrustBoundaryGateway["Ranh giới Mạng Công khai / Cổng Gateway (NGINX)"]
        Gateway["NGINX Reverse Proxy (:80/:443)"]
    end

    subgraph InternalTrustBoundary["Vùng tin cậy Nội bộ (Protected Backend Zone)"]
        Backend["Backend API (.NET 10 Kestrel :5000)"]
        Postgres[("PostgreSQL 17 + pgvector")]
        AiService["ai-service (FastAPI :8000)"]
    end

    subgraph StorageBoundary["Vùng Dịch vụ Lưu trữ Đối tượng (External Storage)"]
        R2Storage["Cloudflare R2 / MinIO Object Storage (Presigned URL)"]
    end

    %% Luồng tương tác
    WebSPA -->|"1. Static Bundle HTTP GET"| Gateway
    ApiClient -->|"2. /api/* (JSON + Bearer JWT)"| Gateway
    Gateway -->|"/api/proxy"| Backend
    Backend --> Postgres
    Backend -.->|"Hợp đồng AI v1"| AiService

    %% Luồng Upload tệp trực tiếp
    TktMod -->|"3. POST /tickets/{id}/attachments/upload-url"| ApiClient
    ApiClient -->|"4. Nhận presigned URL & grant"| TktMod
    StorageClient -->|"5. PUT/POST nhị phân thẳng (No Auth Header)"| R2Storage
    TktMod -->|"6. POST /tickets/{id}/attachments/confirm"| ApiClient
```

### Ranh giới tin cậy (Trust Boundaries):
1. **Client Browser Boundary (Không tin cậy)**: `sessionStore` lưu JWT và refresh token trong `localStorage`. Web không phải ranh giới bảo mật; mọi thao tác ẩn nút trong UI chỉ để nâng cao UX, Backend bắt buộc thẩm định quyền trên từng request.
2. **Gateway Boundary**: NGINX tiếp nhận traffic, định tuyến `/api` về backend và phục vụ file tĩnh cho web.
3. **Storage Direct Boundary**: Tệp đính kèm không đi qua backend server mà được upload thẳng từ trình duyệt tới Cloudflare R2 / MinIO qua Presigned URL bằng `storageClient` riêng biệt (được cô lập hoàn toàn để không gửi nhầm header `Authorization: Bearer`).

---

## 3. Bản đồ Bất biến & Luồng cốt lõi (Invariants & Core Flows)

### 3.1. Danh mục 7 Bất biến cốt lõi (Core Invariants)

| Mã | Tên Bất biến | Mô tả nghiệp vụ bắt buộc | Tầng đang cưỡng chế |
| :--- | :--- | :--- | :--- |
| **INV-01** | **Toàn vẹn phiên (Session Isolation)** | Đổi tài khoản hoặc đăng xuất trên trình duyệt phải hủy toàn bộ request đang bay và xóa sạch cache dữ liệu riêng tư. | `UI / Hook (AuthProvider.tsx:13, useTicketWrite.ts:27)` |
| **INV-02** | **Chống ghi đè đồng thời (Optimistic Concurrency)** | Mọi thao tác sửa phiếu, đổi trạng thái, phân công bắt buộc phải gửi kèm `expectedRevision`. Không được tự động retry khi gặp xung đột `409`. | `UI / Domain / Backend (useTicketWrite.ts:28, ticketContract.ts)` |
| **INV-03** | **Minh bạch trích dẫn AI (Human-in-the-loop AI)** | AI chỉ đóng vai trò gợi ý, không tự động áp đặt giá trị lên phiếu; mọi câu trả lời mẫu từ RAG phải kèm nguồn trích dẫn bài viết hợp lệ. | `UI / Presentation (WorkspaceTriagePanel.tsx, RagEvidencePanel.tsx)` |
| **INV-04** | **Cô lập Token khi Upload tệp (Storage Token Isolation)** | Request gửi nhị phân tệp tin lên Object Storage (S3/R2/MinIO) tuyệt đối không được mang theo Header `Authorization: Bearer`. | `Shared API (uploadClient.ts:6 - storageClient riêng)` |
| **INV-05** | **Xác thực tệp hai bước (Two-phase Attachment)** | Tệp chỉ được coi là gắn vào phiếu sau khi đã xác nhận (`confirm`) thành công với backend; lỗi upload không làm hủy phiếu đã tạo. | `Feature Tickets (uploadAttachment.ts, CreateTicketPage.tsx)` |
| **INV-06** | **Chống XSS nội dung Markdown (Safe Markdown Rendering)** | Nội dung bài viết tri thức chỉ render các thẻ React an toàn, cấm hoàn toàn `rehype-raw`, chặn các scheme URL nguy hiểm (`javascript:`, `data:`). | `Feature Knowledge (ArticleEditorForm.tsx:285, PublishedArticlePage.tsx)` |
| **INV-07** | **Quyền hạn chế theo trạng thái (Terminal Status Protection)** | Phiếu ở trạng thái `Closed` hoặc `Cancelled` bị khóa toàn bộ thao tác bình luận công khai và tải tệp mới. | `Domain / UI (ticketPermissions.ts:80-92)` |

---

### 3.2. Truy vết End-to-End 3 Luồng cốt lõi

#### Luồng 1: Tạo phiếu kèm tệp đính kèm (Two-phase Creation Flow)
1. **Người dùng** nhập tiêu đề, nội dung, danh mục và chọn danh sách tệp tại `CreateTicketPage.tsx`.
2. Kiểm tra tính hợp lệ cục bộ (Dung lượng tệp $\le 10$ MB, tổng dung lượng $\le 50$ MB, định dạng cho phép).
3. Gửi `POST /api/tickets` kèm Header `Idempotency-Key` (sinh từ `idempotencyKey.ts`).
4. Backend trả về `TicketDto` với trạng thái `Submitted` và `id` mới.
5. Với mỗi tệp đã chọn:
   - Gửi `POST /api/tickets/{id}/attachments/upload-url` lấy `uploadUrl`, `storageKey`.
   - `storageClient` thực hiện `PUT` (hoặc `POST multipart`) trực tiếp lên Storage.
   - Gửi `POST /api/tickets/{id}/attachments/confirm` để lưu metadata vào database.
6. Nếu 1 tệp upload lỗi, phiếu vẫn được tạo thành công, giao diện báo danh sách tệp cần đính kèm lại.

#### Luồng 2: Cập nhật trạng thái phiếu và Kiểm soát đồng thời (Optimistic Lock Write Flow)
1. Kỹ thuật viên nhấn nhận xử lý phiếu (`claim`) tại `TicketWorkspacePage.tsx`.
2. Hook `useTicketWrite` lấy số `revision` hiện tại của phiếu từ Query Cache.
3. Gửi `POST /api/tickets/{id}/claim?expectedRevision=N`.
4. Nếu trạng thái trên server đã bị người khác thay đổi: Backend trả về `HTTP 409 Conflict`.
5. Frontend chặn không retry tự động, hiển thị thông báo xung đột kèm nút "Tải lại dữ liệu mới nhất".

#### Luồng 3: Làm mới Token tự động khi hết hạn (JWT Silent Refresh Flow)
1. Request gửi đi nhận về `HTTP 401 Unauthorized` từ Backend.
2. Interceptor tại `apiClient.ts:62` chặn lỗi, kiểm tra nếu không phải request anonymous và chưa retry:
3. Khởi tạo `refreshPromise` duy nhất để tránh bão request gọi refresh đồng thời (`thundering herd`).
4. Gửi `POST /api/auth/refresh` kèm `refreshToken`.
5. Nếu thành công: Cập nhật token mới vào `sessionStore`, cập nhật header request ban đầu và gửi lại.
6. Nếu thất bại: Gọi `sessionStore.expire()` xóa phiên và điều hướng về trang đăng nhập với thông báo hết hạn.

---

## 4. Điểm gãy đơn lẻ & Độ lệch thực tế (SPOF & Drift Analysis)

### 4.1. Điểm gãy đơn lẻ (Single Points of Failure - SPOF)
1. **SPOF-01: Phụ thuộc vào biến `localStorage` toàn cục (`sessionStore.ts`)**: Mọi hoạt động của hệ thống đều đọc ghi trực tiếp qua `window.localStorage`. Khi chạy trên môi trường Node 26 (thiếu cờ `--localstorage-file`) hoặc khi trình duyệt người dùng chặn 3rd-party storage/cookies, toàn bộ ứng dụng sập ngay từ bước khởi tạo.
2. **SPOF-02: Cơ chế Refresh Token đơn luồng trong RAM (`apiClient.ts:29`)**: Biến `refreshPromise` nằm trong memory của module JavaScript. Khi người dùng mở nhiều tab cùng lúc và đồng loạt hết hạn token, các tab không thể chia sẻ `refreshPromise` mà chỉ đồng bộ qua sự kiện `storage`, dễ dẫn đến race condition khi 1 tab refresh thành công làm vô hiệu hóa refresh token của tab khác nếu backend áp dụng cơ chế *Refresh Token Rotation*.

### 4.2. Danh mục Độ lệch thực tế (Code vs. Docs Drift — `DRIFT-xx`)

| Mã Drift | Tệp liên quan | Tài liệu mô tả | Thực tế trong mã nguồn | Phán quyết |
| :--- | :--- | :--- | :--- | :--- |
| **DRIFT-01** | `docs/product-contract-ui-notes.md:34` | Bảng mô tả ghi: `/admin-panel` chưa có, hiển thị `UnavailablePage`. | Thực tế mã nguồn đã có `AdminUsersPage.tsx` và đã gắn vào router tại `AppRouter.tsx:58`. | Tài liệu ghi chú cũ, chưa cập nhật theo nhánh `dev`. |
| **DRIFT-02** | `src/features/tickets/model/ticketCategories.ts` | Backend Domain quy định `ACCESS` là quyền vào cửa vật lý, `ACC` là tài khoản số. | Web đang hiển thị nhãn `ACCESS` là "Cấp quyền truy cập", dễ gây nhầm lẫn với xin tài khoản. | Độ lệch ngữ nghĩa nghiệp vụ. |
| **DRIFT-03** | `docs/architecture/r2-upload-plan.md` | ADR-017 chốt chuyển đổi toàn bộ sang Cloudflare R2 Presigned PUT. | Mã `uploadClient.ts:27` vẫn duy trì nhánh MinIO multipart POST với `formData`. | Chưa hoàn thành đợt refactor theo kế hoạch R2. |

<!-- PHASE_COMPLETE -->
