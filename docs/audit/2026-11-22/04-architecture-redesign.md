# GIAI ĐOẠN 4: PHÂN TÍCH NGUYÊN NHÂN GỐC & THIẾT KẾ LẠI HỆ THỐNG (ROOT-CAUSE & TO-BE DESIGN)

**Dự án**: `ai-it-service-desk-web`  
**Ngày kiểm toán**: 22/11/2026  
**Thư mục báo cáo**: `docs/audit/2026-11-22/`  

---

## 1. Danh sách Điểm mạnh cần Bảo tồn (Preserve List)

Trước khi đề xuất bất kỳ thay đổi nào, kiểm toán xác nhận **5 quyết định kiến trúc xuất sắc** đang vận hành rất tốt và **tuyệt đối không được làm hỏng**:

1. **Công cụ Ép ranh giới Tự động (`tools/architecture.mjs`)**: Cơ chế phân tích AST của TypeScript để chặn đứng các lỗi deep import, circular dependency và cấm gọi I/O trong tầng `model/`. Đây là "vũ khí" bảo vệ kiến trúc mạnh nhất của dự án.
2. **Khóa Lạc quan với Revision (`useTicketWrite.ts`)**: Mọi thao tác đổi trạng thái phiếu đều gắn chặt với số `expectedRevision` (PostgreSQL `xmin`), ngăn chặn triệt để tình trạng hai nhân viên cùng ghi đè dữ liệu lên nhau.
3. **Phân vùng Dữ liệu Cache theo Phiên (`Session Versioning`)**: Gắn `sessionVersion` vào mọi Query Key giúp cô lập hoàn toàn dữ liệu giữa các tài khoản và tự động giải phóng bộ nhớ khi đăng xuất.
4. **Cô lập Token khi Upload Tệp (`uploadClient.ts`)**: Tách riêng instance `storageClient` để đảm bảo Bearer Token của API nội bộ không bao giờ bị rò rỉ sang dịch vụ lưu trữ đám mây của bên thứ ba (R2/S3).
5. **Cơ chế Khử XSS trong Kho tri thức (`react-markdown` + `remark-gfm`)**: Không dùng `rehype-raw`, sanitize chặt chẽ giao thức URL, render an toàn 100% tài liệu Markdown từ người dùng.

---

## 2. Các Phát hiện Kỹ thuật (`ARCH-xx`, `PERF-xx`, `REL-xx`)

### 2.1. Kiến trúc & Ranh giới Module (`ARCH-xx`)
- **ARCH-01 (`High` - `[CONFIRMED]` - `uploadClient.ts:27-38`)**: Duy trì song song 2 nhánh xử lý upload: `POST multipart` (cho MinIO policy cũ) và `PUT` (cho R2). Việc này làm tăng gấp đôi diện tích kiểm thử, gây phức tạp cho việc chuẩn hóa `requiredHeaders` theo ADR-017.
- **ARCH-02 (`Medium` - `[CONFIRMED]` - `apiClient.ts:54`)**: Khi token được refresh, `sessionVersion` bị nhảy số, kích hoạt sự kiện hủy (`cancelQueries`) và xóa sạch (`queryClient.clear()`) toàn bộ cache trong RAM, gây hiện tượng nháy màn hình (layout shift) cho người dùng ngay cả khi họ vẫn đang làm việc bình thường.
- **ARCH-03 (`Medium` - `[CONFIRMED]` - `WorkspaceAiPanels.tsx:47`)**: Tầng App sử dụng khe cắm composition để đưa `WorkspaceAiPanels` vào `TicketWorkspacePage`, nhưng panel AI lại gọi mutation độc lập `useSuggestionDecision` thay vì dùng chung transaction pipeline với phiếu cha.

### 2.2. Hiệu năng & Dữ liệu (`PERF-xx`)
- **PERF-01 (`Medium` - `[CONFIRMED]` - `AgentQueueToolbar.tsx:28`)**: Mỗi lần mở không gian xử lý phiếu, giao diện lại gọi `GET /api/users?role=Agent` để lấy toàn bộ danh sách kỹ thuật viên. Khi quy mô lên tới hàng trăm Agent, việc này gây lãng phí băng thông và làm chậm thời gian tải trang.
- **PERF-02 (`Low` - `[CONFIRMED]` - `TicketTimeline.tsx:12`)**: Danh sách dòng thời gian (Timeline) không áp dụng ảo hóa (virtualization) hay memoization. Khi phiếu có trên 100 trao đổi, mỗi lần thêm bình luận mới khiến toàn bộ cây DOM render lại từ đầu.

