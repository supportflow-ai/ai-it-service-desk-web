# P5C · Bộ harness kiểm thử giao diện tái chạy (preflight)

**Trạng thái:** Đợt 1 — chỉ chuẩn bị script độc lập, hướng dẫn và kiểm tra cú pháp nhẹ (`node --check`, `--dry-run`). **Chưa chạy browser, chưa chạy Vitest/Playwright/build.**  
**Phạm vi ghi:** Chỉ trong `docs/design/p5/P5C/preflight/`. Không sửa source/test/config, không ghi đè bằng chứng gốc (`s0-harness-recovery`, `s4-*`, `s5-*`, `s6-*`, `s7-*`), không thao tác Git, không thay đổi dịch vụ, không chạm P6/P7.

## 1. Thành phần bộ harness

| Tệp | Vai trò |
| --- | --- |
| `config.mjs` | Chuẩn hóa tham số `--base-url`, `--port`, `--theme`, `--viewports`, `--suites`, `--out-dir`, `--dist-dir`, `--no-server`, `--reuse-server`, `--no-screenshots`, `--dry-run`; khóa loopback-only; chặn ghi đè thư mục bằng chứng lịch sử; danh mục 17 tuyến chính (×2 = 34) và 5 tuyến phụ (×2 = 10). |
| `fixtures.mjs` | Fixture tổng hợp loopback độc lập (tái hiện shape từ `e2e/fixtures.ts`, `tests/fixtures.ts`, S0 và S4–S6), `dbWrites: 0`, không gọi mạng ngoài. **Fail-closed:** route `/api/**` chưa mock sẽ trả `501` và ghi vào `unexpectedRequests` để làm fail lượt chạy. |
| `probes.mjs` | Probe DOM đo: tràn trang, tràn bên trong từng `.ant-card`, phân biệt cuộn ngang có chủ đích trong `.ant-table-content/.ant-table-body`, kiểm tra tiếp cận cột cuối bằng bàn phím tại `1366x768`, màu thực RGB/RGBA & tương phản WCAG (`≥ 4,5:1` chữ thường, `≥ 3:1` chữ lớn/viền/focus ring), `prefers-reduced-motion`, danh tính route (`actualPath`, `heading`, `data-theme`, `meta[name="theme-color"]`). |
| `run-p5c-harness.mjs` | Điểm vào **một lệnh** chạy 5 suite: `matrix` (63+21 + `system` dark→light), `routes` (34+10 tách riêng), `escape` (đo riêng pha đang mở vs sau khi focus vào dialog ở `/support-teams` + 6 dialog chuẩn), `sla-scroll` (bảng SLA hàng đợi & bảng báo cáo ở `1366x768`), `a11y` (tương phản, hover/focus, `disabled → enabled`, reduced-motion, 2 logout bàn phím mobile, Users/Departments click thật). |
| `manifest.json` | Ghi nhận baseline read-only tại thời điểm preflight (`HEAD`, nhánh, Node, danh sách tệp, kết quả kiểm tra nhẹ, danh sách chưa chạy và giới hạn). |

## 2. Khắc phục lệch phát hiện khi đối chiếu mã nguồn gốc

| Hạng mục | `s0-harness-recovery` cũ | Mã nguồn hiện tại (`src/app/providers/*`) | Đã chuẩn hóa trong P5C |
| --- | --- | --- | --- |
| Khóa lưu theme `localStorage` | `sd.themeMode` | `THEME_STORAGE_KEY = 'supportflow.theme'` (`themeMode.ts:6`) | Dùng `'supportflow.theme'`; xóa khóa khi chế độ là `'system'`. |
| `meta[name="theme-color"]` ở dark mode | `#101827` | `THEME_COLORS.dark = '#101311'` (`ThemeModeProvider.tsx:27`, khớp bundle `dist/assets/index-D0_EqGjb.js`) | Kỳ vọng `#216647` (light) / `#101311` (dark). |
| Kiểm tra route redirect nhầm `/403` | Chỉ kiểm tra `bodyTextLength > 0` | `ForbiddenPage` / `NotFoundPage` có `<h1>` riêng (`Không có quyền truy cập` / `Không tìm thấy trang`) | So khớp cả `expectedPath === actualPath` và `expectedHeading` (`h1, h2, .ant-result-title`). |
| Chờ trước `Escape` trên modal | `audit-s6.mjs` ngủ cứng `200ms` | `rc-dialog@9.6.0` chỉ gắn handler `Escape` trên `.ant-modal-wrap` sau animation `220ms` | Không dùng sleep cố định: tách pha `duringOpeningAnimation` và pha `afterRealFocus` (dùng `waitForFunction` tín hiệu focus thật). |

