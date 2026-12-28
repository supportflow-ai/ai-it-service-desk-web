# Hệ token SupportFlow Web (S1 — Futami × Linear)

Bộ token S1 bám trực tiếp bảng màu gốc Futami × Linear từ `sf-home-v2-931c.html`, `sf-auth-854c.html`, `sf-roles-6c2a.html`, `sf-ticket-70e3.html` và `sf-futami-712a.html`. Chế độ sáng dùng nền cream ấm `#fffefa` và xanh lá `#216647`; chế độ tối dùng than mực ấm pha xanh rừng `#101311` (thay nền navy cũ `#101827`) và xanh mint `#9cd9b4` để thống nhất bản sắc và giữ độ tương phản WCAG. Các token áp dụng đồng bộ cho giao diện tự viết (`tokens.css`) và Ant Design 5 (`antTheme.ts`). [Kiểm kê màn hình](SCREEN_INVENTORY.md#năm-prototype-được-duyệt)

## Ánh xạ Source Palette → Semantic Tokens

| Source primitive | Hex gốc | Token ngữ nghĩa (Light) | Token ngữ nghĩa (Dark) | Vai trò và ghi chú tương phản |
| --- | --- | --- | --- | --- |
| `--palette-cream` | `#fffefa` | `--surface-page`, `--on-primary`, `--cta-text` | — | Nền trang sáng và chữ trên nền xanh đặc |
| `--palette-ink` | `#202421` | `--text-primary`, `--on-accent` | `--on-primary`, `--on-accent`, `--cta-text` | Mực chữ chính sáng (15,58:1 trên cream), chữ trên nút vàng/mint/sky/coral |
| `--palette-green` | `#216647` | `--action-primary`, `--focus-ring`, `--status-success-text` | — | Trục thao tác chính, focus ring, thành công (6,16–6,87:1 trên nền sáng) |
| `--palette-cta` | `#205d43` | `--cta-bg` | — | Nút/dải CTA đậm (7,68:1 với `--cta-text` `#fffefa`) |
| `--palette-yellow` | `#ffdc66` | `--accent` | `--accent`, `--accent-ink`, `--status-warning-text` | Điểm nhấn vàng; chữ dùng `--on-accent` `#202421` (11,74:1). Trên nền sáng tối đa hóa chữ nhấn bằng `--accent-ink` `#684b09` |
| `--palette-mint` | `#9cd9b4` | `--accent-mint` | `--action-primary`, `--cta-bg`, `--status-success-text` | Bề mặt mint sáng (`--palette-ink` 9,73:1); trục thao tác và thành công chế độ tối (9,30–11,57:1) |
| `--palette-pale-cream` | `#f4f8ed` | `--surface-subtle`, `--status-neutral-bg` | — | Vùng nền phụ và phân nhóm |
| `--palette-pale-mint` | `#ecf5ec` | `--surface-hover`, `--action-primary-soft`, `--status-success-bg` | — | Nền hover, chọn nhẹ và badge thành công |
| `--palette-sky` | `#84c7ef` | `--accent-sky` | `--status-info-text` | Nhấn thông tin sáng (8,53:1 với ink); chữ thông tin tối (8,16–10,15:1) |
| `--palette-coral` | `#ff9387` | `--accent-coral` | `--status-danger-text` | Nhấn cảnh báo sáng (7,32:1 với ink); chữ lỗi/nguy hiểm tối (7,00–8,70:1) |

### Sắc thái phái sinh để đạt WCAG AA

Chỉ suy từ chính các họ màu gốc trên (không thêm màu ngoại lai hay gradient bóng):
- **Light neutral & border:** `--surface-raised/elevated: #ffffff`, `--text-muted: #49534c`, `--text-subtle: #526057`, `--border-default: #d4ddd3`, `--border-strong: #778579` (viền điều khiển ≥ 3,48:1 trên mọi nền sáng).
- **Light state hover/active/soft:** `--action-primary-hover: #184735`, `--action-primary-active: #153d2d`, `--accent-hover: #ffe893`, `--accent-soft: #fff1bd`, `--accent-ink: #684b09`, `--status-warning-text: #734c0d`, `--status-warning-bg: #fff1bd`, `--status-danger-text: #aa3027`, `--status-danger-hover: #8e261f`, `--status-danger-active: #731e18`, `--status-danger-bg: #fff0ee`, `--status-info-text: #265579`, `--status-info-bg: #e7f2f9`, `--note: #fff9e9`, `--noteb: #e2c579`.
- **Dark charcoal surfaces:** `--surface-page: #101311`, `--surface-raised: #161a17`, `--surface-elevated: #1c211e`, `--surface-subtle: #222824`, `--surface-hover: #1d3028`, `--text-primary: #f0f2ee`, `--text-muted: #bcc4bc`, `--text-subtle: #a3aea4`, `--border-default: #2f3832`, `--border-strong: #758077` (viền điều khiển ≥ 3,39:1 trên mọi nền tối).
- **Dark state hover/active/soft:** `--action-primary-hover: #b3e4c6`, `--action-primary-active: #84cfa2`, `--action-primary-soft: #1d352a`, `--focus-ring: #b3e4c6`, `--accent-hover: #ffe893`, `--accent-soft: #342c17`, `--status-success-bg: #1a3126`, `--status-warning-bg: #342c17`, `--status-danger-hover: #ffaead`, `--status-danger-active: #ff7a6b`, `--status-danger-bg: #3b2120`, `--status-info-bg: #1b2f3d`, `--note: #2b2418`, `--noteb: #806839`.

## Bảng màu và bề mặt ngữ nghĩa

| Vai trò | Token CSS | Cách dùng |
| --- | --- | --- |
| Bề mặt | `--surface-page`, `--surface-raised`, `--surface-elevated`, `--surface-subtle`, `--surface-hover` | Nền trang, thẻ và trường nhập, overlay, vùng phân nhóm, phản hồi khi rê chuột |
| Chữ | `--text-primary`, `--text-muted`, `--text-subtle` | Nội dung chính, mô tả, metadata và placeholder |
| Viền | `--border-width`, `--border-default`, `--border-strong` | Độ dày 1 px; dùng viền mặc định để phân vùng, viền mạnh khi cần nhận diện trường nhập hay điều khiển (≥ 3:1) |
| Thao tác | `--action-primary`, `--action-primary-hover`, `--action-primary-active`, `--action-primary-soft`, `--on-primary`, `--cta-bg`, `--cta-hover`, `--cta-text` | Dùng `--on-primary` trên nút đặc. Dùng `--action-primary` cho liên kết/active trên nền trung tính. Dùng nhóm `--cta-*` cho CTA chính đậm (`#205d43` sáng / `#9cd9b4` tối). |
| Điểm nhấn | `--accent`, `--accent-hover`, `--on-accent`, `--accent-soft`, `--accent-ink`, `--accent-mint`, `--accent-sky`, `--accent-coral` | Dùng vàng/mint/sky/coral làm nền nhấn với `--on-accent` / `--palette-ink`. Dùng `--accent-ink` cho chữ hoặc viền có ý nghĩa trên nền sáng hay `--accent-soft`. |
| Trạng thái | `--status-{success,warning,danger,info,neutral}-{text,bg}` | Ghép chữ và nền cùng trạng thái. Dùng thêm nhãn chữ hoặc biểu tượng có tên truy cập. Nút nguy hiểm có thêm `--status-danger-hover` và `--status-danger-active`. |
| Focus | `--focus-ring`, `--focus-width`, `--focus-offset` | Viền 2 px, cách thành phần 2 px cho focus bàn phím trên nền trung tính. Tạo khoảng hở để viền focus rõ trên nút đặc và tránh vùng chứa cắt mất viền. |

### Tương thích consumer cũ (alias)

Toàn bộ alias cũ được giữ nguyên để không làm vỡ consumer hiện hữu:
- Nhóm ngắn: `--bg`, `--sf`, `--sf2`, `--sel`, `--tx`, `--tx2`, `--tx3`, `--bd`, `--bd2`, `--pr`, `--prh`, `--prs`, `--onpr`, `--ok`, `--oks`, `--wn`, `--wns`, `--er`, `--ers`, `--in`, `--sh`, `--note`, `--noteb`.
- Nhóm canvas/glass/landing: `--bg-canvas`, `--bg-canvas-subtle`, `--ink`, `--ink-secondary`, `--ink-tertiary`, `--cta-bg`, `--cta-hover`, `--cta-text`, `--glass-bg-desktop`, `--glass-bg-subtle`, `--glass-border`, `--glass-specular`, `--glass-shadow`, `--glass-shadow-hover`, `--glass-blur`, `--lp-*`.

Các cặp chữ và nền đều đạt tối thiểu 4,5:1 cho chữ cỡ thường; viền điều khiển và focus ring đạt tối thiểu 3:1 trên mọi nền trung tính. Bề mặt trong suốt, nội dung trên ảnh và các phần có tùy biến màu cần tiếp tục đo lại theo từng màn khi rollout S2/S3.

## Chữ, kích thước và chuyển động

| Nhóm | Token và giá trị |
| --- | --- |
| Font | `--font-body` dùng Be Vietnam Pro cho UI và tiếng Việt, `--font-mono` dùng IBM Plex Mono cho mã phiếu, số liệu và mã nguồn. Font được nạp cục bộ bằng `@fontsource`. |
| Kiểu chữ | `--font-size-sm/base/lg` tương ứng 12/14/16 px ở cỡ gốc mặc định. `--line-height-compact` và `--line-height-base` lần lượt khoảng 1,4 và 1,57. `--weight-medium` và `--weight-semibold` lần lượt là 500 và 600. |
| Khoảng cách | `--space-1/2/3/4/5/6/8` tương ứng 4/8/12/16/20/24/32 px (lưới 4 px). |
| Viền & Bo góc | `--border-width: 1px`; `--radius-sm/base/lg` tương ứng 4/6/8 px; `--radius-pill: 999px` cho nhãn ngắn. |
| Bóng | `--shadow-raised` cho lớp nổi nhẹ, `--shadow-overlay` cho lớp chồng như menu hoặc popover (sáng dùng `rgb(32 36 33 / ...)`, tối dùng `rgb(0 0 0 / ...)`). |
| Chuyển động | `--motion-fast: 140ms`, `--motion-base: 220ms`, `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`, `--ease-fluid: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-silk: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-micro: var(--ease-standard)`. |

Ưu tiên chuyển màu, opacity hoặc transform khi chuyển động giúp người dùng nhận biết kết quả. Khi `prefers-reduced-motion: reduce` bật, CSS đưa `--motion-fast` và `--motion-base` về `0ms`, `base.css` tắt animation/transition/scroll-behavior, và `AppProviders` cập nhật `motion: false` cho Ant Design.

## Tích hợp và bảo trì

- `ThemeModeProvider` lưu lựa chọn sáng hoặc tối trong `supportflow.theme`. Chế độ `system` xóa khóa và theo dõi `prefers-color-scheme` theo thời gian thực. `html[data-theme]`, `color-scheme` và `meta[name="theme-color"]` (`#216647` sáng / `#101311` tối) được cập nhật trong `useLayoutEffect`.
- Không chèn inline `<script>` zero-FOUC vào `index.html` vì `nginx.conf` và `vercel.json` áp dụng CSP `script-src 'self'`.
- UI tự viết tiêu thụ custom properties hoặc utility sẵn có từ [tokens.css](../../src/app/styles/tokens.css) và [base.css](../../src/app/styles/base.css). Thành phần Ant Design kế thừa `ConfigProvider` từ [AppProviders.tsx](../../src/app/providers/AppProviders.tsx).
- [antTheme.ts](../../src/app/providers/antTheme.ts) dùng giá trị cụ thể đồng bộ 1-1 với `tokens.css` để Ant Design tạo bảng màu. Khi đổi token, cập nhật cả hai nơi rồi chạy [kiểm thử theme](../../src/app/providers/antTheme.test.tsx).
- Khi áp dụng token vào từng màn ở các đợt tiếp theo (S2/S3), kiểm tra hover, focus bàn phím, selected, disabled, portal/modal và chuyển đổi hệ thống theo [checklist QA](QA_CHECKLIST.md).