### 2.3. Độ tin cậy & Vận hành (`REL-xx`)
- **REL-01 (`Critical` - `[CONFIRMED]` - `tests/setup.ts:29`)**: Trên Node.js 26 (`v26.13.0`), `globalThis.localStorage` trả về `undefined` khi không có cờ `--localstorage-file`. Do `tests/setup.ts` gọi `localStorage.clear()` ở hook `afterEach`, toàn bộ 479 unit test bị crash ngay lập tức.
- **REL-02 (`Medium` - `[CONFIRMED]` - `useTicketWrite.ts:42`)**: Khi một thao tác nhận về lỗi `403` hoặc `404` (do phiếu bị chuyển đội hoặc thu hồi quyền), hook chỉ làm mới chi tiết phiếu mà không dọn dẹp các cache trong bảng danh sách hàng đợi (`AgentQueuePage`), dẫn đến việc hàng đợi vẫn hiển thị phiếu ma.
- **REL-03 (`Medium` - `[CONFIRMED]` - `e2e/attachments.spec.ts:1`)**: Bộ kiểm thử E2E Playwright hiện chỉ chạy trên API mock của MSW/Playwright Route, chưa có kịch bản test thực tế với chữ ký và CORS thật của Cloudflare R2 trên môi trường Staging.

---

## 3. Tổng hợp Nguyên nhân Gốc Hệ thống (Root-Cause Clustering — `RC-xx`)

Toàn bộ 17 phát hiện từ Giai đoạn 1 đến Giai đoạn 4 được gom về **8 Nguyên nhân Gốc cốt lõi**:

| RC ID | Nguyên nhân gốc ở tầng thiết kế / quy trình | Các triệu chứng sinh ra (Finding IDs) | Cơ chế lan truyền rủi ro | Đòn bẩy khắc phục ở tầng hệ thống |
| :--- | :--- | :--- | :--- | :--- |
| **RC-01** | **Xung đột Môi trường Runtime & Test Harness** | `REL-01`, `SEC-04` | Node.js 26 thay đổi hành vi global API làm gãy bộ kiểm thử tự động, che lấp các lỗi hồi quy khác. | Polyfill chuẩn hóa môi trường trong `tests/setup.ts`, cập nhật `devDependencies`. |
| **RC-02** | **Chiến lược Quản lý Phiên lưu trữ Token Client-side ngây thơ** | `SEC-01`, `ARCH-02` | Lưu JWT/Refresh token trong `localStorage` mở ra nguy cơ XSS và buộc phải dùng cơ chế versioning làm mất cache khi refresh. | Chuyển sang lưu trữ Access Token trong memory + Refresh Token qua HttpOnly Cookie. |
| **RC-03** | **Thiếu Kiến trúc Điều tiết Lưu lượng Phía Client (Flow Control)** | `SEC-02` | Client không có khái niệm Rate Limiting / Backoff, dẫn đến việc spam request khi gặp lỗi mạng hoặc tải cao. | Xây dựng Interceptor xử lý 429 tập trung kèm cơ chế Retry-After. |
| **RC-04** | **Sự Chậm trễ trong Bàn giao Di chuyển Hạ tầng (MinIO $\to$ R2)** | `SEC-03`, `ARCH-01`, `REL-03` | Duy trì đồng thời 2 chuẩn upload cũ và mới làm tăng độ phức tạp và phát sinh lỗi CORS hết hạn URL. | Hoàn tất dứt điểm kế hoạch ADR-017, gỡ bỏ hoàn toàn nhánh POST Multipart. |
| **RC-05** | **Bất đồng bộ trong Kiến trúc Khóa Lạc quan giữa AI và Phiếu** | `BIZ-01`, `ARCH-03`, `REL-02` | Module AI được tích hợp như một thực thể độc lập, không tham gia vào quy trình quản lý revision của phiếu. | Hợp nhất luồng duyệt AI vào `useTicketWrite` chung một pipeline kiểm soát `xmin`. |
| **RC-06** | **Thiếu Đồng bộ Từ điển Nghiệp vụ Xuyên Repo (Domain Dictionary)** | `BIZ-02`, `BIZ-05` | Tên danh mục và các trường phòng ban bị lệch định nghĩa giữa Domain C# và Frontend TypeScript. | Chuẩn hóa từ điển nghiệp vụ trong file hằng số và cập nhật đồng bộ sang Backend. |
| **RC-07** | **Độ Trễ trong Triển khai Kiến trúc Phân quyền Đội nhóm (ADR-016)** | `BIZ-03` | Backend đã chuyển sang mô hình SupportTeam nhưng Frontend vẫn duy trì giao diện phân công phẳng cũ. | Tái thiết kế màn hình phân công theo Đội và bổ sung màn hình Quản lý Đội nhóm. |
| **RC-08** | **Thiếu Khung Phân trang Chuẩn cho Dữ liệu Quản trị Quy mô Lớn** | `BIZ-04`, `PERF-01` | Các màn hình danh sách Admin/Agent được thiết kế giả định số lượng ít, tải toàn bộ về client. | Bắt buộc áp dụng cơ chế Server-side Pagination & Search cho mọi danh mục người dùng. |

---

## 4. Thiết kế Kiến trúc Mục tiêu (To-Be System Design)