## 3. Lệnh chạy lại (sau khi coordinator hoàn tất full suite & có bản `dist/`)

Khuyến nghị chạy bằng Node **`v22.24.0`** (đúng `.nvmrc`). Trên máy này hiện có:
- `C:\Users\ducan\AppData\Local\npm-cache\_npx\52027bd8fc0022aa\node_modules\node\bin\node.exe`
- `C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`

*(Lưu ý: `node` mặc định trên `PATH` hiện là `v26.13.0`; thêm `--strict-node` nếu muốn fail ngay khi lệch phiên bản.)*

### 3.1. Chạy dry-run (không mở browser, không mở port)

```powershell
& "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe" `
  docs/design/p5/P5C/preflight/run-p5c-harness.mjs --dry-run
```

### 3.2. Một lệnh chạy đầy đủ (cổng riêng mặc định `4191`, tự tạo thư mục `runs/<timestamp>/`)

```powershell
& "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe" `
  docs/design/p5/P5C/preflight/run-p5c-harness.mjs `
  --port 4191 `
  --theme all `
  --viewports all `
  --suites all `
  --out-dir "docs/design/p5/P5C/runs/run-1"
```

### 3.3. Chạy nhanh từng nhóm hoặc trỏ vào server loopback sẵn có

```powershell
# Chỉ đo Escape tại /support-teams (cả bình thường và giảm chuyển động) + 6 dialog
& "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe" `
  docs/design/p5/P5C/preflight/run-p5c-harness.mjs --port 4191 --suites escape --theme light,dark --out-dir "docs/design/p5/P5C/runs/escape-only"

# Dùng preview server loopback đã bật sẵn (không cho phép non-loopback)
& "C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe" `
  docs/design/p5/P5C/preflight/run-p5c-harness.mjs --base-url http://127.0.0.1:4191 --suites sla-scroll --out-dir "docs/design/p5/P5C/runs/sla-only"
