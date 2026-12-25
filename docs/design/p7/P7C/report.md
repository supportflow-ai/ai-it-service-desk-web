# P7C · Báo cáo kiểm tra dịch vụ live chỉ đọc

## 1. Kết luận live readiness

**Trạng thái live readiness: `NOT_VERIFIED` (Chưa xác minh được — toàn bộ stack loopback hiện đang tắt).**

Lý do: không có dịch vụ nào đang lắng nghe trên các cổng loopback được cấu hình của dự án (`5173`, `5000`, `8000`, `5432`, `6379`), và Docker daemon không hoạt động (`com.docker.service` ở trạng thái `Stopped`, `StartType: Manual`). Theo đúng quy tắc chỉ đọc của P7C, phiên này **không** tự khởi động container/dịch vụ, **không** chạy migration/seed, **không** gửi OTP hoặc ghi dữ liệu thật. Do đó không được chuyển trạng thái sang `READY` hay `PASS WITH CAVEATS` cho phần live.

Hồ sơ phát hành và phương án hoàn tác tổng hợp P5–P7 được tách tại [release-dossier.md](release-dossier.md).

## 2. Thông tin môi trường phiên thực chạy

- **Thời điểm đo:** `2026-12-24T02:49:38+07:00` → `2026-12-24T02:50:08+07:00` (múi giờ `+07:00`).
- **Chế độ:** Chỉ đọc tuyệt đối (không sửa mã nguồn/test/config, không thao tác Git ghi, không start/stop dịch vụ hay Docker, không kết nối ghi DB, không ghi token/mật khẩu/connection string/PII).
- **Cấu hình phiên hiển thị:** `model=gemini-helium`, `effort=high` (Gemini Helium, High).
- **Node.js phơi lộ trên môi trường:**
  - `node` mặc định trên `PATH`: `v26.13.0`.
  - Node portable `v22.24.0` hiện hữu tại `C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe` (xác nhận `Test-Path = True`, phiên bản `v22.24.0`). Phiên P7C không chạy Node build/test vì chỉ kiểm tra dịch vụ live và tổng hợp hồ sơ.
- **Revision hiện tại (chỉ đọc):**
  - BE `ai-it-service-desk`: `28a4e4bc3335d94a15c7d62d0d7100f97654ffac` (nhánh `p0-dev-integration`, **clean**).
  - FE `ai-it-service-desk-web`: `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49` (nhánh `p0-dev-integration`, **dirty**: `151` dòng `git status --porcelain` = `126` modified + `25` untracked, khớp snapshot [P7A/git-status.txt](../P7A/git-status.txt)).
  - AI `ai-service`: `753da137821db5c403901d4ea6bb17e3d9e5bb1d` (nhánh `p0-dev-integration`, **clean**).
  - Infra `supportflow-ai-infra`: `a64bf9410fba028e261e024ffcfef12a028f8e8f` (nhánh `p0-dev-integration`, `1` tệp untracked: `docs/infra/ec2-deployment-framework.svg`).

## 3. Đối chiếu route health/readiness từ mã nguồn

Trước khi probe loopback, các endpoint công khai chỉ đọc đã được xác minh trực tiếp từ mã nguồn và `api-baseline.md`:

- **FE proxy (`ai-it-service-desk-web/vite.config.ts`):** `server.port = 5173`, proxy `/api` → `http://localhost:5000` (`changeOrigin: true`).
- **Backend (`ai-it-service-desk/src/backend/Hosts/Api/Program.cs#L165-L179` & `Platform/DependencyInjection.cs#L57-L69`):**
  - `GET /health/live` (anonymous, `Predicate = _ => false`)
  - `GET /health/ready` (anonymous, chạy health check `postgresql` bằng `SELECT 1`, timeout `3s`)
  - `GET /health` (anonymous, JSON `{ status }`)
  - `GET /api/auth/me`, `GET /api/tickets/me` (yêu cầu xác thực, kỳ vọng HTTP `401` khi không có phiên)
- **AI Service (`ai-service/src/supportflow_ai/api/routes/health.py`):**
  - `GET /health/live` → `{"status": "ok"}`
  - `GET /health/ready` → `200` khi classifier sẵn sàng, `503` (`degraded`) nếu chưa sẵn sàng
  - `GET /health/embedding` → `200` khi `prepare_knowledge_index` sẵn sàng, `503` (`degraded`) nếu chưa bật (mặc định `embedding_provider = "noop"`)

## 4. Bảng trạng thái dịch vụ live (chỉ đọc)

