# Hướng dẫn giao diện hiện hành

Nguồn màu và khoảng cách là [tokens.css](../src/app/styles/tokens.css). Xem quy tắc trong [AGENTS.md](../AGENTS.md). Kiểm tra thay đổi ở cả hai chế độ và điều hướng bàn phím.

Biểu tượng chuyển nhóm dùng `--pr`, nền phụ dùng `--sf2`. Dùng `App.useApp()` cho thông báo theo theme. Logo là liên kết về trang chủ có thể kích hoạt bằng bàn phím.

Phần bên dưới lưu thiết kế cũ để tra cứu. Khi có khác biệt, dùng bảng màu xanh trong bộ token hiện hành.

---

## Phụ lục lịch sử · HỆ THỐNG THIẾT KẾ MUJI SHOJI GLASS (TỐI GIẢN · KÍNH MỜ · 2 CHẾ ĐỘ SÁNG / TỐI)
## Tài liệu Tiêu chuẩn Giao diện & Trải nghiệm Người dùng (SupportFlow AI)

Phong cách **Muji Shoji Glass** kết hợp giữa triết lý tối giản của người Nhật (khoảng thở *Ma*, chất liệu mộc mạc, tĩnh lặng) với kỹ thuật khúc xạ kính mờ hiện đại (*Frosted PP* và khung cửa trượt *Shoji*).
Thay vì kính bóng loáng công nghệ lạnh, bề mặt kính ở đây có độ đục mịn (matte frosted), chuyển động trượt ngang/dọc êm và dừng dứt khoát không nảy lò xo, đồng thời chuyển mượt giữa hai không gian **Giấy Washi (Light)** và **Mực Sumi (Dark)**.

---

### 1. BẢNG MÀU CHUẨN 2 CHẾ ĐỘ (WCAG AA >= 6:1)

| Vai trò ngữ nghĩa | Chế độ Sáng — Washi Paper (`light`) | Chế độ Tối — Sumi Charcoal (`dark`) |
| :--- | :--- | :--- |
| **Nền Canvas gốc (`--bg-canvas`)** | Giấy ngà ấm `#f5f3ee` (không chói gắt) | Than mực ấm `#141311` (không đen tuyền) |
| **Bề mặt Nổi (`--bg-elevated`)** | Giấy bồi trắng ngà `#fbfaf7` | Gỗ mun ấm `#1c1a17` |
| **Chữ chính (`--ink`)** | Mực than `#1c1b18` (tương phản > 14:1) | Giấy gạo `#ece9e2` (tương phản > 13:1) |
| **Chữ phụ (`--ink-secondary`)** | Đá ấm `#59564f` (tương phản > 6:1) | Tro ấm `#a39f96` (tương phản > 6:1) |
| **Điểm nhấn Muji (`--accent`)** | Đỏ thẫm *Enji* `#8f2d27` (hoặc Rêu `#3f5a47`) | Đỏ đất ấm `#d9776c` (hoặc Rêu sáng `#88ab91`) |
| **Nút CTA chính (`--cta-bg` / `ink`)** | Nền than `#1c1b18`, Chữ giấy `#f5f3ee` | Nền giấy `#ece9e2`, Chữ than `#141311` |
| **Kính mờ Desktop (`--glass-bg`)** | `rgba(255, 253, 249, 0.72)` (Blur 16px) | `rgba(31, 29, 26, 0.74)` (Blur 16px) |
| **Kính đục Mobile (< 768px)** | `rgba(251, 250, 247, 0.94)` (Tắt Blur) | `rgba(28, 26, 23, 0.94)` (Tắt Blur) |
| **Viền kính mảnh (`--glass-border`)** | `rgba(28, 27, 24, 0.09)` | `rgba(236, 233, 226, 0.09)` |
| **Sương nền khúc xạ (`--mist-a / b`)**| Cát ấm `rgba(226, 217, 202, 0.72)` & Rêu nhạt | Gỗ tối `rgba(58, 51, 42, 0.62)` & Tro rêu |

---

### 2. BỘ DESIGN TOKENS CSS GỐC (`src/app/styles.css` hoặc `base.css`)

