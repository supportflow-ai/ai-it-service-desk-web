# Bằng chứng triển khai S3 — Landing sections dưới Hero (Phương án A)

**Ngày:** 2026-12-23 (Asia/Bangkok)  
**Task / Dispatch:** `task_979c3e935c01` / `ctx_a1a3e4db5b54`  
**Model / Effort:** `gemini-helium` / `high`  
**Node runtime:** `v22.24.0` portable (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`)  
**Git policy:** Không stage / commit / push / PR; baseline được lưu tại [`baseline-git.txt`](baseline-git.txt).

## Phạm vi S3 đã chỉnh sửa (tách biệt S1 và S2)

Chỉ chỉnh các section dưới Hero trên Landing page, giữ nguyên `HeroSection.tsx`, `LandingPage.tsx`, `FaqSection.tsx`, `tokens.css` (S1), `antTheme.ts` (S1), `ThemeModeProvider.tsx` (S1), `src/shared/*` (S2) và toàn bộ API / logic nghiệp vụ.

| Đường dẫn | Thay đổi |
| --- | --- |
| `src/app/pages/landing/WorkflowSection.tsx` | Khôi phục 3 minh họa SVG đa sắc phong cách Futami gốc (`viewBox="0 0 90 65"`, `aria-hidden="true"`) dùng đúng biến S1 (`--accent`, `--accent-coral`, `--accent-sky`, `--accent-mint`, `--palette-cream`, `--palette-ink`, `--lp-art-stroke`/`--lp-art-paper`). Nhãn `Bước 01/02/03` ánh xạ màu semantic (`--status-danger-text`, `--status-info-text`, `--status-success-text`). Mobile bố cục ngang gọn. |
| `src/app/pages/landing/FeaturesSection.tsx` | Bỏ lặp 5 card nổi; chuyển sang bố cục biên tập 2 vùng gồm 1 vùng điểm nhấn dịu (`--surface-subtle`, viền `1px`, không bóng nổi) + 4 dòng phân cách bằng đường kẻ mảnh. Icon và tag phân vai màu semantic (`info` cho AI, `primary` cho điều phối, `warning` cho ghi chú nội bộ, `success` cho tệp đính kèm). |
| `src/app/pages/landing/RolesSection.tsx` | Thay 3 card tĩnh bằng 1 sổ tab tương tác kiểu Futami (`role="tablist"`, phím mũi tên/Home/End, `aria-selected`, `aria-controls`, `role="tabpanel"`). Ba tab đa sắc theo token S1 (`--accent-mint`, `--accent-sky`, `--accent` với chữ `--palette-ink`). Trình duyệt mô phỏng cục bộ 3 tình huống minh họa (`Mất kết nối VPN`, `Đặt lại xác thực 2 bước`, `Máy in kẹt giấy khay 2`), ghi rõ `"Kịch bản minh họa"` / `"Mô phỏng tại trình duyệt · không chứa dữ liệu thật"`; không có mã `IT-XXXX`, không có `%`, không có SLA/uptime hay mốc thời gian giả. |
| `src/app/pages/landing/landingScenarios.ts` | Tệp mới tách dữ liệu tĩnh của 3 vai trò và 3 kịch bản minh họa để giữ `RolesSection.tsx` dưới giới hạn 300 dòng (7 tệp `.ts/.tsx` trong thư mục, dưới ngưỡng 8 tệp của `arch:check`). |
| `src/app/pages/landing/RoadmapSection.tsx` | Bỏ 4 card nét đứt nổi; chuyển sang sổ lộ trình/timeline 2×2 trên desktop và danh sách dọc có điểm đánh dấu trên mobile. Dấu màu warning (Odo) cho 2 mục `"Sắp có"`, màu trung tính cho 2 mục `"Lộ trình"`. |
| `src/app/pages/landing/landing.css` | Chỉ cập nhật style các section dưới Hero (Workflow, Features, Roles notebook, Roadmap ledger, Final CTA với vòng tròn halo nét đứt chuẩn Futami bằng `--cta-bg`/`--accent-mint`/`color-mix` từ `--palette-cream`). Không chỉnh rule của Header/Hero. Bổ sung `prefers-reduced-motion` cho toàn bộ class mới; đưa `.lp-role-list` 3 cột lên `min-width: 1024px` để tablet 768px đọc thoáng. |
| `src/app/pages/LandingPage.test.tsx` | Giữ nguyên 8 test cũ, bổ sung 2 test mới cho tương tác bàn phím/state của `RolesSection` (không tạo mã ticket/chỉ số giả) và thuộc tính `aria-hidden="true"` của 3 SVG Workflow. |

## Đối chiếu kích thước (so với R2 và HTML Futami gốc)

| Khu vực | R2 `1440` | S3 `1440` | R2 `360` | S3 `360` |
| --- | ---: | ---: | ---: | ---: |
| Hero (giữ nguyên mốc) | 703 px | 703 px | 1,184 px | 1,184 px |
| Workflow (`#quy-trinh`) | 532 px | 548 px | 956 px | 831 px (-125 px) |
| Features (`#tinh-nang`) | — | 787 px | — | 1,509 px |
| Roles / Demo (`#vai-tro`) | — | 797 px | — | 969 px |
| Roadmap (`#lo-trinh`) | — | 585 px | — | 959 px |
| FAQ (`#faq`) | 475 px | 563 px | 707 px | 728 px |
| CTA cuối (`.lp-final`) | 395 px | 395 px | 429 px | 429 px |
| **Tổng `scrollHeight`** | 4,372 px | 4,548 px | **7,506 px** | **6,850 px (-656 px)** |

## Kết quả kiểm chứng (Node `v22.24.0` portable)

| Kiểm tra | Kết quả | Ghi chú |
| --- | --- | --- |
| `npx eslint --max-warnings=0` (phạm vi S3) | **PASS** | 0 lỗi, 0 cảnh báo |
| `npm run lint` (toàn repo + `arch:check`) | **PASS** | Exit 0 (lượt đầu có 1 lỗi unused import ở `RequesterAIPanel.tsx` do S2 đang sửa song song; lượt cuối pass sạch) |
| `npm run arch:check` | **PASS** | `Architecture boundaries and dependency graph: PASS` |
| `npm run typecheck` | **PASS** | `tsc -b`, `tsconfig.test.json`, `tests/contracts/tsconfig.json` |
| Vitest tập trung (4 file) | **PASS (33/33)** | `LandingPage.test.tsx` (10/10), `antTheme.test.tsx` (5/5), `ThemeModeProvider.test.tsx` (6/6), `MainLayout.test.tsx` (12/12) |
| `npm run build` | **PASS** | `LandingPage-D7jOE9CB.js` 30.96 kB (gzip 8.86 kB); cảnh báo chunk lớn `index-1yx8OtVh.js` 783.44 kB sẵn có từ baseline |
| Playwright screenshot & audit matrix | **PASS** | 11 viewport/mode (`360/390/768/1024/1366/1440/1920`, sáng/tối), 0 tràn ngang, 0 lỗi console/pageerror, 0 lỗi tương phản (min **5.94:1** sáng / **5.74:1** tối), `systemSwitch dark -> light` PASS, focus bàn phím `2px solid rgb(33, 102, 71)` offset `2px` PASS, `reducedMotion` tất cả selector `0s / none`, `fabricatedDataCheck` tất cả `false` |

## Ảnh bằng chứng (`docs/design/s3-landing/screenshots/`)

- Toàn trang: `landing-1440-light.png`, `landing-1440-dark.png`, `landing-1366-light.png`, `landing-1366-dark.png`, `landing-768-light.png`, `landing-390-light.png`, `landing-390-dark.png`, `landing-360-light.png`, `landing-360-dark.png`
- Trạng thái tab vai trò tương tác: `roles-agent-1440-light.png`, `roles-agent-1440-dark.png`, `roles-admin-1440-light.png`, `roles-agent-390-light.png`
- Số đo DOM/tương phản/motion: [`measurements.json`](measurements.json)

## Caveats / ngoài phạm vi S3

1. `HeroSection.tsx` (kể cả nền `.lp-mascot-plate` ở dark mode) được giữ nguyên làm mốc theo yêu cầu.
2. Cảnh báo chunk `index-1yx8OtVh.js` > 500 kB là sẵn có từ baseline.
3. Không mở rộng sang các màn hình khác ngoài Landing dưới Hero.