### 4.1. Cổng loopback và Docker

| Thành phần | Kiểm tra chỉ đọc | Trạng thái quan sát | Chi tiết |
| --- | --- | --- | --- |
| Cổng `5173` (FE Vite) | `Get-NetTCPConnection -LocalPort 5173 -State Listen` | `NOT_LISTENING` | Không có tiến trình nghe trên `5173`. |
| Cổng `5000` (Backend API) | `Get-NetTCPConnection -LocalPort 5000 -State Listen` | `NOT_LISTENING` | Không có tiến trình nghe trên `5000`. |
| Cổng `8000` (AI Service) | `Get-NetTCPConnection -LocalPort 8000 -State Listen` | `NOT_LISTENING` | Không có tiến trình nghe trên `8000`. |
| Cổng `5432` (PostgreSQL) | `Get-NetTCPConnection -LocalPort 5432 -State Listen` | `NOT_LISTENING` | Không có tiến trình nghe trên `5432`. |
| Cổng `6379` (Redis, tham chiếu) | `Get-NetTCPConnection -LocalPort 6379 -State Listen` | `NOT_LISTENING` | Không có tiến trình nghe trên `6379`. |
| Các cổng phụ phổ biến (`3000/3001/4173/5001/5174/5433/8001/8080/8081/8443/9000`) | `Get-NetTCPConnection -State Listen` lọc allowlist cổng dự án | `NOT_LISTENING` | Không thấy server dự án nghe ở cổng thay thế. |
| Docker Desktop / Engine | `docker ps` | `DOWN` / `UNREACHABLE` | Không kết nối được pipe `dockerDesktopLinuxEngine`; service Windows `com.docker.service` đang `Stopped` (`Manual`). |

> Lưu ý: danh sách tiến trình hệ thống có một số process `node`/`dotnet`/`python` nền (thuộc IDE/MCP/công cụ máy), nhưng không có process nào gắn vào các cổng dịch vụ của dự án; P7C không dò quét cổng ngoài phạm vi tài liệu.

### 4.2. Kết quả probe HTTP loopback (`Invoke-WebRequest`, timeout `2s`)

| Dịch vụ | Endpoint | Kỳ vọng nếu đang chạy | HTTP status | Thời gian (ms) | Trạng thái | Ghi chú |
| --- | --- | --- | --- | ---: | --- | --- |
| FE | `http://localhost:5173/` | `200` | `UNREACHABLE` | `2091` | `UNREACHABLE` | `The operation has timed out.` |
| FE (IPv4) | `http://127.0.0.1:5173/` | `200` | `UNREACHABLE` | `2019` | `UNREACHABLE` | `The operation has timed out.` |
| FE API proxy | `http://localhost:5173/api/auth/me` | `401` (proxy → `:5000`) | `UNREACHABLE` | `2006` | `UNREACHABLE` | `The operation has timed out.` |
| Backend | `http://localhost:5000/health/live` | `200` | `UNREACHABLE` | `2020` | `UNREACHABLE` | `The operation has timed out.` |
| Backend (IPv4) | `http://127.0.0.1:5000/health/live` | `200` | `UNREACHABLE` | `2008` | `UNREACHABLE` | `The operation has timed out.` |
| Backend | `http://localhost:5000/health/ready` | `200` (check `postgresql`) | `UNREACHABLE` | `2015` | `UNREACHABLE` | `The operation has timed out.` |
| Backend | `http://localhost:5000/health` | `200` JSON `status` | `UNREACHABLE` | `2005` | `UNREACHABLE` | `The operation has timed out.` |
| Backend (unauth) | `http://localhost:5000/api/auth/me` | `401` | `UNREACHABLE` | `2020` | `UNREACHABLE` | `The operation has timed out.` |
| Backend (unauth) | `http://localhost:5000/api/tickets/me` | `401` | `UNREACHABLE` | `2004` | `UNREACHABLE` | `The operation has timed out.` |
| AI Service | `http://localhost:8000/health/live` | `200` | `UNREACHABLE` | `2006` | `UNREACHABLE` | `The operation has timed out.` |
| AI Service | `http://localhost:8000/health/ready` | `200` / `503` | `UNREACHABLE` | `2016` | `UNREACHABLE` | `The operation has timed out.` |
| AI Service | `http://localhost:8000/health/embedding` | `200` / `503` | `UNREACHABLE` | `2067` | `UNREACHABLE` | `The operation has timed out.` |
| AI Service (IPv4) | `http://127.0.0.1:8000/health/embedding` | `200` / `503` | `UNREACHABLE` | `2003` | `UNREACHABLE` | `The operation has timed out.` |
| AI Service (tham chiếu cũ) | `http://localhost:8000/health` | — | `UNREACHABLE` | `2006` | `UNREACHABLE` | Route chuẩn trong mã nguồn là `/health/live`, `/health/ready`, `/health/embedding`. |
| AI Service (tham chiếu cũ) | `http://localhost:8000/v1/health` | — | `UNREACHABLE` | `2017` | `UNREACHABLE` | Không tồn tại trong `routes/health.py`; probe ghi nhận timeout. |

