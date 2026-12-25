# Bằng chứng thực hiện S1 — Design Tokens (Futami × Linear)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_93550d8a53cc` / `ctx_db22f8b2db98`  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Model / Effort:** `gemini-helium` / `high` (phiên `agy` chính thức; được cấu hình theo dispatch preamble)  
**Git HEAD:** `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49` (`p0-dev-integration`). Không stage/commit/push/PR.

## Phạm vi S1 đã chỉnh sửa

Chỉ chỉnh các tệp liên quan đến design tokens, test theme và tài liệu/bằng chứng S1:

| Đường dẫn | Thay đổi |
| --- | --- |
| `src/app/styles/tokens.css` | Bổ sung nhóm primitive `--palette-*` theo đúng 10 hex gốc Futami × Linear; ánh xạ lại token ngữ nghĩa chế độ sáng (`--surface-subtle: #f4f8ed`, `--surface-hover: #ecf5ec`, `--text-primary: #202421`, `--text-muted: #49534c`, `--text-subtle: #526057`, `--border-default: #d4ddd3`, `--action-primary-hover: #184735`, `--action-primary-active: #153d2d`, `--action-primary-soft: #ecf5ec`, `--cta-bg: #205d43`, `--cta-hover: #184735`, `--cta-text: #fffefa`, `--accent-hover: #ffe893`, `--accent-soft: #fff1bd`, `--accent-mint: #9cd9b4`, `--accent-sky: #84c7ef`, `--accent-coral: #ff9387`, `--status-success-text: #216647`, `--status-success-bg: #ecf5ec`, `--status-warning-bg: #fff1bd`, `--status-danger-*: #aa3027/#8e261f/#731e18/#fff0ee`, `--status-info-text: #265579`, `--border-width: 1px`, shadows dùng `rgb(32 36 33 / ...)`). Chuyển chế độ tối từ navy `#101827` sang than mực ấm pha xanh rừng `#101311` (`#161a17`, `#1c211e`, `#222824`, `#1d3028`) với `mint #9cd9b4`, `yellow #ffdc66`, `sky #84c7ef`, `coral #ff9387`. Giữ nguyên toàn bộ alias cũ và quy tắc `prefers-reduced-motion`. |
| `src/app/providers/antTheme.ts` | Đồng bộ 1-1 bảng màu concrete `light` / `dark` và shadow với `tokens.css`. |
| `src/app/providers/ThemeModeProvider.tsx` | Cập nhật `THEME_COLORS.dark` thành `#101311` (khớp `--surface-page` tối); giữ `light: '#216647'`. |
| `src/app/providers/ThemeModeProvider.test.tsx` | Cập nhật kỳ vọng `meta[name="theme-color"]` tối `#101827` → `#101311`. |
| `src/app/providers/antTheme.test.tsx` | Bổ sung kiểm tra 10 primitive `--palette-*`, cặp tương phản `--cta-*`, `--palette-ink` trên `--palette-{mint,sky,coral}`, đồng bộ `borderRadius*`, `controlOutlineWidth`, `fontFamily`, `fontFamilyCode`. |
| `src/shared/brand/brand.css` | Đồng bộ fallback `--text-primary` từ `#202821` → `#202421`. |
| `docs/design/DESIGN_SYSTEM.md` | Cập nhật bảng ánh xạ Source Palette → Semantic Tokens, ghi chú alias cũ và CSP `script-src 'self'`. |
| `docs/design/s1-design-tokens-evidence/` | Lưu `baseline-git.txt`, `before/`, `after/` và `summary.md`. |

Không chỉnh logic nghiệp vụ, API, routing, auth, hay redesign Landing / Ticket Workspace / S2 / S3.

## Kiểm tra consumer cũ

Tất cả alias cũ đang được tiêu thụ trong `src/` (`--bg`, `--sf`, `--sf2`, `--sel`, `--tx`, `--tx2`, `--tx3`, `--bd`, `--bd2`, `--pr`, `--prh`, `--prs`, `--onpr`, `--ok`, `--oks`, `--wn`, `--wns`, `--er`, `--ers`, `--in`, `--sh`, `--note`, `--noteb`, `--bg-canvas`, `--bg-canvas-subtle`, `--ink`, `--ink-secondary`, `--ink-tertiary`, `--cta-bg`, `--cta-hover`, `--cta-text`, `--glass-*`, `--lp-*`) đều được giữ nguyên trong `tokens.css` và trỏ về token ngữ nghĩa mới.

