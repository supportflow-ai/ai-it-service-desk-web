# P5B — Đánh giá độc lập

**Phạm vi:** `src/app/router/AppRouter.tsx`, P5B plan/report, before/after route-budget và dist-stats, cùng các log build/lint/typecheck và E2E hiện có. Chỉ đọc artifact; không chạy build hay test.

## Verdict: PASS WITH CAVEATS

Thay đổi đạt yêu cầu kỹ thuật đã nêu: các route được lazy-load đúng cách, fallback và boundary được đặt ở phạm vi phù hợp, guard hiện có vẫn bao quanh route, và kiểm tra artifact xác nhận 4/4 budget đạt. Lợi ích tải xuống là có thật nhưng nhỏ, nên không nên diễn đạt như một cải thiện hiệu năng lớn.

## Findings

1. **`src/app/router/AppRouter.tsx:15-25` — lazy mappings hợp lệ, đúng route đang dùng.** Home và hai panel AI map named export sang `default`; sáu trang knowledge map qua barrel đã export `React.lazy`, được bọc bằng function component để React lazy ngoài nhận component hợp lệ. Hai component nhận props route/search được truyền tiếp qua `ComponentProps`; các trang không nhận props được render trần. `protectedPages` gắn chúng lần lượt vào `routes.knowledge`, `knowledgeArticle`, `knowledgeAdmin`, `knowledgeNew`, `knowledgeRead`, `knowledgeEdit`; các import lazy cho users/support-teams/reports vẫn được dùng ở route tương ứng. Không thấy sai lệch mapping trong diff.

2. **`src/app/router/AppRouter.tsx:27-47,65-69` — Suspense và ErrorBoundary phù hợp.** Suspense toàn router giữ `PageLoader` cho lazy route chính; hai slot AI có Suspense riêng với `fallback={null}`, do đó không thay loader toàn trang trong lúc tải panel. ErrorBoundary compact bọc quanh slot, không quanh trang chứa nó. Artifact `extra-route-checks.json` xác nhận lỗi tải `HomePage` cho reload fallback, và lỗi tải hai panel AI vẫn giữ form/workspace hoạt động. Đây xác nhận trạng thái lỗi Promise của chunk trong môi trường preview được mô phỏng, không xác nhận mọi kiểu lỗi runtime hay behavior mọi browser.

3. **`src/app/router/AppRouter.tsx:31-38,49-64,76-88` — auth và role guard không bị bỏ qua.** Routes protected tiếp tục nằm dưới `ProtectedRoute`, còn từng route giữ `ProtectedRoute roles={route.roles}`. Route knowledge tiếp tục truyền `helpPath` theo roles cho phép tạo ticket. `ProtectedRoute` không nằm trong diff. Route budget có kiểm tra entry và hiển thị nội dung; flow/session/knowledge E2E được báo cáo pass.

4. **`docs/design/p5/P5B/run-after/route-budget.playwright.json` và `e2e/route-budget.spec.ts:5-29` — ngưỡng được giữ nguyên, số đo xác nhận 4/4 pass.** JSON lưu decoded JS / transfer / số request sau lần chạy: `/` 1,047,870 / 339,260 / 7 so với 1,100,000 / 8; `/login` 1,020,127 / 330,893 / 6 so với 1,100,000 / 6; tickets 1,287,468 / 418,051 / 8 so với 1,350,000 / 11; ticket detail 1,173,482 / 387,587 / 15 so với 1,250,000 / 18. `stats.expected=4`, không unexpected/flaky. Mã spec chỉ assertion đúng các byte decoded và request count; transfer được thu thập và đính kèm chứ không có ngưỡng transfer riêng. Vì vậy phát biểu “4/4 budget không đổi và pass” là chính xác, nhưng không hàm ý transfer có budget.

5. **Lợi ích bundle — hợp lệ, hạn chế.** So sánh report/dist-stats: entry raw giảm 783,376 → 779,053 B (−4,323 B, −0.55%), gzip 252,092 → 250,295 B (−1,797 B); tải theo bốn route giảm decoded khoảng 4.3 KB và transfer 1.77–1.81 KB, số request giữ nguyên. Tổng JS toàn app tăng 4,498 B raw / 2,509 B gzip và chunk count 57 → 61 do overhead tách chunk. Kết luận hợp lý là giảm tải ban đầu đo được ở cả bốn tuyến với chi phí bundle tổng nhích lên, không phải tổng JavaScript giảm hay request giảm.

6. **Bằng chứng build/check — khớp báo cáo.** `run-after/build.meta.json`, `lint.meta.json`, `typecheck.meta.json` ghi exit code 0; route-budget JSON ghi 4 expected. Report dẫn thêm flow/session 47/47, knowledge 9/9 và extra route checks 8/8. Các artifact E2E hiện có phù hợp với các con số đó. Log `RELEASE_ASSET_BASE=/supportflow/` cho thấy HTML assets/favicon có prefix và phép kiểm tra `mascotLiteral=false`, `baseExpr=true`; đây là kiểm tra build tạm/static asset path, không phải xác minh deploy qua CDN/reverse proxy thực tế.

7. **Deep link/back-forward — có bằng chứng nhưng phạm vi cụ thể.** `extra-route-checks.json` xác nhận deep-link/reload home, điều hướng knowledge và back/forward home ↔ knowledge, deep-link create-ticket. Không thấy bài kiểm tra forward/back toàn bộ tập route lazy. Đây là giới hạn test coverage có thể ghi nhận; artifact hiện tại không chỉ ra lỗi.

## Line-level notes

- Không có finding yêu cầu sửa mã hoặc ngăn phát hành.
- `AppRouter.tsx:18-23`: wrappers knowledge giữ props cho search/published article; wrappers còn lại không chuyển props. Đúng theo khai báo hiện có và typecheck xanh. Nếu sau này thêm prop/loader context cho các trang này, nhớ đồng bộ wrapper.
- `AppRouter.tsx:68-70`: Suspense/error handling cho các lazy users/support-teams/reports dựa vào Suspense/ErrorBoundary cấp router; AI slot mới có boundary riêng. Phạm vi P5B không yêu cầu mở rộng boundary từng route.
- `AppRouter.tsx:17-23`: dynamic import knowledge qua barrel vẫn có thể kéo module được barrel re-export vào chunk lazy theo cách bundler phân tích. Đo route cho thấy 4 route mục tiêu đạt budget; hiệu quả với các route knowledge khác chưa được định lượng riêng trong bảng P5B.
- `report.md` ghi “tải ban đầu giảm đo được trên cả 4 tuyến”; claim này được hỗ trợ bởi route-budget artifact. Nên luôn kèm độ lớn thực tế nhỏ và phần tăng tổng JS/chunk để tránh tạo ấn tượng tối ưu lớn.

## Kết luận

Chấp nhận P5B với caveat về độ lớn lợi ích và phạm vi kiểm chứng deploy. Không cần mở rộng thành công việc ngoài P5B dựa trên bằng chứng hiện có.