## 5. Phân biệt Readiness với Inference / Luồng đã xác thực

Kể cả khi stack được bật lại sau này, kiểm tra health/ready chỉ chứng minh tiến trình sống và kết nối cơ bản; các hạng mục dưới đây **đều ở trạng thái `NOT_VERIFIED`** trong P7C và phải kiểm thử riêng trên môi trường có cấu hình + tài khoản test được cấp phép:

| Nhóm kiểm tra | Phân loại | Trạng thái P7C | Điều kiện cần để xác minh sau |
| --- | --- | --- | --- |
| FE/proxy/BE/AI `/health/live`, `/health/ready`, `/health/embedding` và `401` chưa xác thực | Readiness cơ bản (anonymous, read-only) | `NOT_VERIFIED` (`UNREACHABLE`) | Khởi động stack Docker/local trên môi trường được phép rồi chạy lại phép probe. |
| Kết nối PostgreSQL qua BE `/health/ready` (`AddNpgSql`, `SELECT 1`) | Readiness DB | `NOT_VERIFIED` (`UNREACHABLE`) | PostgreSQL đang chạy và chuỗi kết nối hợp lệ trên runtime BE. |
| Kết nối Backend → AI Service (S2S auth & contract v1) | Tích hợp nội bộ | `NOT_VERIFIED` | Cả BE và AI đang chạy với khóa S2S hợp lệ. |
| `pgvector` RAG + embedding (`local-e5` thay cho `noop`) | Inference có xác thực & dữ liệu vector | `NOT_VERIFIED` | Bật `embedding_provider=local-e5`, nạp index `pgvector` thật, kiểm bằng tài khoản Agent/Admin. |
| Phân loại AI draft/triage (`POST /ai/classify-draft`, `/ai-analyze`) | Inference có xác thực | `NOT_VERIFIED` | Provider AI thật và tài khoản kiểm thử hợp lệ. |
| `SMTP` / xác minh email (`verify-email`, `resend-verification`, `403` login) | Tích hợp bên ngoài & ghi dữ liệu | `NOT_VERIFIED` | Môi trường có SMTP sandbox và tài khoản test riêng (chỉ đọc không được gửi OTP/email). |
| `MFA` TOTP (`login/mfa`, `mfa/setup|enable|disable`) | Luồng bảo mật đã xác thực | `NOT_VERIFIED` | FE chưa có UI (hoãn P8 Item 42); chỉ kiểm qua API trên môi trường test. |
| `AccessToken` revocation / session management (`sessions/*`) | Bảo mật phiên có xác thực | `NOT_VERIFIED` | Cần đăng nhập thật và kiểm token sau revoke trên staging/local live. |
| Lưu trữ tệp đính kèm Cloudflare R2 (`upload-url`/`confirm`/`download-url`) | Lưu trữ đối tượng bên ngoài | `NOT_VERIFIED` | Cần bucket R2 test và quyền tương ứng. |

## 6. Ghi chú an toàn & bước tiếp theo

- **Không có thay đổi ngoài `docs/design/p7/P7C/`.** Không stage/commit/push, không động vào P7B đang chạy song song tại `docs/design/p7/P7B/`.
- **Bước tiếp theo khi cần nghiệm thu live:**
  1. Người vận hành chủ động khởi động stack local/staging (Docker Desktop + PostgreSQL + AI + BE + FE).
  2. Chạy lại probe chỉ đọc trên `5173`, `5000` (`/health/live`, `/health/ready`, `/api/auth/me`, `/api/tickets/me`), `8000` (`/health/live`, `/health/ready`, `/health/embedding`).
  3. Chạy riêng bộ E2E live có xác thực (nếu được cấp tài khoản test) cho `pgvector RAG`, R2, `AccessToken` revocation, và tách các luồng mới của BE `28a4e4b` sang **P8 Item 42**.
  4. Cập nhật mục **P7B** trong [release-dossier.md](release-dossier.md) sau khi P7B hoàn tất.