```

Đầu ra JSON gồm `summary.json`, `matrix.json`, `routes.json`, `escape.json`, `sla-scroll.json`, `a11y.json` và thư mục `screenshots/` với tên chuẩn `<suite>__<role>__<route-label>__<WxH>__<theme>[__<state>].png`.

## 4. Quy tắc fail-fast & an toàn

- **Chỉ loopback:** `--base-url` ngoài `127.0.0.1`, `localhost`, `::1` bị từ chối (exit `2`). Mọi request mạng ngoài trong browser đều bị abort và ghi nhận.
- **Không ghi đè bằng chứng gốc:** `--out-dir` trỏ vào `s0-*`, `s1-*`..`s7-*`, `baseline-*`, `p0-p4-*`, `p2b-*`, `shared-mascot-contract-fix` bị từ chối (exit `2`).
- **Thiếu fixture / sai route:** `verifyFixtureManifest()` kiểm tra bộ dữ liệu bắt buộc trước khi mở browser; route `/api/**` không có fixture trả `501`, ghi vào `unexpectedRequests` và làm fail suite.
- **Cổng trùng:** mặc định `reuseServer: false`; nếu cổng đang bận sẽ báo lỗi rõ ràng thay vì đọc nhầm server khác.
- **Không sửa dữ liệu thật:** `dbWrites = 0`, không lưu thông tin xác thực thật hay PII.

## 5. Ghi nhận đặc biệt: `Escape` tại `/support-teams` & `ActionModal.tsx`

- Bộ `escape` kiểm tra cả nút **Tạo đội** và **Sửa** trong 2 chế độ chuyển động (`no-preference`, `reduce`):
  1. **Trong hiệu ứng mở (`duringOpeningAnimation`):** bấm nút, chờ `[role="dialog"]` visible, đọc ngay `activeElement`, lớp `ant-zoom-appear-active`, `getAnimations()`, rồi nhấn `Escape` ngay — **không chèn sleep**. Nếu `rc-dialog` chưa nhận focus nên chưa đóng, JSON ghi nhận `finding` rõ ràng để chuyển quyết định riêng cho chủ sở hữu `src/shared/ui/ActionModal.tsx`.
  2. **Sau khi focus thật vào `.ant-modal-wrap` (`afterRealFocus`):** chờ bằng `waitForFunction` tín hiệu focus thật, nhấn `Escape`, xác nhận đóng và chờ focus trả về đúng nút mở (`document.activeElement === trigger`).
- **Lưu ý phạm vi:** Nếu sản phẩm yêu cầu nhấn `Escape` đóng modal **ngay trong ~220–300ms khi animation mở đang chạy** (trước khi `rc-dialog` chuyển focus vào `sentinelStart`), cần sửa riêng `src/shared/ui/ActionModal.tsx` (ngoài phạm vi P5C).

## 6. Ghi nhận bảng SLA cuộn ngang có chủ đích (`1366x768`)

Đối chiếu mã nguồn thực tế:
- `src/features/tickets/components/queue/AgentQueueTable.tsx` (route `/agent-workspace`): có cột `SLA` và cấu hình `scroll={{ x: 'max-content' }}`.
- `src/features/reports/components/ReportSections.tsx` (route `/reports`): thẻ `SlaPerformanceCard` (`.rp-sla-card`) là lưới KPI card (không phải bảng); 4 bảng phân bổ và 1 bảng AI band dùng `scroll={{ x: 'max-content' }}`.
- Suite `sla-scroll` giữ nguyên hành vi cuộn ngang có chủ đích (`overflow-x: auto|scroll`), không báo lỗi nhầm là tràn trang, và kiểm tra tại `1366x768` xem cột cuối có thể tiếp cận bằng bàn phím (`el.focus()` + `End`/`ArrowRight`, fallback kiểm tra phần tử focusable cuối trong bảng). Nếu container `.ant-table-content` chưa có `tabindex="0"` và không có nút/link ở cuối bảng thì báo `lastColumnAccessibleByKeyboard: false` để chủ dự án đánh giá thêm.

## 7. Giới hạn của đợt preflight này

1. **Chưa chạy browser / Playwright / Vitest / build** theo đúng ràng buộc đợt 1 (tránh tranh chấp khi coordinator đang chạy full suite).
2. **Chưa xác minh runtime của bộ harness** trên Chromium thật — các selector, luồng click `Users/Departments`, `Escape` pre-focus, `sla-scroll` và contrast cần được reviewer chạy thực tế sau khi có bản build ổn định.
3. **`RagCitationList` cô lập và RAG `Answered`:** không nằm trong P5C (`routeRagResult = null`); thuộc phạm vi P6.
4. **Live stack (`5173`, `5000`, `8000`, DB, AI):** không kiểm tra trong harness fixture này.
5. **Tương phản từng trạng thái phụ của P7B** (như sidebar thu gọn, toàn bộ state loading/error/empty của từng trang hoặc kiểm tra trực quan từng ảnh PNG) hiện chưa bao phủ hết trong `a11y`; P7B cần mở rộng thêm case nếu yêu cầu đo DOM tự động cho tất cả trạng thái đó.
6. **Phụ thuộc `e2e/fixtures.ts`:** do yêu cầu không sửa `e2e/fixtures.ts` và không cần compiler TS để chạy `node --check`, `fixtures.mjs` sao chép tối thiểu shape tương thích từ `e2e/fixtures.ts` & `tests/fixtures.ts`. Nếu `e2e/fixtures.ts` hoặc OpenAPI backend đổi sau P6, cần đồng bộ lại `fixtures.mjs`.
