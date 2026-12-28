# Báo cáo Vòng sửa 1 P0–P4 (FE tối thiểu)

- **Phạm vi:** 5 tệp mã/test FE (`src/features/tickets/styles.css`, `src/app/styles/base.css`, `src/app/pages/landing/HeroSection.tsx`, `src/app/pages/landing/landing.css`, `src/app/pages/LandingPage.test.tsx`). Không đổi nghiệp vụ/API, không chạm `docs/design/p0-p4-final-evidence/`, không dùng cổng live (`5173`/`5000`/`8000`/`4173`), không thao tác Git ghi.
- **Node:** `v22.24.0`.

## Nguyên nhân gốc & diff tối thiểu

1. **`A11Y-01` (P1) — `src/features/tickets/styles.css:68-79`:**
   - **Nguyên nhân:** Sau khi nhập nội dung, React chuyển `disabled` từ `true` → `false`, nhưng `.ant-btn` có `transition: 0.22s cubic-bezier(0.2, 0, 0, 1)` nên tại `t=0ms` trình duyệt vẫn đang nội suy từ màu disabled của AntD (`rgba(32,40,33,0.25)` trên `rgba(32,40,33,0.04)` = **1.65:1 light**; `rgba(238,242,247,0.25)` trên `rgba(238,242,247,0.08)` = **2.09:1 dark**). Ngoài ra, `:hover` trước đây bị rule `.ant-btn-variant-solid:not(:disabled):not(.ant-btn-disabled):hover` của AntD ghi đè sang nền xanh lá.
   - **Sửa:** Nâng độ ưu tiên selector thành `.ant-btn.ant-btn-primary.tk-btn-internal:not(:disabled):not(.ant-btn-disabled)` (và `:hover`, `:active`) với `background: var(--accent)` / `var(--accent-hover)`, `border-color: var(--accent-ink)`, `color: var(--on-accent)`, và `transition: none` khi enabled. Giữ nguyên trạng thái `disabled` của AntD và `outline` focus-visible (`2px solid var(--focus-ring)`).

2. **`MOTION-01` (P2) — `src/app/styles/base.css:86`:**
   - Đổi `animation-duration: 0.01ms !important;` sang `animation-duration: 0s !important;` (đã quét toàn `src/`: không có `animationend`/`onAnimationEnd`).

3. **`CONTENT-01` (P2) — `src/app/pages/landing/HeroSection.tsx` & `landing.css`:**
   - Thay 3 dòng ticket mẫu (`IT-1042`, `IT-1041`, `IT-1039`, tiêu đề, mốc thời gian) và giá trị gợi ý AI cứng bằng **bố cục minh họa trừu tượng** (thanh wireframe + nhãn trạng thái `Đang xử lý` / `Đã gửi` / `Đã giải quyết` + nhãn chung `Vùng gợi ý phân loại AI — Chờ IT duyệt`, caption `Minh họa bố cục giao diện — không chứa dữ liệu ticket thật`).
   - Giữ `aria-hidden="true"`, giữ mascot Futami và giữ kiểm thử `screen.getByText('Đang xử lý').closest('[aria-hidden="true"]')`. Thêm assertion chặn `\bIT-\d+\b` và `phút trước|giờ trước` trong `src/app/pages/LandingPage.test.tsx`.

## Số đo DOM Chromium trên `dist/` mới (cổng tạm `4187`, đã tắt sau khi đo)

### Nút “Lưu ghi chú nội bộ” (`.tk-btn-internal`)

