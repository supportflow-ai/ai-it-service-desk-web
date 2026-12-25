# Sửa lỗi TS2339 tại `SupportFlowMascot.tsx` trong kiểm tra type hợp đồng

Ngày thực hiện: 2026-12-23  
Repo: `ai-it-service-desk-web`  
Baseline HEAD: `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`  
Runtime: Node `v22.24.0` portable tại `C:\Users\ducan\AppData\Local\npm-cache\_npx\52027bd8fc0022aa\node_modules\node\bin\node.exe`  
Cấu hình model được báo cáo: `gemini-helium`, `effort=high` (nhãn hiển thị: `Gemini Helium (High)`).

## 1. Baseline trước khi sửa

- Trạng thái Git liên quan:
  - `src/shared/brand/SupportFlowMascot.tsx`: tệp untracked, **không tồn tại** tại `HEAD` (`git cat-file -e HEAD:src/shared/brand/SupportFlowMascot.tsx` trả mã thoát `128`).
  - `src/features/auth/components/AuthShell.tsx`: untracked.
  - `src/app/pages/landing/HeroSection.tsx`: modified.
  - `tests/contracts/tsconfig.json`: không thay đổi so với `HEAD`.
- SHA-256 baseline:
  - `src/shared/brand/SupportFlowMascot.tsx`: `649673B1ABEEAFA191689F517F3B7DED9722EA0C041350B77DE0C5E8DD4D9020` (17 dòng, CRLF).
  - `tests/contracts/tsconfig.json`: `180A560AD73D24EA76D2925BF23D8474DD49DEE5639644D549ED6AEF0226BBC6`.
- Kết quả baseline:
  - `tsc --noEmit -p tests/contracts/tsconfig.json`: **FAIL (exit 2)**  
    `src/shared/brand/SupportFlowMascot.tsx(10,27): error TS2339: Property 'env' does not exist on type 'ImportMeta'.`
  - `tsc -b`: **PASS (exit 0)**.
  - `tsc -p tsconfig.test.json --noEmit`: **PASS (exit 0)**.

## 2. Chẩn đoán nguyên nhân gốc

- `src/vite-env.d.ts` khai báo `/// <reference types="vite/client" />`, bổ sung `ImportMeta.env` (`ImportMetaEnv`, trong đó `BASE_URL: string`).
- `tsconfig.app.json` có `"include": ["src"]` và `tsconfig.test.json` kế thừa `tsconfig.app.json` với `"include": ["src", "tests", "e2e"]`, nên cả hai đều nạp `src/vite-env.d.ts`.
- `tests/contracts/tsconfig.json` là cấu hình độc lập, không kế thừa `tsconfig.app.json`, đặt `"types": []` và chỉ `"include": ["auth-contracts.ts", "ticket-contracts.ts"]` nên không nạp `vite/client` hay `src/vite-env.d.ts`.
- Xác nhận chuỗi import bằng `tsc --noEmit -p tests/contracts/tsconfig.json --explainFiles`:
  `tests/contracts/auth-contracts.ts` → `src/features/auth/index.ts` → `src/features/auth/pages/lazyPages.ts` → `LoginPage.tsx` / `RegisterPage.tsx` / `ForgotPasswordPage.tsx` → `src/features/auth/components/AuthShell.tsx` → `src/shared/brand/index.ts` → `src/shared/brand/SupportFlowMascot.tsx`.
- Lịch sử `tests/contracts/tsconfig.json`: được tạo với `"types": []` từ `e6186246` và được giữ nguyên khi bổ sung `jsx`, `paths`, `ticket-contracts.ts` ở `7d768d8c` và `14000580`.

## 3. Rà soát toàn bộ tham chiếu

### `SupportFlowMascot` / `shared/brand` / `supportflow-mascot.svg`
- `src/shared/brand/SupportFlowMascot.tsx`: định nghĩa và export `SupportFlowMascot`.
- `src/shared/brand/index.ts`: re-export `SupportFlowMascot`.
- `src/app/pages/landing/HeroSection.tsx`: `<SupportFlowMascot decorative className="lp-mascot" />`.
- `src/features/auth/components/AuthShell.tsx`: `<SupportFlowMascot className="sf-auth-mascot" decorative />`.
- `src/shared/brand/README.md`: tài liệu sử dụng.
- `src/app/styles.css`: `@import '../shared/brand/brand.css';`.
- Các nơi khác import từ `@/shared/brand` chỉ dùng `SupportFlowBrand`: `MainLayout.tsx`, `ForbiddenPage.tsx`, `LandingPage.tsx`, `NotFoundPage.tsx`.
- `public/supportflow-mascot.svg`: tồn tại và không có tham chiếu code khác.

### `import.meta` / `import.meta.env` / `RELEASE_ASSET_BASE`
- `src/app/config/index.ts:2`: `import.meta.env.VITE_API_BASE_URL || '/api'` (nằm dưới `src/app/`, không được `tests/contracts` chạm tới).
- `src/app/compositions/WorkspaceAiPanels.tsx:33`: `import.meta.env.VITE_ENABLE_AGENT_AI_PANEL !== 'false'` (nằm dưới `src/app/`).
- `src/shared/brand/SupportFlowMascot.tsx:10`: `import.meta.env.BASE_URL` (trực tiếp nằm trên đồ thị import của `auth-contracts.ts`).
- `vite.config.ts:6`: `base: process.env.RELEASE_ASSET_BASE || '/'`.
- `tools/prebuilt.py:33-38`: truyền `RELEASE_ASSET_BASE = f"{origin}/{sha}-{run}-{attempt}/"` khi build CDN bất biến.

