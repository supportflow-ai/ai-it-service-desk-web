# Báo cáo khôi phục harness S0 (`s0-harness-recovery`)

## Xác nhận model, runtime và phạm vi

- **Model cấu hình / runtime**: `gemini-helium` / `high` (Gemini Helium (High)), khớp yêu cầu dispatch `ctx_76c995a2d25e`, task `task_3b6ba9930115`.
- **Node thực thi**: `v22.24.0` tại `C:\Users\ducan\AppData\Local\npm-cache\_npx\52027bd8fc0022aa\node_modules\node\bin\node.exe` (do coordinator chỉ định sau khi ghi nhận `C:\Users\ducan\AppData\Local\Temp\node-v22.24.0.exe` bị cắt cụt 32.34 MB / cần 87.41 MB; không tải/cài runtime mới, không sửa `PATH`).
- **Phạm vi ghi**: chỉ tạo script và evidence trong `docs/design/s0-harness-recovery/`. Không sửa source, test hiện hữu, config, package manifest, Git history hay DB.
- **Tái sử dụng fixture**: cả 3 spec đều import trực tiếp `../../../e2e/fixtures` (`test`, `expect`), `../../../tests/proof`, `../../../tests/fixtures`, `../../../tests/builders/ticketBuilder`. Mock bổ sung `/api/reports/**`, `/api/admin/users**`, `/api/users/*/roles|status|unlock`, `/api/departments**` được đăng ký trong spec bằng `page.route(...)` (LIFO), `dbWrites = 0`.
- **Service live / port**: không khởi động hoặc dừng service live. Kiểm tra cuối cả 6 port `4173`, `4175`, `4176`, `5173`, `5000`, `8000` đều trống.

## Danh sách harness khôi phục

- `playwright.matrix.config.mjs`: cấu hình Playwright riêng chạy `vite preview` trên `127.0.0.1:4175` bằng `process.execPath` (`v22.24.0`), `workers: 1`, `retries: 0`.
- `matrix-63-21.spec.ts` → `matrix.json`
- `routes-34.spec.ts` → `routes-34.json`
- `a11y-keyboard-users.spec.ts` → `a11y-dom.json`, `modal-focus.json`, `logout-keyboard.json`, `users-browser.json`, `a11y-keyboard-users.json`, `screenshots/triage-1366-{light,dark}.png`

## Coverage đạt / thiếu

| Hạng mục | Kết quả | Chi tiết / giới hạn |
| --- | --- | --- |
| Matrix responsive/theme/role (63 đăng nhập) | **63/63 PASS** | 7 viewport (`360x800`, `390x844`, `768x1024`, `1024x768`, `1366x768`, `1440x900`, `1920x1080`) × 3 role (`Requester` `/requester-dashboard/tickets`, `Agent` `/agent-workspace`, `Admin` `/admin-panel`) × 3 mode (`light`, `dark`, `system` kèm `osDarkToLight`). `0` overflow, `0` sai `data-theme`, `0` sai `meta[name="theme-color"]` (`#216647`/`#101827`), `0` console error, `0` page error. |
| Matrix Landing khách (21) | **21/21 PASS** | 7 viewport × 3 mode trên `/`. `systemPreferenceChange` (`dark/#101827` → `light/#216647`): `pass = true`. `0` overflow, `0` console/page error. |
| 34 tuyến cốt lõi (R2 gate 5) | **34/34 PASS** | 17 tuyến (4 Guest, 3 Requester, 6 Agent, 4 Admin) × 2 theme (`light`, `dark`) tại `1440x900`. `0` overflow, `0` console/page error. |
| Tuyến phụ ngoài bộ 34 | **10/10 PASS** | 5 tuyến (`Requester /`, `/knowledge/manage/:id`, `/knowledge/manage/:id/edit`, `/403`, `/does-not-exist-s0`) × 2 theme (`light`, `dark`). Báo cáo tách riêng khỏi bộ 34 tuyến. |
| A11Y contrast & focus-visible | **PASS (có ghi nhận P2)** | Landing, Workspace (`Giải quyết`, `Lưu ghi chú nội bộ`, `Gợi ý AI`, `Gợi ý từ Kho tri thức` với `result=null`), Reports SLA danger, KB source highlight (`section: "Cài đặt"`). Chi tiết bảng dưới. |
| Triage card overflow (`1366x768` & `390x844`) | **4/4 PASS** | `tagRightWithinCard = true` ở cả light/dark, cả desktop (`1366`, card `209.58px`, tag `183.58px`) lẫn mobile (`390`, card `291.89px`, tag `257.25px`); `scrollWidth === innerWidth`. Ảnh: `screenshots/triage-1366-light.png`, `screenshots/triage-1366-dark.png`. |
| `prefers-reduced-motion: reduce` | **4/4 PASS** | Landing (`381` phần tử) và Workspace (`396` phần tử), cả light/dark: `0` transition/animation duration/delay khác `0s`, `animationNames: ["none"]`, `scrollBehaviors: ["auto"]`. |
| 6 modal `Escape` & focus return | **6/6 PASS** | Đổi mật khẩu, Phân quyền, Khóa user, Chuyển đội, Tạo đội, Thêm phòng ban: tất cả mở focus vào trong `.ant-modal-wrap`, đóng bằng `Escape` và trả focus đúng về trigger button (`restored: true`). Lưu ý: lượt chạy đầu nhấn `Escape` ngay khi `dialog` mới ở pha `ant-zoom-appear-active` (chưa nhận focus) nên không đóng; khi chờ focus vào `.ant-modal-wrap` rồi nhấn `Escape` thì 6/6 đóng và trả focus đúng. |
| Keyboard logout (`360x800` & `390x844`) | **2/2 PASS** | `tabsToLogout = 5` ở cả hai viewport; `Enter` đăng xuất về `/login` và xóa `sd.session`. |
| Users & Departments real browser interactions | **PASS** | `forceClicks = 0`, `dbWrites = 0`. Admin Users retry 3 pha (500 → dữ liệu thiếu `version` → hợp lệ): nút `Phân quyền` có count `0` ở 2 pha lỗi và bật lại ở pha hợp lệ (`adminGetAttempts = 8` gồm retry của React Query). Role conflict `409` vô hiệu hóa nút lưu sau refetch. Unlock (`1`), Lock/Activate (`2`), Departments create `409` → create `201` (`2`) → edit `200` (`1`). |
| `RagCitationList` cô lập | **THIẾU / NOT_RUN** | Không sửa source/test/config nên không dựng harness mount component React cô lập ngoài bản build `dist/`. |
| Tích hợp RAG citation trên route thật | **THIẾU / NOT_VERIFIED** | Fixture trên `/agent-workspace/tickets/:id` trả `routeRagResult = null` (RAG chưa bật). |
| Live FE/proxy/BE/DB/AI stack | **THIẾU / SKIPPED** | Không thuộc phạm vi harness fixture; không có service live trên các cổng `4173/4175/4176/5173/5000/8000`. |