| Chế độ | Trạng thái | Foreground | Background | Border | Outline | Transition | Tương phản |
| --- | --- | --- | --- | --- | --- | --- | ---: |
| light | `disabled-before-fill` | `rgba(32, 40, 33, 0.25)` | `rgba(32, 40, 33, 0.04)` | `rgb(119, 133, 121)` | `none` | `0.22s ...` | 1.65:1 *(disabled)* |
| light | `enabled-t0` | `rgb(44, 35, 9)` | `rgb(255, 220, 102)` | `rgb(104, 75, 9)` | `none` | `none` | **11.60:1** |
| light | `enabled-t300` | `rgb(44, 35, 9)` | `rgb(255, 220, 102)` | `rgb(104, 75, 9)` | `none` | `none` | **11.60:1** |
| light | `hover` | `rgb(44, 35, 9)` | `rgb(245, 206, 81)` | `rgb(104, 75, 9)` | `none` | `none` | **10.23:1** |
| light | `focus-visible` | `rgb(44, 35, 9)` | `rgb(245, 206, 81)` | `rgb(104, 75, 9)` | `rgb(33, 102, 71) solid 2px` | `none` | **10.23:1** |
| dark | `disabled-before-fill` | `rgba(238, 242, 247, 0.25)` | `rgba(238, 242, 247, 0.08)` | `rgb(123, 138, 161)` | `none` | `0.22s ...` | 2.09:1 *(disabled)* |
| dark | `enabled-t0` | `rgb(44, 35, 9)` | `rgb(242, 207, 112)` | `rgb(243, 213, 135)` | `none` | `none` | **10.31:1** |
| dark | `enabled-t300` | `rgb(44, 35, 9)` | `rgb(242, 207, 112)` | `rgb(243, 213, 135)` | `none` | `none` | **10.31:1** |
| dark | `hover` | `rgb(44, 35, 9)` | `rgb(255, 226, 152)` | `rgb(243, 213, 135)` | `none` | `none` | **12.27:1** |
| dark | `focus-visible` | `rgb(44, 35, 9)` | `rgb(255, 226, 152)` | `rgb(243, 213, 135)` | `rgb(165, 228, 191) solid 2px` | `none` | **12.27:1** |

### Reduced motion (`/` — `1440×900`, `prefers-reduced-motion: reduce`)
- Tổng phần tử đo: **381**.
- `animationDurations`: `["0s"]` (0 phần tử khác `0s`).
- `transitionDurations`: `["0s"]` (0 phần tử khác `0s`).

### Trang chủ `/` (`360×800`, `1440×900` × `light`/`dark`)
- Cả 4 tổ hợp: `scrollWidth === innerWidth` (`overflow: false`), `hasFakeTicketIdsInBody: false`, `hasFakeTicketIdsInDom: false`, `hasFakeTimestamps: false`, `hasAriaHiddenPreview: true`, `comingSoonCount: 2`.

## Kết quả kiểm tra
- `npx eslint src/app/pages/landing/HeroSection.tsx src/app/pages/LandingPage.test.tsx --max-warnings=0`: **PASS** (`EXIT=0`)
- `npm run arch:check`: **PASS** (`EXIT=0`)
- `npx tsc --noEmit -p tsconfig.app.json` / `tsconfig.test.json` / `tests/contracts/tsconfig.json`: **3/3 PASS** (`EXIT=0`)
- `npm run build` (`tsc -b && vite build`): **PASS** (`EXIT=0`, 12.81s; chunk lớn nhất vẫn 783.13 kB)
- `git diff --check` (5 tệp đã sửa): **PASS** (`EXIT=0`)
- `npx vitest run src/app/pages/LandingPage.test.tsx src/features/tickets/pages/TicketWorkspacePage.test.tsx --maxWorkers=1 --reporter=verbose`: **2/2 files, 23/23 tests PASS** (`EXIT=0`)
- Bằng chứng lưu riêng tại `docs/design/p0-p4-fix-round1-evidence/` (`measurements.json`, `summary.md`, `screenshots/*.png`).

## Phần còn mở (chưa sửa trong vòng tối thiểu này — đề nghị ThapCam_Bot / Codex lưu ý)
- **`SCOPE-01` (P2):** Chờ xác nhận allowlist cho `public/supportflow-favicon.svg` và `public/supportflow-mascot.svg` (từ vòng trước).
- **Quan sát mới ngoài phạm vi (workspace sidebar):** Trong `screenshots/internal-note-enabled-light.png` và `dark.png`, thẻ nhãn đội `"Hàng đợi phân loại chung (Triage)"` ở khối **Phân công** tràn ngang ra khỏi card hẹp trên `1366×768`. Chưa chạm vì ngoài yêu cầu vòng sửa 1.
- **Chưa chạy lại ở lượt này (giao Codex kiểm chứng lại):** Full Vitest 93 tệp, toàn bộ Playwright E2E/route-budget, ma trận Chromium 7×3×3, đo contrast đầy đủ 3:1 viền/icon và AI/RAG/KB citation thực, live stack (đang do worker khác xử lý).
- Cảnh báo chunk `783.13 kB` theo dõi cho P5+.
