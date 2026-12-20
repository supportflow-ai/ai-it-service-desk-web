# AI IT Service Desk Web

## Bắt đầu từ clone sạch

Cần PowerShell 7.4+ và Node 22.12+ và npm. Mỗi lệnh tự cài sạch dependency, nên dùng hai checkout riêng nếu chạy đồng thời. Chờ Vite báo Local tại http://localhost:5173, API cần backend cổng 5000. Test chạy bộ sessionStore. Chạy độc lập từ gốc repo. Lệnh đầu chạy ứng dụng, lệnh sau kiểm thử nhanh. Bộ kiểm thử đầy đủ ở phần dưới.

~~~powershell
pwsh -File local.ps1 dev
pwsh -File local.ps1 test
~~~

[Xem ranh giới 6 feature và quy tắc kiểm tra kiến trúc](docs/architecture/api-baseline.md#phụ-thuộc-giữa-các-feature).

Frontend React 19, TypeScript 5.7, Vite 6 và Ant Design 5 của AI IT Service Desk.

Web cung cấp giao diện Identity và Ticketing. Theo `AI-02`, nghiệm thu phân loại AI có người duyệt cùng hai luồng nền tảng trên một cấu hình ứng viên. Giao diện duyệt AI (`src/features/ai-assistance`) đã nối đủ ba route `GET /tickets/{id}/triage`, `POST /tickets/{id}/ai-analyze` và `POST /tickets/{id}/triage/decision`. Ticket chưa có kết quả phân tích hiện nút "Phân tích bằng AI" (gọi `POST /ai-analyze`, có trạng thái loading và cho thử lại khi lỗi); ticket đã có kết quả cũ bị đánh dấu `isStale` hiện nút "Phân tích lại" như trước. Cả hai đều chỉ gợi ý — không tự áp dụng phân loại hay đổi trạng thái ticket, kỹ thuật viên luôn phải xác nhận qua `triage/decision`. Bộ checkout liên kho có phạm vi và tiêu chí nghiệm thu trong `supportflow-ai-infra/docs/project/mvp.md`.

## Tài liệu tích hợp

Rà ngày 21/11/2026 tại Web `dev@89eabc4` và Backend `dev@3640c33`.

- Đối chiếu [quyền hiện hành](docs/architecture/api-baseline.md#quyền-hiện-hành), [snapshot đã ghim](tests/contracts/backend-source.json) và [điểm cần sửa trên giao diện](docs/product-contract-ui-notes.md).
- Khi chuẩn bị ứng viên R2, dùng [đối chiếu tải tệp](docs/architecture/r2-upload-plan.md) để kiểm phương thức, thông tin grant và bước xác nhận cùng bản Backend.
- Truy vết qua [bản đồng bộ Backend ngày 06/11](docs/architecture/frontend-sync-backend-2026-11-06.md) và [bản đối chiếu Knowledge UI tại Backend `1506a5b`](docs/architecture/knowledge-ui-access-map.md). Hai bảng lưu kết quả tại mốc ghi trong từng hồ sơ.

## Phát triển

Cần Node.js 22 từ 22.12 và npm. CI chạy `npm audit --audit-level=critical` trên cả cây dependency sau khi cài. Khi có cảnh báo, kiểm tra thêm `npm audit --omit=dev` để tách phạm vi runtime. Không tự động dùng --force. Chạy từ thư mục gốc:

```sh
npm ci
npm run dev
```

Vite chạy tại http://localhost:5173 và chuyển tiếp `/api` đến backend tại
http://localhost:5000. Backend được quản lý riêng tại
https://github.com/supportflow-ai/ai-it-service-desk.
Nếu backend ở địa chỉ khác, cấu hình `VITE_API_BASE_URL` trong `.env.local`;
backend cần cho phép origin của frontend nếu gọi khác origin.

## Kiểm tra

```sh
npm run lint
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Test chạy độc lập với checkout backend. `tests/contracts/ticket-status.json`
là bản chụp enum backend tại commit `f6a0adae01bd642753f02d2beae10abff6f410e3`;
cần cập nhật có phối hợp khi hợp đồng API thay đổi. Các test này kiểm tra
hợp đồng đã ghim, không tự phát hiện thay đổi mới trong repo backend.

Quy chuẩn kiến trúc và workflow coding agent nằm trong [AGENTS.md](AGENTS.md); quy trình nhánh, commit, PR của cả dự án nằm ở [cẩm nang chung](docs/team-handbook.md).
Nguồn contract, các endpoint được hỗ trợ và giới hạn kiểm thử được ghi tại
[API baseline](docs/architecture/api-baseline.md).
Unit/component/hook tests dùng Vitest và MSW. Browser smoke dùng Playwright Chromium
với API fixture trên production preview (cần chạy build trước), không thay thế nghiệm thu
backend thật. CI dùng Node 22 và chạy cả hai nhóm kiểm thử.

## Docker

```sh
docker build -t service-desk-web .
docker run --rm -p 8080:8080 service-desk-web
```

Image phục vụ SPA bằng NGINX. Khi triển khai mặc định, gateway chung phải
chuyển `/api` tới backend và các đường dẫn giao diện tới container frontend.
Để dùng backend khác origin, truyền `--build-arg VITE_API_BASE_URL=https://api.example.com/api`
khi build và cấu hình CORS tương ứng ở backend.
Biến Vite được nhúng lúc build; không đặt khóa bí mật trong các biến này.

## Lịch sử chuyển repo

Repo này kế thừa nguyên lịch sử monorepo, giữ SHA commit cũ. Commit chuyển đổi
đưa frontend lên thư mục gốc và loại backend/hạ tầng khỏi phiên bản hiện tại.
Mã nguồn backend vẫn có thể được xem trong các commit cũ.

- Điểm tách: `f6a0adae01bd642753f02d2beae10abff6f410e3`.
- `archive/source/*`: các nhánh nguồn trên GitHub tại thời điểm chuyển.
- `archive/local/*`: các nhánh đã có trong bản sao local tại thời điểm chuyển.
- Danh sách 87 commit gốc: `docs/migration/source-commits.txt`.

Các nhánh `archive/*` chỉ dùng tra cứu lịch sử. Phát triển frontend trên nhánh
tạo từ `dev` và mở PR vào `dev`; `dev` được đưa vào `main` bằng PR tổng hợp.
Không merge các nhánh lưu trữ vào frontend.
Repo nguồn không bị thay đổi trong lần chuyển này.

## Web P0 · chuyển giao artifact

Push nội bộ lên staging tạo hai gói Web từ cùng SHA. Đặt STAGING_CDN và PRODUCTION_CDN thành hai origin HTTPS khác nhau, không có dấu / cuối. Không đặt secret trong biến VITE_. Mỗi gói có output/config.json, output/static, manifest.json và provenance.json. CSP được tạo từ vercel.json, giới hạn CDN và API theo đích. Sau khi CI thành công, workflow release-handoff trên nhánh mặc định gửi web_source bằng INFRA_DISPATCH_TOKEN giới hạn quyền Actions write trên repo Infra. Nếu chạy lại, chạy toàn bộ CI để attempt khớp.

Dùng output nguyên bản làm .vercel/output trên máy phát hành, phân phối output/static theo base trong provenance.json. Tắt Git auto-deploy và thu hồi deploy hook cũ trước chuyển đổi. Không cấp quyền đổi alias cho workflow Web. Cần xác minh MIME, CORS, hash, thời gian giữ tài nguyên và diễn tập khôi phục ở Infra trước khi đổi alias.

### Diễn tập trên mạng thử

Chỉ chạy trong máy cô lập đã chặn mọi đường tới hạ tầng thật, dùng CA thử được tin cậy và tài khoản tổng hợp. Chạy npx playwright test --config playwright.live.config.ts. Không đưa secret vào log hoặc trace.

- RELEASE_ORIGINS gồm hai origin HTTPS .test phân cách bằng dấu phẩy. RELEASE_EMAIL_0, RELEASE_PASSWORD_0, RELEASE_CATEGORY_0 và nhóm tương tự cho 1 ứng với hai requester. RELEASE_TRACE_ID là mã duy nhất của lượt. RELEASE_EXPIRY_WAIT_MS lớn hơn TTL access token thử, dưới 120000. Đối chiếu ticket.json với DB và audit của cả hai đích từ runner.
- Ca đổi alias chạy trên origin thứ nhất với RELEASE_TEST_API trỏ HTTPS .test. Cần bộ proxy thử tương thích. Tài khoản 2 là Admin, 3 là requester. RELEASE_TICKET là mã phiếu có gợi ý AI chờ xử lý. Đặt RELEASE_A_ADMIN_URL, RELEASE_A_ADMIN_SHA256 và ba cặp tương ứng A_AI, B_ADMIN, B_AI theo manifest fixture hai bản khác chunk. Dùng thư mục trống RELEASE_SYNC_DIR riêng từng lượt. Sau A.ready, runner chuyển alias sang B rồi tạo A.switched. Sau B.ready, quay về A rồi tạo B.switched.
- Kiểm thử dùng draft ở tab độc lập vì trang tạo phiếu tự tải module AI. Kết quả này chưa chứng minh A/B qua từng replica, DB, audit, lỗi revision 409 hoặc tương thích CDN thật. Cần biên bản độc lập từ Infra cho các tiêu chí đó.

### Kiểm tra phân phối tài nguyên A/B trên loopback

Dùng node tools/check-release-ab.mjs ./A- ./B- key.pem cert.pem với bốn thư mục A-staging, A-production, B-staging và B-production. Chỉ dùng các gói thử tin cậy có origin assets.staging.test và assets.production.test, hai build có hash chunk khác nhau. Cấp khóa thử riêng và chứng thư cho staging.test, production.test và hai origin tài nguyên. Chromium ghim khóa thử, chỉ phân giải các host thử về loopback. Không dùng khóa vận hành.

Bài kiểm tải module KnowledgeAdminPage và WorkspaceTriagePanel của tab trước khi chuyển, giữ nội dung trường email và xác minh tiếp tục nhập được. Nó không thực hiện đăng nhập, không ghi phiếu và không thay bài live với tài khoản thử.