## 4. Đánh giá phương án và thay đổi đã áp dụng

| Phương án | Đánh giá |
| --- | --- |
| `/// <reference types="vite/client" />` trong `SupportFlowMascot.tsx` | Loại: vi phạm ESLint `@typescript-eslint/triple-slash-reference` và làm rò kiểu toàn cục `vite/client` vào `tests/contracts/tsconfig.json`. |
| `declare global { interface ImportMeta ... }` trong component | Loại: ô nhiễm kiểu toàn cục và có nguy cơ xung đột declaration merging với `vite/client`. |
| Thay bằng `src="/supportflow-mascot.svg"` | Loại: phá hành vi `RELEASE_ASSET_BASE` khi deploy CDN qua `tools/prebuilt.py` (Vite không rewrite chuỗi literal trong JSX). |
| Di chuyển SVG sang `src/` và import tĩnh | Loại: phải di chuyển asset và vẫn lỗi ở `tests/contracts/tsconfig.json` do thiếu `declare module '*.svg'`. |
| **Ép kiểu hẹp cục bộ bên trong `SupportFlowMascot`** | **Chọn**: chỉ sửa đúng 1 tệp `SupportFlowMascot.tsx`, không `any`, không rò kiểu toàn cục, không sửa `tsconfig`, giữ nguyên DOM/a11y/export/props/thời điểm đọc và hành vi `RELEASE_ASSET_BASE`. |

Nội dung sửa tại `src/shared/brand/SupportFlowMascot.tsx` (giữ nguyên CRLF, 19 dòng):

```tsx
export function SupportFlowMascot({ className, decorative = false }: SupportFlowMascotProps) {
  const baseUrl = (import.meta as ImportMeta & { readonly env: { readonly BASE_URL: string } }).env.BASE_URL;

  return (
    <img
      className={className ? `sf-mascot ${className}` : 'sf-mascot'}
      src={`${baseUrl}supportflow-mascot.svg`}
```

SHA-256 sau khi sửa:
- `src/shared/brand/SupportFlowMascot.tsx`: `0083FE028BE4C6DDCB0E75B5E8D454FF804C369C0102D1D0805E8D4E72985D3F` (CRLF=19, LF=0).
- `tests/contracts/tsconfig.json`: `180A560AD73D24EA76D2925BF23D8474DD49DEE5639644D549ED6AEF0226BBC6` (không đổi).

## 5. Kết quả kiểm chứng (Node `v22.24.0`)

| Lệnh / Kiểm tra | Kết quả | Chi tiết |
| --- | --- | --- |
| `npx.cmd tsc --noEmit -p tests/contracts/tsconfig.json` | **PASS (exit 0)** | Hết lỗi TS2339 |
| `npx.cmd tsc -b` | **PASS (exit 0)** | App + node typecheck sạch |
| `npx.cmd tsc -p tsconfig.test.json --noEmit` | **PASS (exit 0)** | Test typecheck sạch |
| `npm.cmd run lint` (`eslint . --max-warnings=0 && npm run arch:check`) | **PASS (exit 0)** | 0 lỗi, 0 cảnh báo ESLint; `Architecture boundaries and dependency graph: PASS` |
| `npx.cmd vitest run` (5 tệp bị ảnh hưởng) | **PASS (exit 0)** | `5 passed (5)`, `31 passed (31)` (`LandingPage.test.tsx`, `LoginPage.test.tsx`, `RegisterPage.test.tsx`, `ForgotPasswordPage.test.tsx`, `AuthProvider.test.tsx`). Ghi chú: `LoginPage.test.tsx` có log MSW không chặn `GET http://localhost/api/auth/me` trong test expiry notice có sẵn, không do thay đổi này. |
| Vite 6 dev transform check (`base: '/sub/'`, file scratch) | **PASS** | Biến đổi thành `import.meta.env.BASE_URL` tương đương mã gốc |
| `npx.cmd vite build --outDir <scratch> --emptyOutDir --logLevel warn` với `RELEASE_ASSET_BASE=https://cdn.example.test/sha-1-1/` | **PASS (exit 0)** | Bundle `SupportFlowMascot-hv0lG-h0.js` phát sinh đúng `src:"https://cdn.example.test/sha-1-1/supportflow-mascot.svg"` (đã xóa thư mục scratch sau khi kiểm tra, không ghi đè `dist/`) |

## 6. Ghi chú phạm vi & lưu ý về sau

- Không sửa bất kỳ tệp cấu hình TS, API, test hay tệp nguồn nào khác ngoài `src/shared/brand/SupportFlowMascot.tsx` và thư mục evidence này.
- Không thực hiện thao tác ghi Git (không `git add`, `commit`, `branch`, `reset`, `checkout`).
- Nếu sau này một module khác thuộc đồ thị import của `tests/contracts/auth-contracts.ts` hoặc `ticket-contracts.ts` (trong `src/features/*` hoặc `src/shared/*`) tiếp tục truy cập trực tiếp `import.meta.env.*` hoặc import module `*.css`/`*.svg`, `tests/contracts/tsconfig.json` vẫn sẽ gặp giới hạn `"types": []` hiện có và khi đó nên cân nhắc cập nhật riêng `tests/contracts/tsconfig.json`.