```css
:root,
[data-theme="light"] {
  color-scheme: light;

  /* Bề mặt & Chữ (WCAG AA >= 6:1) */
  --bg-canvas: #f5f3ee;
  --bg-elevated: #fbfaf7;
  --ink: #1c1b18;
  --ink-secondary: #59564f;
  --ink-tertiary: #78746c;

  /* Điểm nhấn tiết chế (Muji Enji Crimson) */
  --accent: #8f2d27;
  --accent-soft: rgba(143, 45, 39, 0.1);
  --cta-bg: #1c1b18;
  --cta-ink: #f5f3ee;
  --cta-hover: #33312c;

  /* Trạng thái ngữ nghĩa */
  --success: #2f5d46;
  --success-soft: rgba(47, 93, 70, 0.1);
  --warning: #8a561a;
  --warning-soft: rgba(138, 86, 26, 0.1);
  --danger: #a62b24;
  --danger-soft: rgba(166, 43, 36, 0.1);

  /* Sương nền tạo chiều sâu */
  --mist-a: rgba(226, 217, 202, 0.72);
  --mist-b: rgba(215, 223, 212, 0.58);

  /* Vật liệu Kính Nhám Muji (Frosted PP / Shoji) */
  --glass-bg-desktop: rgba(255, 253, 249, 0.72);
  --glass-bg-mobile: rgba(251, 250, 247, 0.94);
  --glass-border: rgba(28, 27, 24, 0.09);
  --glass-border-strong: rgba(28, 27, 24, 0.16);
  --glass-specular: rgba(255, 255, 255, 0.85);
  --glass-sheen: rgba(255, 255, 255, 0.45);
  --glass-shadow:
    0 1px 0 var(--glass-specular) inset,
    0 14px 32px -18px rgba(28, 27, 24, 0.14),
    0 1px 2px rgba(28, 27, 24, 0.04);

  /* Chuyển động cửa trượt Shoji (êm, dứt khoát, không nảy lò xo) */
  --ease-shoji: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-silk: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-press: cubic-bezier(0.2, 0, 0, 1);

  /* Hình học gọn gàng */
  --radius-card: 16px;
  --radius-control: 10px;
  --radius-pill: 999px;
}

[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas: #141311;
  --bg-elevated: #1c1a17;
  --ink: #ece9e2;
  --ink-secondary: #a39f96;
  --ink-tertiary: #7d7970;

  --accent: #d9776c;
  --accent-soft: rgba(217, 119, 108, 0.15);
  --cta-bg: #ece9e2;
  --cta-ink: #141311;
  --cta-hover: #d8d4cb;

  --success: #7fb096;
  --success-soft: rgba(127, 176, 150, 0.14);
  --warning: #d8a665;
  --warning-soft: rgba(216, 166, 101, 0.14);
  --danger: #e27870;
  --danger-soft: rgba(226, 120, 112, 0.15);

  --mist-a: rgba(58, 51, 42, 0.62);
  --mist-b: rgba(42, 48, 43, 0.52);

  --glass-bg-desktop: rgba(31, 29, 26, 0.74);
  --glass-bg-mobile: rgba(28, 26, 23, 0.94);
  --glass-border: rgba(236, 233, 226, 0.09);
  --glass-border-strong: rgba(236, 233, 226, 0.18);
  --glass-specular: rgba(255, 248, 238, 0.08);
  --glass-sheen: rgba(255, 248, 238, 0.07);
  --glass-shadow:
    0 1px 0 var(--glass-specular) inset,
    0 18px 40px -18px rgba(0, 0, 0, 0.65),
    0 1px 2px rgba(0, 0, 0, 0.35);
}
```

---

### 3. CẤU HÌNH ÁNH XẠ ANT DESIGN 5 (`src/app/providers/AppProviders.tsx`)