## Kết quả kiểm chứng (Node v22.24.0 portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm run lint` (`eslint . --max-warnings=0`) | **PASS** | 0 lỗi, 0 cảnh báo |
| `npm run arch:check` | **PASS** | `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` | **PASS** | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` |
| Vitest liên quan (5 file) | **PASS (40/40)** | `antTheme.test.tsx`, `ThemeModeProvider.test.tsx`, `MainLayout.test.tsx`, `LandingPage.test.tsx`, `uiPrimitives.test.tsx` (20,38s) |
| `npm run build` | **PASS** | Build trong 8,06s; còn cảnh báo chunk sẵn có `index-B4JAohwn.js` (783,13 kB > 500 kB) |
| Playwright `s1-audit.mjs after` | **PASS** | 12/12 scenario không tràn ngang, không lỗi console, 0 lỗi tương phản; `systemSwitch` `dark -> light` PASS; `reducedMotion` (`0ms/0ms`, `none`, `0s`) PASS; `focusCheck` (`rgb(33, 102, 71) solid 2px`, offset `2px`) PASS |
| Playwright `e2e/responsive.spec.ts` | **PASS (35/35)** | 27,9s, gồm laptop/tablet/mobile keyboard light & dark |

## So sánh tương phản Before vs After

| Scenario | Before (fails / min) | After (fails / min) | Ghi chú |
| --- | --- | --- | --- |
| `landing-1366-light` | 0 / 5.93 (132 mẫu) | 0 / **6.15** (132 mẫu) | `meta=#216647`, `overflow=false` |
| `landing-1366-dark` | 0 / 6.48 (132 mẫu) | 0 / **6.55** (132 mẫu) | `meta=#101827` → `#101311`, `overflow=false` |
| `landing-390-light` | 0 / 5.93 (125 mẫu) | 0 / **6.15** (125 mẫu) | `overflow=false` |
| `landing-390-dark` | 0 / 6.48 (125 mẫu) | 0 / **6.55** (125 mẫu) | `overflow=false` |
| `login-1366-light` | 0 / 6.01 (7 mẫu) | 0 / **6.16** (7 mẫu) | `overflow=false` |
| `login-1366-dark` | 0 / 6.87 (7 mẫu) | 0 / **8.15** (7 mẫu) | `overflow=false` |
| `requester-1366-light` | 0 / 6.01 (15 mẫu) | 0 / **6.16** (26 mẫu) | Mock `after` sửa đúng `TicketDto` schema |
| `requester-1366-dark` | 0 / 6.87 (15 mẫu) | 0 / **7.50** (26 mẫu) | Mock `after` sửa đúng `TicketDto` schema |
| `requester-390-light` | 0 / 6.81 (10 mẫu) | 0 / **6.63** (21 mẫu) | Mock `after` sửa đúng `TicketDto` schema |
| `agent-1366-light` | 0 / 6.01 (26 mẫu) | 0 / **6.16** (44 mẫu) | Mock `after` sửa đúng `TicketDto` schema |
| `agent-1366-dark` | 0 / 6.87 (26 mẫu) | 0 / **7.50** (44 mẫu) | Mock `after` sửa đúng `TicketDto` schema |
| `agent-768-light` | 0 / 6.45 (22 mẫu) | 0 / **6.63** (40 mẫu) | Mock `after` sửa đúng `TicketDto` schema |

## Caveats (chuyển tiếp sang S2/S3, ngoài scope S1)

1. `src/app/pages/landing/landing.css:388` vẫn giữ literal `#e7f3e7` cho `.lp-mascot-plate` ở chế độ tối (giữ nguyên để không chạm Landing).
2. Không chèn inline `<script>` zero-FOUC vào `index.html` vì `nginx.conf` và `vercel.json` đang đặt CSP `script-src 'self'`.
3. Ở `after/requester-1366-light.png`, nhãn `• Đang xử lý` xuống 2 dòng trong bảng yêu cầu gần đây do `StatusTag.tsx` đặt inline `whiteSpace: 'normal'`.
4. Ở `after/agent-1366-light.png` và `dark.png`, cột `SLA` trong bảng hàng đợi cuộn nhẹ bên trong vùng bảng ở 1366px (trang ngoài không tràn ngang).
5. Chạy full Vitest 93/93 file chưa thực hiện lại trong S1 vì scope chỉ yêu cầu relevant Vitest; kết quả 670/670 trước S1 nằm tại `docs/design/s0-final-acceptance/round3-report.md`.
6. Vite vẫn cảnh báo chunk `index-B4JAohwn.js` > 500 kB (cảnh báo sẵn có từ baseline).