```mermaid
flowchart TD
    subgraph ClientApp["Kiến trúc Web Mục tiêu (To-Be Web Architecture)"]
        subgraph SecurityLayer["Tầng An toàn & Phiên (Token in Memory)"]
            MemStore["In-Memory Token Store (No LocalStorage JWT)"]
            CookieAuth["HttpOnly Refresh Cookie (Auto-handled by Browser)"]
            FlowControl["429 Flow Controller (Retry-After Backoff)"]
        end

        subgraph CorePipeline["Tầng Đường ống Xử lý Phiếu Thống nhất"]
            UnifiedWrite["Unified useTicketWrite Pipeline (Gộp cả Status, Assign và AI Decision)"]
            OptimisticLock["Optimistic Concurrency Engine (Cưỡng chế expectedRevision)"]
        end

        subgraph TeamScopeLayer["Tầng Phân quyền Đội nhóm (ADR-016)"]
            TeamScope["SupportTeam Scope Guard"]
            TeamTransfer["Team Transfer & Dispatching Workflow"]
        end

        subgraph StorageLayer["Tầng Lưu trữ Chuẩn R2 (ADR-017)"]
            R2PutClient["Pure R2 Presigned PUT Client (Loại bỏ hoàn toàn POST Multipart)"]
            R2TokenRenew["Auto Grant Renew on 403 Expired"]
        end
    end

    subgraph BackendZone["Backend .NET 10 + PostgreSQL"]
        ApiGateway["NGINX Gateway (with credentials: true)"]
        SupportTeamDb["SupportTeam Module & Scoped Tickets"]
        R2Bucket["Cloudflare R2 Bucket (with strict CORS)"]
    end

    %% Luồng liên kết
    MemStore <--> FlowControl
    FlowControl --> ApiGateway
    UnifiedWrite --> OptimisticLock
    OptimisticLock --> ApiGateway
    TeamScopeLayer --> ApiGateway
    R2PutClient -->|"Direct PUT with requiredHeaders"| R2Bucket
    R2TokenRenew -->|"Xin lại grant khi URL hết hạn"| ApiGateway
```

---

## 5. So sánh 2 Phương án Nâng cấp & Quyết định có Điều kiện

| Tiêu chí so sánh | Phương án A: Tái cấu trúc Tăng dần (Pragmatic Evolution) | Phương án B: Viết lại Kiến trúc (Structural Redesign / Next.js) |
| :--- | :--- | :--- |
| **1. Thời gian triển khai** | **Nhanh (2–3 tuần)**: Sửa đúng 8 nguyên nhân gốc trên nền React 19 + Vite hiện tại. | **Rất chậm (2–3 tháng)**: Phải xây dựng lại router, styling Ant Design, và hệ thống test. |
| **2. Rủi ro Regression** | **Rất thấp**: Bảo tồn 100% các điểm mạnh và bộ test hiện có. | **Cực cao**: Dễ gây lỗi vỡ ranh giới module và hydration mismatch với Ant Design. |
| **3. Chi phí Hạ tầng** | **Không đổi (0$)**: Vẫn là bản build tĩnh phục vụ qua NGINX. | **Tăng**: Cần chạy Node.js Server container liên tục trong Docker Compose. |
| **4. Khả năng Mở rộng** | Đáp ứng tốt mục tiêu 10.000 users, 100 req/s trong 12 tháng. | Tương đương, nhưng phức tạp hơn trong khâu scaling container. |
| **5. Tương thích ngược** | Tương thích 100% với backend .NET 10 và các OpenAPI contracts hiện hành. | Nguy cơ lệch contract khi chuyển đổi sang Server Actions. |
| **6. Phức tạp Vận hành mới** | Không phát sinh công nghệ mới. | Cần giám sát bộ nhớ tiến trình Node.js SSR và cấu hình CDN phức tạp. |
| **7. Độ khớp Ràng buộc Team**| **Khớp 100%**: Phù hợp hoàn hảo với quy mô team 2–3 lập trình viên. | **Không khả thi**: Quá tải đối với nguồn lực hiện tại. |

### Quyết định Chốt: CHỌN PHƯƠNG ÁN A (Pragmatic Evolution)
- **Lý do**: Tận dụng tối đa nền tảng kiến trúc xuất sắc hiện có, giải quyết triệt để 8 nguyên nhân gốc rễ (`RC-01` đến `RC-08`) mà không gây gián đoạn vận hành.
- **Điều kiện Đảo ngược Quyết định (Reversal Criteria)**:
  *Chỉ xem xét chuyển đổi sang Phương án B khi và chỉ khi: Doanh nghiệp quyết định biến Kho tri thức (`/knowledge`) thành Cổng Hỗ trợ Mở ra toàn cầu cho hàng triệu người dùng vãng lai cần SEO Google (khi đó sẽ tách riêng cổng Help Center bằng Next.js/Astro, giữ nguyên hệ thống Quản trị phiếu SPA).*

<!-- PHASE_COMPLETE -->