```typescript
import type { ThemeConfig } from 'antd';
import { theme } from 'antd';

const mujiBaseComponents = {
  Button: {
    controlHeight: 38,
    borderRadius: 10,
    fontWeight: 500,
  },
  Card: {
    borderRadiusLG: 16,
  },
  Input: {
    controlHeight: 40,
    borderRadius: 10,
  },
  Select: {
    controlHeight: 40,
    borderRadius: 10,
  },
};

export const mujiLightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: '#8f2d27',
    colorBgBase: '#f5f3ee',
    colorBgLayout: '#f5f3ee',
    colorBgContainer: '#fbfaf7',
    colorBgElevated: '#fbfaf7',
    colorTextBase: '#1c1b18',
    colorTextSecondary: '#59564f',
    colorBorder: 'rgba(28, 27, 24, 0.12)',
    colorBorderSecondary: 'rgba(28, 27, 24, 0.08)',
    borderRadius: 10,
    fontFamily: '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  components: {
    ...mujiBaseComponents,
    Table: {
      headerBg: 'rgba(28, 27, 24, 0.04)',
      headerColor: '#1c1b18',
      rowHoverBg: 'rgba(143, 45, 39, 0.04)',
      borderRadius: 12,
    },
  },
};

export const mujiDarkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#d9776c',
    colorBgBase: '#141311',
    colorBgLayout: '#141311',
    colorBgContainer: '#1c1a17',
    colorBgElevated: '#24211d',
    colorTextBase: '#ece9e2',
    colorTextSecondary: '#a39f96',
    colorBorder: 'rgba(236, 233, 226, 0.12)',
    colorBorderSecondary: 'rgba(236, 233, 226, 0.08)',
    borderRadius: 10,
    fontFamily: '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  components: {
    ...mujiBaseComponents,
    Table: {
      headerBg: 'rgba(236, 233, 226, 0.04)',
      headerColor: '#ece9e2',
      rowHoverBg: 'rgba(217, 119, 108, 0.08)',
      borderRadius: 12,
    },
  },
};
```

---

### 4. CƠ CHẾ SÁNG / TỐI CHỐNG NHÁY TRANG (ZERO-FOUC) CHO VITE SPA

Chèn đoạn script nội tuyến sau ngay trong thẻ `<head>` của `index.html` trước khi tải các file bundle:

```html
<script>
  (function() {
    try {
      var saved = localStorage.getItem('theme-mode');
      var prefDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      var resolved = (saved === 'dark' || (saved === 'system' && prefDark) || (!saved && prefDark)) ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.style.colorScheme = resolved;
    } catch (e) {}
  })();
</script>
```

---

### 5. QUY TẮC HIỆU NĂNG KÍNH & CHUYỂN ĐỘNG CỬA TRƯỢT SHOJI

1. **Chiến lược Kính Thích ứng (Responsive Glass Fallback)**:
   - Trên Desktop (`>= 768px`): Áp dụng `backdrop-filter: blur(16px) saturate(1.25)`.
   - Trên Mobile (`< 768px`): **Tắt hoàn toàn `backdrop-filter`**, dùng nền bán đục `rgba(251, 250, 247, 0.94)` (Light) và `rgba(28, 26, 23, 0.94)` (Dark) để đảm bảo cuộn mượt 60fps trên di động.
2. **Quy tắc Chuyển động Cửa trượt Shoji (Shoji Slide Curves)**:
   - Toàn bộ transition chuyển tab, mở modal, hoặc trượt indicator dùng duy nhất:
     `--ease-shoji: cubic-bezier(0.16, 1, 0.3, 1)` (vào dứt khoát, giảm tốc êm, không nảy lò xo).
   - Tuyệt đối cấm `transition: all`. Chỉ animate `transform` và `opacity`.
3. **Thanh Chỉ báo Trượt Shoji (`useSlidingIndicator`)**:
   - Sử dụng phần tử `<span className="slide-indicator" aria-hidden="true" />` trượt bằng `transform: translate3d(x, y, 0)`.
   - Lần tải đầu tiên đặt `transitionDuration: 0s` để ngăn chặn layout shift (zero layout shift).
4. **Hỗ trợ Giảm chuyển động (`prefers-reduced-motion: reduce`)**:
   - Khi người dùng bật tính năng giảm chuyển động trong hệ điều hành, đặt toàn bộ thời gian transition về `0s` và tắt hoàn toàn hiệu ứng chuyển động.
