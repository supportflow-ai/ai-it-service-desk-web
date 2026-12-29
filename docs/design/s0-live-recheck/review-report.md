# Báo cáo Live Gate S0 (`s0-live-recheck`)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Phiên thực thi:** `orca_session_id:2f1eb44b-10a5-42c1-8bf2-c84e9a9362a0`  
**Task / Dispatch:** `task_6f1d264044c9` / `ctx_8125604b89fa`  
**Model / Effort:** `gemini-helium` / `high` (phiên chính thức `agy`, đã xác minh admitted).  
**Phạm vi:** Kiểm tra lại live gate S0 trên stack hiện hữu (FE, Backend container, AI service, PostgreSQL container) theo hướng dẫn setup từ điều phối viên; **không** sửa mã nguồn/cấu hình/secrets, **không** chạy migration/seed/ghi DB, **không** chạm container ngoài dự án.

## Kết luận

**PASS WITH CAVEATS cho phạm vi S0 live readiness read-only.** Toàn bộ dịch vụ FE (`127.0.0.1:5173`), FE proxy (`/api`), Backend container hiện hữu (`127.0.0.1:5000`, `live`/`ready`/`health`/`api`/`swagger`), AI service (`127.0.0.1:8000`, `live`/`ready` với classifier `ml`), khả năng Backend container gọi tới AI (`http://host.docker.internal:8000/health/live` và `/health/ready`) và PostgreSQL read-only (`supportflow-postgres`, `pg_isready` + `BEGIN READ ONLY` `psql`) đều **HTTP 200 / healthy**.

Các giới hạn chưa kiểm chứng trong lượt này (không phải lỗi khởi động):
1. **Embedding / RAG live (`GET /health/embedding`):** trả **HTTP 503 `{"status":"degraded"}`** cả khi gọi trực tiếp lẫn từ Backend container, vì `embedding_provider` mặc định là `noop` (`torch` và `sentence_transformers` chưa cài trong `ai-service/.venv`).
2. **S2S có xác thực từ Backend → AI (`POST /v1/ticket-classifications`):** chưa kiểm chứng vì tuân thủ quy tắc không đọc/in `Ai__BearerToken` từ container `supportflow-local-api` và không tạo/sửa `.env`. AI service dùng token ngẫu nhiên tạm thời trong bộ nhớ (không ghi đĩa, không in log); đã xác minh endpoint từ chối request không auth bằng HTTP 401 (`invalid_service_credential`).
3. **Luồng đăng nhập / ghi dữ liệu end-to-end thật:** không thực hiện trong lượt read-only này (để giữ `dbWrites = 0`).

## Trạng thái baseline trước khi bật dịch vụ

Ghi tại [01-baseline-before-docker.txt](01-baseline-before-docker.txt) lúc `2026-12-23T04:32:37+07:00`:
- Docker Engine chưa chạy (`npipe:////./pipe/dockerDesktopLinuxEngine` không tồn tại); `com.docker.service` = `Stopped` (`Manual`); `WSLService` = `Running`; cả hai WSL distro `Ubuntu` và `docker-desktop` đều `Stopped`.
- Tất cả các cổng `4173`, `4175`, `4176`, `5173`, `5000`, `8000`, `5432` đều `no-listener`.
- Git baseline: `ai-it-service-desk` `p0-dev-integration@4cc3264` (0 dirty), `ai-it-service-desk-web` `p0-dev-integration@d89bcab` (95 dirty), `ai-service` `p0-dev-integration@753da13` (0 dirty), `supportflow-ai-infra` `p0-dev-integration@a64bf94` (1 dirty).

## Khởi động Docker Desktop và container hiện hữu

Ghi tại [02-docker-after-start.txt](02-docker-after-start.txt) và [02-docker-ps-initial.txt](02-docker-ps-initial.txt):
- Khi khởi động `Docker Desktop.exe` (qua daemon task giữ tiến trình `task-83`), Docker Engine sẵn sàng với `ServerVersion=29.9.3` (Docker Desktop `4.99.0`).
- `supportflow-postgres` (`2a6b0d3356a7`, project `supportflow-infra`, `restart=unless-stopped`) tự khởi động và đạt trạng thái `healthy` trên `127.0.0.1:5432->5432/tcp`.
- Không có container ngoài dự án nào tự khởi động; `evolving-kg-neo4j-s418` (`e2937dc36018`, project `evolving-kg-drift`) và các container ngoại vi khác đều giữ nguyên `Exited`.
- Đã khởi động container hiện hữu `supportflow-local-api` (`1650cfb7b162`, không có Compose labels, `restart=no`) bằng `docker start supportflow-local-api` (không recreate, không đổi env/config). Metadata an toàn xác nhận `ASPNETCORE_ENVIRONMENT=Development`, `Ai__Enabled=true`, `Ai__Endpoint=http://host.docker.internal:8000`, `Database__ConnectionString` trỏ `supportflow-postgres:5432/servicedesk` (giá trị bí mật đều đã ẩn).
- Lưu ý vận hành Windows Job Object: lần bật `Docker Desktop.exe` đầu tiên bằng `Start-Process` rời bị kết thúc khi lệnh shell đóng; do đó Docker Desktop (`task-83`), AI (`task-91`) và FE (`task-92`) được giữ chạy bằng background daemon task trong phiên worker.

## Kết quả probe trực tiếp (read-only)

Bằng chứng thô: [03-probes-raw.txt](03-probes-raw.txt) và [03-probes.json](03-probes.json) (`2026-12-23T04:35:03+07:00`).