## Số đo contrast chính (`a11y-dom.json`)

| Mục đo | Light | Dark | Ghi nhận |
| --- | ---: | ---: | --- |
| Landing hero heading | 15.00 | 15.80 | Đạt ≥ 4.5:1 |
| Landing CTA t0 / hover / focus text | 11.60 / 10.23 / 10.23 | 10.31 / 12.27 / 12.27 | Focus ring `6.81` / `12.22`; `focusVisible = true` |
| Landing AI preview border vs fill / parent | 7.28 / 8.08 | 9.18 / 11.16 | Đạt ≥ 3:1 |
| Landing `.lp-preview-ai-state` text / border vs fill / parent | 8.08 / **1.68** / **1.51** | 11.16 / 3.01 / **2.48** | Ghi nhận P2 cũ (`A11Y-02`); stage cha `aria-hidden="true"` |
| Workspace `Giải quyết` text / icon | 6.81 / 6.81 | 9.45 / 9.45 | Đạt |
| Workspace `Lưu ghi chú nội bộ` t0 / hover / focus | 11.60 / 10.23 / 10.23 | 10.31 / 12.27 / 12.27 | Disabled trước khi gõ; focus ring `6.87` / `10.99`; `focusVisible = true` |
| Workspace `Gợi ý AI` text / border vs fill / parent / icon | 15.14 / 3.88 / 3.84 / 6.87 | 14.21 / 4.56 / 5.07 / 9.36 | Đạt |
| Workspace `Gợi ý từ Kho tri thức` (`result=null`) text / border vs fill / parent / icon | 15.14 / 3.88 / 3.84 / 6.87 | 14.21 / 4.56 / 5.07 / 9.36 | Đạt; chưa có citation tích hợp |
| Reports SLA danger text | 7.05 | 8.66 | Đạt |
| KB source highlight (`Cài đặt`) text / focus ring | 6.79 / 6.87 | 8.78 / 10.99 | `focusVisible = true` |

## Ghi chú lượt chạy & bằng chứng

- Lượt 1 (`run-all.log`, `playwright-results-first-run.json`): `5/8` PASS (`matrix-63-21`: 63/63 + 21/21 PASS; `routes-34`: 34/34 + 10/10 PASS; `logout`: 2/2 PASS); 3 lỗi selector/scope trong `a11y-keyboard-users.spec.ts` (`mode` ngoài `evaluate`, `exact: true` với button có icon, và đếm lượt retry chưa khóa theo pha).
- Lượt 2 (`run-a11y.log`): `3/4` PASS; `6 modals` dừng ở `change-password` do nhấn `Escape` trong lúc animation mở chưa chuyển focus vào modal.
- Lượt 3 (`run-a11y-final.log`, `playwright-results-a11y-4of4.json`): `4/4` PASS sau khi tách JSON từng phần và chờ focus vào `.ant-modal-wrap`.
- Lượt 4 (`run-a11y-dom-refresh.log`, `playwright-results.json`): `1/1` PASS sau khi sửa selector `Gợi ý AI`, router state key `section` cho KB source highlight và cuộn thẻ `Phân công` vào khung hình trước khi chụp screenshot Triage.
- Lệnh tái lập (Node `v22.24.0`):
  ```powershell
  & "C:\Users\ducan\AppData\Local\npm-cache\_npx\52027bd8fc0022aa\node_modules\node\bin\node.exe" `
    node_modules\@playwright\test\cli.js test `
    --config="docs/design/s0-harness-recovery/playwright.matrix.config.mjs"
  ```
- **Lưu ý khác với spec gốc**: chưa chạy lại `vitest` hay `e2e` mặc định (không nằm trong yêu cầu khôi phục harness thiếu); không chạm `src/**`, `tests/**`, `e2e/**`, `tools/**`, `package*.json`. Chờ Luna độc lập review.
