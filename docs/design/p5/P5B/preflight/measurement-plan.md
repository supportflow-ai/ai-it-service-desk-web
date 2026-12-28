# P5B Preflight — Phương án đo trước/sau có thể kiểm tra

- **Ngày:** 2026-12-23 (Asia/Bangkok)
- **Mục tiêu:** Cung cấp quy trình đo **trước sửa (baseline)** và **sau sửa (candidate)** tái lập được cho P5B (`vite.config.ts` / `src/app/router/AppRouter.tsx`), tuân thủ `docs/design/P5-P7-PLAN.md` §P5B.
- **Trạng thái:** Chỉ lập kế hoạch, **chưa chạy** bất kỳ lệnh build / Vitest / Playwright nào trong đợt 1.

---

## 1. Điều kiện trước khi bắt đầu đo

1. P5A đã hoàn tất và coordinator không chạy suite nặng / Vitest / Playwright song song.
2. Ghi nhận cùng **Node `v22.24.0`**, cùng nhánh/HEAD, trạng thái `git status --short`, và SHA-256 của:
   - `vite.config.ts`
   - `src/app/router/AppRouter.tsx`
   - `package-lock.json`
   - `e2e/route-budget.spec.ts`
3. Tạo hai thư mục bằng chứng riêng:
   - `docs/design/p5/P5B/run-before/`
   - `docs/design/p5/P5B/run-after/`
4. Không giữ tiến trình `vite preview` cũ trên cổng `4173` (kiểm tra trước khi chạy `playwright test`; `playwright.config.ts` đặt `reuseExistingServer: false`).

---

## 2. Lệnh đo cho mỗi lượt (`before` và `after`)

Đặt biến thư mục đầu ra (`$OUT = "docs/design/p5/P5B/run-before"` hoặc `"run-after"`):

### Bước A — Build production và lưu log kích thước chunk
```powershell
node -v | Out-File -Encoding utf8 "$OUT/node-version.txt"
git rev-parse HEAD | Out-File -Encoding utf8 "$OUT/head.txt"
git status --short | Out-File -Encoding utf8 "$OUT/git-status.txt"
Get-FileHash vite.config.ts, src/app/router/AppRouter.tsx, package-lock.json, e2e/route-budget.spec.ts -Algorithm SHA256 |
  Out-File -Encoding utf8 "$OUT/hashes.txt"

npm run build 2>&1 | Tee-Object -FilePath "$OUT/build.log"
# Lưu ý exit code thật của npm run build (phải = 0)
"EXIT=$LASTEXITCODE" | Out-File -Append -Encoding utf8 "$OUT/build.log"
```

### Bước B — Chụp số đo tĩnh toàn bộ `dist/assets/` (raw + gzip mức 9 + đồ thị static import)
Chạy script Node chỉ đọc (ghi kết quả JSON vào `$OUT/dist-stats.json`, không cài thêm dependency mới):
- Tổng số tệp `.js`, tổng byte raw & gzip của JS.
- Kích thước raw & gzip của entry chunk (`index-*.js`), `react-*.js`, và các chunk mới tách (`MainLayout`, `HomePage`, `RequesterDashboard`, `WorkspaceAiPanels`, `CreateTicketAiPanel`, v.v.).
- Kích thước raw & gzip của `index-*.css` (theo dõi dù nằm ngoài JS budget) và tổng font `.woff`/`.woff2`.
- Danh sách `<script>`, `<link rel="modulepreload">`, `<link rel="stylesheet">` trong `dist/index.html`.
- Ghi nhận cảnh báo Vite `> 500 kB` (có hay không, tên chunk và kích thước kB).

*(Tùy chọn chỉ đọc để phân rã byte chính xác trong `index-*.js`: chạy một bản build sourcemap **tách riêng** vào thư mục tạm ngoài `dist/` bằng `npx vite build --sourcemap --outDir <scratch>/dist-map`, không ghi đè `dist/` và không sửa `vite.config.ts`.)*

### Bước C — Chạy `route-budget.spec.ts` (cache lạnh, preview production) và thu JSON attachment
```powershell
npx playwright test e2e/route-budget.spec.ts --workers=1 --reporter=list,json --output="$OUT/pw-route-budget" 2>&1 |
  Tee-Object -FilePath "$OUT/route-budget.log"
"EXIT=$LASTEXITCODE" | Out-File -Append -Encoding utf8 "$OUT/route-budget.log"
```
Trích attachment `route-budget` (`{ js, transfer, count }`) từ JSON reporter của Playwright cho đúng 4 tuyến:
- `/` (trần `1.100.000` B, `8` request JS)
- `/login` (trần `1.100.000` B, `6` request JS)
- `/requester-dashboard/tickets` (trần `1.350.000` B, `11` request JS)
- `/requester-dashboard/tickets/10000000-0000-0000-0000-000000000001` (trần `1.250.000` B, `18` request JS)

*(Chú ý: mỗi test trong `e2e/route-budget.spec.ts` mở context mới với cache lạnh trên `vite preview --host 127.0.0.1 --port 4173`, nhưng vẫn nên ghi rõ `transfer` vs `js` decodedBodySize vì preview phục vụ HTTP/1.1 local không nén hoặc có nén tùy cấu hình.)*