| Hạng mục | Kiểm tra | Kết quả | Chi tiết |
| --- | --- | --- | --- |
| FE | `GET http://127.0.0.1:5173/` | **PASS** | HTTP 200 `text/html`, `len=933`, title `SupportFlow — Hệ thống Quản lý Dịch vụ IT` |
| FE Proxy | `GET http://127.0.0.1:5173/api` | **PASS** | HTTP 200 JSON `{"service":"AI IT Service Desk API","version":"1.0.0-foundation","status":"running"}` |
| FE Proxy (unauth) | `GET http://127.0.0.1:5173/api/auth/me` | **PASS** | HTTP 401 RFC 9110 `application/problem+json` (`code: "http_401"`) |
| Backend live | `GET http://127.0.0.1:5000/health/live` | **PASS** | HTTP 200 `Healthy` |
| Backend ready | `GET http://127.0.0.1:5000/health/ready` | **PASS** | HTTP 200 `Healthy` |
| Backend health | `GET http://127.0.0.1:5000/health` | **PASS** | HTTP 200 `{"status":"Healthy"}` |
| Backend API | `GET http://127.0.0.1:5000/api` | **PASS** | HTTP 200 JSON |
| Backend Swagger | `GET http://127.0.0.1:5000/swagger/v1/swagger.json` | **PASS** | HTTP 200 `openapi=3.0.1`, `paths_count=67` |
| AI live | `GET http://127.0.0.1:8000/health/live` | **PASS** | HTTP 200 `{"status":"ok"}` |
| AI ready | `GET http://127.0.0.1:8000/health/ready` | **PASS** | HTTP 200 `{"status":"ready","classifier":"ml"}` (`ml-artifact`) |
| AI embedding | `GET http://127.0.0.1:8000/health/embedding` | **CAVEAT** | HTTP 503 `{"status":"degraded"}` (`embedding_provider=noop`, thiếu `torch`/`sentence_transformers` trong `.venv`) |
| AI auth guard | `POST http://127.0.0.1:8000/v1/ticket-classifications` (không token) | **PASS** | HTTP 401 `{"detail":{"code":"invalid_service_credential"}}` |
| Backend → AI live | `docker exec supportflow-local-api curl http://host.docker.internal:8000/health/live` | **PASS** | `rc=0`, HTTP 200 `{"status":"ok"}` |
| Backend → AI ready | `docker exec supportflow-local-api curl http://host.docker.internal:8000/health/ready` | **PASS** | `rc=0`, HTTP 200 `{"status":"ready","classifier":"ml"}` |
| Backend → AI embedding | `docker exec supportflow-local-api curl http://host.docker.internal:8000/health/embedding` | **CAVEAT** | `rc=0`, HTTP 503 `{"status":"degraded"}` |
| DB `pg_isready` | `docker exec supportflow-postgres pg_isready -U servicedesk -d servicedesk` | **PASS** | `rc=0`, `/var/run/postgresql:5432 - accepting connections` |
| DB `psql` read-only | `BEGIN READ ONLY; ... ROLLBACK;` | **PASS** | `db=servicedesk`, `usr=servicedesk`, `in_recovery=f`, `public_table_count=27`, `has_pgvector=t`, `migrations_count=22` (mới nhất: `20261219080424_AddKnowledgeRagVectorIndex`) |

## Trạng thái tiến trình giữ chạy và kiểm tra sạch repo

Ghi tại [04-running-processes-and-git.txt](04-running-processes-and-git.txt) lúc `2026-12-23T04:35:15+07:00`:
- Không tắt bất kỳ dịch vụ nào sau khi kiểm tra:
  - **PostgreSQL container:** `supportflow-postgres` (`2a6b0d3356a7`), `healthy`, port `127.0.0.1:5432` (listener `pid=36936 com.docker.backend`).
  - **Backend container:** `supportflow-local-api` (`1650cfb7b162`), `healthy`, port `127.0.0.1:5000` (listener `pid=36936 com.docker.backend`).
  - **AI service (host):** `ai-service/.venv/Scripts/python.exe -m uvicorn supportflow_ai.main:create_app --factory --host 127.0.0.1 --port 8000`, port `127.0.0.1:8000` (`pid=26588 python`, background daemon `task-91`).
  - **FE Vite dev server (host):** `vite --host 127.0.0.1 --port 5173 --strictPort`, port `127.0.0.1:5173` (`pid=26580 node`, background daemon `task-92`).
  - **Docker Desktop keeper:** `task-83` (lưu ý: nếu Orca thu hồi daemon job object khi đóng worker, `Docker Desktop.exe`, `uvicorn` và `vite` có thể bị dừng theo).
- Các cổng `4173`, `4175`, `4176` vẫn `no-listener`.
- Git `HEAD`, nhánh và số dòng dirty của cả 4 repo giữ nguyên hoàn toàn so với baseline.
- Không tạo/sửa `.env` ở `ai-service`, `supportflow-ai-infra`, `ai-it-service-desk-web`; `ai-it-service-desk/.env` giữ nguyên `LastWriteTime=2026-11-17T20:16:31.4305409+07:00`.

## Danh mục file evidence

- [01-baseline-before-docker.txt](01-baseline-before-docker.txt)
- [02-docker-after-start.txt](02-docker-after-start.txt)
- [02-docker-ps-initial.txt](02-docker-ps-initial.txt)
- [03-probes-raw.txt](03-probes-raw.txt)
- [03-probes.json](03-probes.json)
- [04-running-processes-and-git.txt](04-running-processes-and-git.txt)
- [review-report.md](review-report.md)
