# Review độc lập S1 — Design Tokens

**Verdict: PASS** (phạm vi S1; không phê duyệt rollout S2/S3)

## Phạm vi và phương pháp

Đã đọc `docs/design/s1-design-tokens-evidence/summary.md`, evidence `before/` và `after/`, `docs/design/DESIGN_SYSTEM.md`, và soát diff/source hiện tại của token CSS, `antTheme`, `ThemeModeProvider`, `AppProviders`, shell/layout, cùng kiểm thử theme liên quan. Không sửa source, không stage/commit và không thay đổi Git. Diff tại working tree bao gồm thay đổi rộng ngoài S1; nhận xét này chỉ đánh giá token/theme và các bằng chứng mà summary quy cho S1.

## Kết quả rà soát

- **Semantics và Futami palette:** 10 primitive được khai báo rõ, vai trò semantico-functional hợp lý; light cream/ink/green và dark charcoal/mint được ánh xạ nhất quán giữa CSS và `antTheme.ts`. Dark palette không bị trộn lại với blue seed cũ. Các màu trạng thái có foreground/background riêng.
- **Light/dark/system:** CSS dựa trên `html[data-theme]`; preference `system` theo dõi `prefers-color-scheme` và cập nhật khi media query đổi. Explicit light/dark được lưu trữ, lỗi storage được xử lý fallback. `theme-color` đổi cùng resolved theme qua layout effect.
- **Ant Design sync:** `getAntTheme` cung cấp giá trị cụ thể cho hai mode, seed dark algorithm được giữ để không làm tối các màu đã đo, và `AppProviders` cập nhật theo theme cùng trạng thái reduced-motion. Unit coverage đối chiếu palette, font, radius và focus width.
- **Alias compatibility:** alias cũ trong CSS vẫn trỏ đến semantic tokens; pattern này giữ consumer hiện hữu hoạt động mà không phải đổi diện rộng.
- **CSP/FOUC:** Không chèn bootstrap inline phù hợp với `script-src 'self'` đang cấu hình trong `vercel.json` và `nginx.conf`. Đổi lại, lựa chọn theme lưu trong localStorage chỉ được áp dụng sau khi React mount; có thể xuất hiện nháy theme ban đầu. Đây là trade-off được ghi rõ và nhất quán với CSP hiện tại.
- **Contrast/accessibility:** Evidence Playwright sau S1 ghi 0 lỗi tương phản trên 12 scenario, focus ring 2px/offset 2px, system switch pass và reduced motion về 0ms. Các phép đo lưu `contrastFailures: []`. Đây là coverage của các màn hình và trạng thái được audit; docs cũng đúng khi để glass, ảnh và màu tùy biến theo màn tiếp tục đo khi rollout.
- **Responsive:** Evidence nêu 35/35 responsive checks qua laptop/tablet/mobile, light/dark. Những quan sát về nhãn status wrap và cuộn ngang trong vùng bảng là giới hạn hiển thị cục bộ, không phải tràn ngang trang; không thấy chúng phủ định token S1.

## Kiểm tra chạy lại

Các lệnh chạy tại working tree hiện tại đều thành công:

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run lint` (bao gồm `arch:check`) | PASS; architecture boundaries PASS |
| `npm run typecheck` | PASS |
| Vitest 5 file theme/layout/landing/UI | PASS, 40/40 |
| `npm run build` | PASS |

Máy hiện tại chạy **Node v26.13.0**, không phải Node v22.24.0 trong evidence S1. Vì vậy các kết quả rerun xác nhận source ở Node 26; kết quả Node 22, Playwright S1 12/12, responsive 35/35 được xem là evidence đã nộp, không tuyên bố rerun độc lập. Không rerun DOM contrast browser trong phiên này.

Build tiếp tục phát cảnh báo Vite đã có trong baseline: chunk `index-B4JAohwn.js` 783.13 kB, vượt ngưỡng 500 kB. Build vẫn thành công; xử lý chia chunk thuộc phạm vi riêng.

## Finding / giới hạn

Không phát hiện lỗi S1 cần rework. Các mục cần giữ như caveat khi chuyển tiếp: FOUC tiềm năng do không có inline bootstrap; literal màu mascot dark ở landing; một nhãn trạng thái xuống dòng; cột SLA cuộn trong viewport 1366; cảnh báo chunk lớn. Theo evidence, các mục này thuộc CSP/triển khai màn hình hoặc tối ưu build, không phải blocker cho token S1. Glass/ảnh/trạng thái theo từng màn cần kiểm tra lại trong S2/S3.

Review kết thúc tại S1; không triển khai S2/S3.
