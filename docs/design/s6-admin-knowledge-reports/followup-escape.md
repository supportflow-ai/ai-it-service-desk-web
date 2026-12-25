# Theo dõi caveat S6: `Escape` không đóng `ActionModal` tại `/support-teams` trong 3 giây

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_b0681ff7eed0` / `ctx_f50fde110d85`  
**Model / Effort:** `gemini-helium` / `high` (đã xác nhận theo cấu hình phiên và preamble)  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64`)  
**Phạm vi:** Điều tra caveat #2 và chẩn đoán chỉ đọc caveat #1 từ [`summary.md`](summary.md). Không sửa mã ứng dụng, không sửa component dùng chung, không thực hiện thao tác ghi Git.

## 1. Baseline & Chính sách Git

- **HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`
- **Branch:** `p0-dev-integration`
- **Working tree baseline:** `git status --short` có `110` dòng trước khi tạo tệp báo cáo này (so với `baseline-git.txt` lưu ở đầu S6).
- **Trạng thái tệp liên quan:**
  - `src/features/support-teams/components/SupportTeamFormDialog.tsx`: không có diff so với `HEAD`.
  - `src/features/support-teams/pages/TeamManagementPage.tsx`: đã có thay đổi từ S6 (lớp `.st-page`, hero, alert, layout).
  - `src/shared/ui/ActionModal.tsx`: đã có thay đổi từ đợt S2 trước S6 (`styles`, `aria-label`, `aria-busy`, `flexWrap`), vẫn giữ nguyên `open`, `onCancel={onClose}`, `destroyOnHidden={!confirm}` và mặc định `keyboard={true}`.
- **Thao tác Git:** Không stage / commit / push / PR / chỉnh lịch sử.

## 2. Kết luận chính

**Không phải hồi quy trong mã S6.** Đây là **race condition về thời điểm của harness `audit-s6.mjs`** tương tác trực tiếp với cơ chế mặc định của `antd@5.29.3` / `rc-dialog@9.6.0`:

1. `rc-dialog` chỉ gắn `onKeyDown={onWrapperKeyDown}` (nơi xử lý `KeyCode.ESC`) lên phần tử `.ant-modal-wrap` — **không** gắn lên `document` hay `window` (`node_modules/rc-dialog/es/Dialog/index.js`, dòng 135–138 và 182–183).
2. `rc-dialog` chỉ gọi `focusDialogContent()` để chuyển focus từ nút mở vào `sentinelStart` bên trong `.ant-modal-wrap` khi callback `onDialogVisibleChanged(true)` của `<CSSMotion>` (`rc-motion`) chạy — tức là **sau khi animation mở `ant-zoom-appear` kết thúc** (`node_modules/rc-dialog/es/Dialog/index.js`, dòng 79–81; `Content/index.js`, dòng 38–47).
3. Chủ đề ứng dụng (`src/app/providers/antTheme.ts`) đặt `motionDurationMid: '220ms'` và `motionDurationSlow: '220ms'` khi không bật `prefers-reduced-motion` (và `'0ms'` khi bật).
4. Trong `audit-s6.mjs` (dòng 489–502), script bấm `Tạo đội`, chờ `[role="dialog"]` xuất hiện, ngủ cứng `200ms`, chụp ảnh rồi nhấn `Escape` ngay. Nếu animation `antZoomIn` (`220ms`) chưa kết thúc lúc nhấn phím, `document.activeElement` vẫn là `<button>Tạo đội</button>` nằm **ngoài** `.ant-modal-wrap`, nên sự kiện `keydown` `Escape` nổi bọt thẳng lên `document` mà không đi qua `onWrapperKeyDown`, khiến modal không đóng.
5. Khi chờ animation kết thúc / focus đã vào trong `.ant-modal-wrap` (hoặc khi bật `reducedMotion: 'reduce'`, hoặc khi người dùng đã focus vào ô input trong modal), `Escape` **đóng modal ngay lập tức** và trả focus về đúng nút `Tạo đội`.

## 3. Bằng chứng tái lập thực nghiệm (Playwright, Node `v22.24.0` portable, cổng `4188`)

Đã chạy kịch bản `repro-escape.mjs` (tại thư mục scratch ngoài repo, không làm bẩn repo) trên bản build `vite preview` của repo:

| Kịch bản trên `/support-teams` | `activeElement` trước khi nhấn `Escape` | Nằm trong `.ant-modal-wrap`? | Trạng thái class `.ant-modal` | `closed` (trong 3s) | Ghi chú sự kiện `keydown` (`Escape`) |
| --- | --- | :---: | --- | :---: | --- |
| `wait-200ms-no-screenshot` (mô phỏng S6 khi animation chưa xong) | `BUTTON` (`Tạo đội`) | **Không** | `ant-modal ... ant-zoom-appear ant-zoom-appear-active ant-zoom` (`antFadeIn` ~216ms/220ms, `antZoomIn` ~183ms/220ms) | **`false`** | Bắn tới `doc-capture` (`targetInWrap: false`) và nổi tới `doc-bubble` không bị chặn; ~37ms sau animation xong focus mới nhảy vào `sentinelStart` và modal vẫn mở. |
| `audit-s6-exact-200ms-screenshot` | `DIV` (`sentinelStart`) | Có | `ant-modal ...` (đã hết `ant-zoom-appear-active`) | **`true`** | Thời gian chụp ảnh ở lượt này kéo dài qua mốc `220ms`, nên `Escape` đi qua `onWrapperKeyDown`, bị `stopPropagation()` và trả focus về nút `Tạo đội`. Giải thích vì sao lượt S6 chạy nhanh hơn bị `modalClosed: false`. |
| `poll-until-focus-in-wrap` | `DIV` (`sentinelStart`) | Có | `ant-modal ...` | **`true`** | Focus chuyển vào `.ant-modal-wrap` ở mốc **`287ms`** sau khi `[role="dialog"]` xuất hiện (**`493ms`** sau `click`). Đóng sạch và trả focus về `Tạo đội`. |
| `wait-600ms` | `DIV` (`sentinelStart`) | Có | `ant-modal ...` | **`true`** | Đóng sạch và trả focus về `Tạo đội`. |
| `wait-1000ms` | `DIV` (`sentinelStart`) | Có | `ant-modal ...` | **`true`** | Đóng sạch và trả focus về `Tạo đội`. |
| `focus-input-then-escape` (click `Mã đội`) | `INPUT` | Có | `ant-modal ...` | **`true`** | Đóng sạch và trả focus về `Tạo đội`. |
| `reduced-motion-200ms` | `DIV` (`sentinelStart`) | Có | `ant-modal ...` (0 animation) | **`true`** | Với `prefers-reduced-motion: reduce`, duration bằng `0ms` nên focus vào modal ngay; `Escape` đóng ngay. |
| `edit-dialog-200ms-then-focus` (`Sửa đội Mạng & Hạ tầng`) | Lúc 200ms: `BUTTON` (`Sửa`) → sau đó click `Tên đội`: `INPUT` | Không → Có | Lúc 200ms còn `ant-zoom-appear-active` (`antZoomIn` ~166ms/220ms) | **`false` → `true`** | Tái lập giống hệt modal Tạo đội: lỗi ở 200ms khi focus còn trên nút `Sửa`, đóng bình thường sau khi focus vào ô `Tên đội`. |

*Ghi chú trung thực:* Hai script phụ (`repro-matrix.mjs` trên cổng `4189` và `repro-control.mjs` trên cổng `4190`) nhằm đối chứng lặp lại và kiểm tra runtime trên `Modal` thuần ở `/admin-panel` bị treo quá 60s khi khởi chạy và đã được hủy; do đó tài liệu này không ghi nhận số đo runtime cho `/admin-panel`. Kết luận chung cho `Modal`/`rc-dialog` dựa trực tiếp trên mã nguồn `node_modules/rc-dialog@9.6.0`.

## 4. Xác nhận phạm vi & Không sửa đổi ngoài allowlist

- `src/features/support-teams/styles.css` khoanh vùng hoàn toàn trong `.st-page`, không tác động portal `.ant-modal` hay biến thời lượng chuyển động.
- `SupportTeamFormDialog.tsx` không ghi đè `onKeyDown`, không đặt `keyboard={false}` và không giữ focus.
- Vì đây không phải hồi quy của S6, **không chỉnh sửa** `src/shared/ui/ActionModal.tsx`, `src/app/providers/antTheme.ts` hay bất kỳ tệp nào ngoài allowlist; giữ nguyên 100% API, logic nghiệp vụ và phân quyền.
- `audit-s6.mjs` được giữ nguyên như bằng chứng lịch sử của lượt S6; nếu tái chạy audit sau này, nên thay `waitForTimeout(200)` trước `Escape` bằng bước chờ focus vào `.ant-modal-wrap` (tương tự cách `src/shared/ui/uiPrimitives.test.tsx` dòng 95 đang chờ `dialog.contains(document.activeElement)`).
- **Lưu ý phối hợp (tùy chọn cho chủ sở hữu `shared/ui`):** Nếu yêu cầu UX muốn `Escape` đóng được `ActionModal` **ngay cả trong khoảng ~220–300ms khi animation mở đang chạy** (trước khi `rc-dialog` chuyển focus vào `sentinelStart`), cần xử lý ở component dùng chung `src/shared/ui/ActionModal.tsx` (ví dụ listener `keydown` `Escape` ở cấp `document` chỉ khi `open === true` và modal ở trên cùng), nằm ngoài phạm vi S6 và cần điều phối riêng.

## 5. Kết quả kiểm thử (Node `v22.24.0` portable)

| Bộ kiểm tra | Kết quả | Chi tiết |
| --- | --- | --- |
| Vitest `src/shared/ui/uiPrimitives.test.tsx` | **PASS (9/9)** | `1504ms` (bao gồm test đóng `ActionModal` bằng `Escape` và trả focus) |
| Vitest `src/features/support-teams/pages/TeamManagementPage.test.tsx` | **PASS (7/7)** | `70352ms` (tổng 2 tệp Vitest: **16/16 passed** trong `77.60s`) |
| Playwright E2E `e2e/support-teams.spec.ts` (`playwright.s6.config.ts`, cổng `4187`, `workers: 1`) | **PASS (3/3)** | `1.2m` (`Admin sees the support teams...`, `Admin creates a team...`, `creating a team with a code already in use...`) |

## 6. Chẩn đoán chỉ đọc: lỗi TS contract ở `SupportFlowMascot.tsx`

- Lệnh kiểm tra: `tsc -p tests/contracts/tsconfig.json` → **exit `2`**:
  `src/shared/brand/SupportFlowMascot.tsx(10,27): error TS2339: Property 'env' does not exist on type 'ImportMeta'.`
- Chuỗi import xác minh bằng mã nguồn:
  `tests/contracts/auth-contracts.ts` → `src/features/auth/index.ts` → `pages/lazyPages` → `LoginPage` / `RegisterPage` / `ForgotPasswordPage` → `src/features/auth/components/AuthShell.tsx` → `src/shared/brand/index.ts` → `src/shared/brand/SupportFlowMascot.tsx` (`import.meta.env.BASE_URL`).
- Nguyên nhân gốc: `tests/contracts/tsconfig.json` đặt `"types": []` nên không nạp kiểu `vite/client` cho `import.meta.env`. `SupportFlowMascot` chỉ được import tại `src/app/pages/landing/HeroSection.tsx` và `src/features/auth/components/AuthShell.tsx`.
- **Kết luận:** **Không** do bất kỳ import nào từ S6 gây ra. Giữ nguyên chỉ chẩn đoán, không sửa.