### Bước D — Kiểm tra hồi quy điều hướng, phiên và lỗi tải chunk (chỉ cần chạy đầy đủ ở `after`, hoặc so sánh ở cả hai)
```powershell
npx playwright test e2e/session.spec.ts e2e/flows.spec.ts --workers=2 --reporter=list --output="$OUT/pw-regression" 2>&1 |
  Tee-Object -FilePath "$OUT/session-flows.log"
"EXIT=$LASTEXITCODE" | Out-File -Append -Encoding utf8 "$OUT/session-flows.log"
```
Kiểm tra bổ sung có thể lặp lại sau khi tách `lazy()` ở `AppRouter.tsx`:
1. **Chuyển trang:** `/` → `/login` → đăng nhập Requester → `/` (`HomePage`) → `/requester-dashboard/tickets` → `/requester-dashboard/tickets/:id` → quay lại (Back/Forward trình duyệt).
2. **Deep link & reload:** mở trực tiếp và `reload()` tại `/`, `/login`, `/requester-dashboard/tickets`, `/requester-dashboard/tickets/:id`, `/agent-workspace/tickets/:id`, `/knowledge`.
3. **Fallback lỗi tải chunk:** dùng `page.route('**/assets/*.js', ...)` chặn một lazy chunk (như `MainLayout` hoặc `LandingPage`) → xác nhận `ErrorBoundary` hiện `"Ứng dụng vừa được cập nhật"` và nút `"Tải lại trang"`, không kẹt màn trắng và không rò stack trace/console lỗi nhạy cảm.
4. **`RELEASE_ASSET_BASE` (tùy chọn build vào thư mục tạm, không ghi đè `dist/`):**
   ```powershell
   $env:RELEASE_ASSET_BASE = '/supportflow/'
   npx vite build --outDir "<scratch>/dist-base"
   Remove-Item Env:RELEASE_ASSET_BASE
   ```
   Kiểm tra `<scratch>/dist-base/index.html` có prefix `/supportflow/` cho:
   - `<script type="module" src="/supportflow/assets/...">`
   - `<link rel="modulepreload" href="/supportflow/assets/...">`
   - `<link rel="stylesheet" href="/supportflow/assets/...">`
   - `<link rel="icon" href="/supportflow/supportflow-favicon.svg">` *(xác minh riêng vì `index.html:9` dùng đường dẫn tuyệt đối)*
   - URL mascot `supportflow-mascot.svg` dùng `import.meta.env.BASE_URL` trong bundle mới có trả về `/supportflow/supportflow-mascot.svg`.

### Bước E — Kiểm tra cổng kiến trúc & chất lượng sau sửa (`after`)
```powershell
npm run lint          # gồm arch:check
npm run typecheck     # app, test, contracts
```
(Đảm bảo `src/app/router/AppRouter.tsx` không vượt 300 dòng, không cycle, không deep import, không warning ESLint.)

---

## 3. Bảng mẫu đối chiếu trước / sau (điền sau khi đo thật)

| Chỉ số | Before (thực đo) | After (thực đo) | Chênh lệch | Trần / Tiêu chí | Đạt? |
|---|---:|---:|---:|---|---|
| Entry `index-*.js` raw (B) | — | — | — | < 500 kB để hết cảnh báo Vite (không bắt buộc nếu có lý do) | — |
| Entry `index-*.js` gzip (B) | — | — | — | Giảm có ý nghĩa | — |
| `react-*.js` raw / gzip (B) | — | — | — | Không tăng ngoài ý muốn | — |
| CSS `index-*.css` raw / gzip (B) | — | — | — | Theo dõi (ngoài phạm vi JS budget) | — |
| `/` decoded JS (B) / req | — / — | — / — | — / — | ≤ `1.100.000` B / ≤ `8` req | — |
| `/login` decoded JS (B) / req | — / — | — / — | — / — | ≤ `1.100.000` B / ≤ `6` req | — |
| `/requester-dashboard/tickets` decoded JS (B) / req | — / — | — / — | — / — | ≤ `1.350.000` B / ≤ `11` req | — |
| `/requester-dashboard/tickets/:id` decoded JS (B) / req | — / — | — / — | — / — | ≤ `1.250.000` B / ≤ `18` req | — |
| `/agent-workspace/tickets/:id` (tham khảo, không gate) | — / — | — / — | — / — | Không tăng lỗi tải / không hồi quy | — |
| `npm run build` | EXIT=— | EXIT=— | — | EXIT=0 | — |
| `route-budget.spec.ts` | —/4 | —/4 | — | 4/4 PASS | — |
| `session.spec.ts` + `flows.spec.ts` | — | — | — | 100% PASS | — |
| `npm run lint` + `typecheck` | — | — | — | EXIT=0 | — |
| `RELEASE_ASSET_BASE=/supportflow/` | — | — | — | Mọi asset & favicon/mascot đúng prefix | — |

---

## 4. Tiêu chí quyết định giữ hay hoàn tác

- **Giữ thay đổi** khi:
  1. `build`, `lint`, `typecheck`, `route-budget` (4/4), `session`, `flows` đều EXIT=0;
  2. Giảm thực tế `decodedBodySize` (hoặc gzip) trên ít nhất các tuyến công khai (`/`, `/login`) mà không làm tuyến nào trong 4 tuyến vượt trần byte hay request;
  3. Fallback lỗi tải chunk, deep link, reload, back/forward và `RELEASE_ASSET_BASE` hoạt động đúng.
- **Giữ mã cũ (hoàn tác `src/app/router/AppRouter.tsx` và/hoặc `vite.config.ts`)** khi:
  - Không có lợi ích đo được trên `decodedBodySize`/gzip hoặc request; hoặc
  - Bất kỳ tuyến nào trong 4 tuyến vượt trần byte/request (đặc biệt `/login` 6 req, `/` 8 req, `/requester-dashboard/tickets` 11 req, `:id` 18 req); hoặc
  - Xuất hiện lỗi tải chunk, chớp loader gây lỗi E2E hoặc hồi quy `session`/`flows`.
- Trong mọi trường hợp, **không** tăng ngưỡng Vite (`chunkSizeWarningLimit`) và **không** nới ngưỡng `e2e/route-budget.spec.ts`.
