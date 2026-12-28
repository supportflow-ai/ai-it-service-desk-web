# Review độc lập S4, S5, S6

Ngày review: 2026-12-23  
Repo: `ai-it-service-desk-web`  
Cơ sở đối chiếu: HEAD `d89bcabc717e1e2f582dbbd6496b7a5d4d010b49`; các báo cáo phase, allowlist/baseline và ảnh `after/` trong `docs/design/`. Không stage/commit và không sửa source/test.

## Kết luận tổng thể

**Đạt có điều kiện.** Ba phạm vi thiết kế tách được khá rõ qua allowlist: S4 tập trung shell/auth, S5 ticket ngoài workspace và AI, S6 admin/knowledge/reports. Diff tổng thể của worktree đang chứa nhiều phase cùng lúc; `git diff --name-only` có thay đổi ngoài allowlist của từng phase, vì vậy chỉ dựa trên worktree hiện tại không thể gán mọi thay đổi hoặc khẳng định độc lập tuyệt đối giữa các worker. Các tài liệu baseline của phase ghi lại hash/thay đổi song song; ngoại lệ quan trọng được nêu rõ dưới đây là `src/app/styles.css`, nơi S6 thêm các import CSS trong khi S4 ghi nhận cùng file bị đổi. Cần coi đây là điểm giao phối hợp đã được giải trình, không phải file sở hữu độc quyền của S4.

Bằng chứng số lượng test/audit được tổng hợp từ báo cáo phase, không chạy lại toàn bộ suite để tránh tranh chấp build và thời gian chạy; Node 22 có sẵn theo các báo cáo. Review ảnh là kiểm tra định tính ảnh đại diện trong `after/`, không phải kiểm tra trực quan từng ảnh trong mọi viewport/theme.

## S4 — App Shell & Auth

- **Phạm vi:** allowlist bao gồm `layout.css`, `MainLayout.tsx`, `ThemeSwitch.tsx`, các trang trạng thái, `ProtectedRoute`, `AuthShell` mới, form/modal và ba trang auth. `AuthShell` dùng lại mascot; CSS auth được đặt trong `layout.css` sau khi import CSS feature không qua architecture check. Diff tổng thể cho thấy các tệp shell/auth dự kiến đổi, cùng nhiều thay đổi ngoài phạm vi thuộc S0–S6.
- **Evidence:** báo cáo ghi 51/51 test liên quan, audit 29/29, route budget 4/4, responsive 35/35, session 8/8, auth mock E2E 2/2 và auth flow 4/4. Báo cáo cũng ghi ESLint, architecture check, build và `tsc -b` đạt; contract typecheck thất bại với TS2339 được phân tích bên dưới.
- **Thị giác/a11y:** ảnh `login-390-light.png` cho thấy bố cục hai cột được chuyển thành stack hợp lý trên mobile, form có khoảng cách/độ tương phản dễ đọc, mascot trang trí không chiếm nội dung chính. Evidence audit ghi theme sáng/tối, responsive, focus ring rõ, reduced-motion và không overflow. Chưa xác minh thủ công toàn bộ bộ ảnh.
- **Nghiệp vụ/API:** summary ghi giữ nguyên validation, autocomplete/input mode, thông báo auth, redirect `from`, flow OTP, role/navigation, session/logout và focus restore modal; thay đổi chủ yếu ở wrapper/class/CSS. Không thấy dấu hiệu API đổi trong phần scope/evidence được cung cấp.

## S5 — Ticket screens & AI assistance

- **Phạm vi:** summary mô tả 16 tệp, chủ yếu `src/features/tickets/**` ngoài Ticket Workspace và các component `src/features/ai-assistance/**`; styles được giới hạn dưới `.tk-page`/các lớp AI, giữ nguyên `.tk-workspace`. Ghi nhận rõ các phạm vi S4/S6 và shared không thuộc S5. `src/features/tickets/styles.css` là điểm dễ giao thoa, nhưng thay đổi S5 được mô tả là thêm block mới phía sau, không sửa block workspace.
- **Evidence:** 322/322 Vitest và audit 40/40 theo yêu cầu review. Không chạy lại full suite do suite lớn và có thể va chạm build.
- **Thị giác/a11y:** ảnh `ticket-list-1440-light.png` cho thấy card/bảng bo góc nhẹ, hierarchy rõ và không làm workspace mẫu lẫn vào style mới. Evidence responsive/audit trong summary là cơ sở cho các viewport/theme khác; reviewer chỉ mở một ảnh S5 đại diện nên chưa xác nhận trực quan toàn ma trận.
- **Nghiệp vụ/API:** summary khẳng định API, quyền, filter/state/action và dữ liệu ticket được giữ nguyên; các thay đổi JSX chủ yếu gắn lớp và cấu trúc trình bày. Chưa có phát hiện regression từ evidence được cung cấp.

## S6 — Admin, Knowledge, Reports và follow-up Escape

- **Phạm vi:** allowlist nêu Support Teams, Users/Departments, Knowledge Base, Reports và ba import CSS trong `src/app/styles.css`; loại trừ auth/shell, ticket, AI, shared UI/API. Một vài tệp knowledge dùng chung (`KnowledgeDashboardCard`, `SemanticResultCard`) được ghi rõ ngoài scope. Tổng diff có đổi đúng các nhóm S6 bên cạnh S4/S5.
- **Evidence:** summary ghi 177/177 test, audit 35/35, E2E 51/51; followup Escape ghi Vitest 16/16 và E2E 3/3. Followup giải thích kiểm tra Escape ở mốc cố định 200ms đôi khi xảy ra trước khi `rc-dialog` chuyển focus vào modal sau animation ~220ms; khi focus ở ngoài wrapper, sự kiện không tới handler của dialog. Repro cho thấy Escape đóng modal sau khi focus nằm trong dialog/reduced motion. Đây là hạn chế thời điểm của audit, không chứng minh lỗi S6; test nên đợi focus vào dialog thay vì sleep cố định.
- **Thị giác/a11y:** bộ ảnh before/after và measurements được lưu; báo cáo mô tả style khoanh vùng bằng token và Escape/focus behavior. Tôi xác nhận có ảnh evidence nhưng không mở đủ ảnh S6 để kết luận từng trang/viewport/theme trực quan. Không có bằng chứng về overflow hoặc lỗi tương phản trong nội dung review này.
- **Nghiệp vụ/API:** allowlist/exclusion và summary ghi giữ nguyên API, model, hook, validation, permission. Followup Escape chỉ phân tích hành vi modal và không thay đổi code; không tìm thấy chỉ dấu thay đổi nghiệp vụ.
- **Giao thoa file:** `src/app/styles.css` là điểm phối hợp S4/S6 được báo cáo: S6 thêm import styles của feature, S4 baseline ghi hash thay đổi song song và cho biết architecture check PASS sau đó. Không thể phân ranh phần đóng góp chỉ từ diff cuối; hồ sơ allowlist/baseline là cần thiết để giải thích ownership.

## TS2339 tại `SupportFlowMascot.tsx:10`

Đã xác nhận chuỗi import được nêu: `tests/contracts/auth-contracts.ts` → auth entry/lazy pages → `AuthShell` → brand index → `SupportFlowMascot.tsx`, dòng ảnh dùng `import.meta.env.BASE_URL`. `tests/contracts/tsconfig.json` khai báo `"types": []`, nên không nạp khai báo `vite/client` cung cấp `ImportMeta.env`; đây là nguyên nhân trực tiếp của TS2339 trong contract typecheck.

Đối chiếu baseline HEAD `d89bcabc...`, đường dẫn `src/shared/brand/SupportFlowMascot.tsx` **không tồn tại** ở commit đó. Vì vậy lỗi này không thể gọi là lỗi có sẵn trước S1 theo baseline được nêu; mascot là mã được thêm sau baseline (S1/chuỗi thay đổi hiện tại), và lỗi contract là **regression mới trong tập thay đổi sau baseline**, dù không do S4/S5/S6 trực tiếp chỉnh sửa tsconfig hay mascot. Tác động cụ thể: `tsc -p tests/contracts/tsconfig.json --noEmit` và `npm run typecheck` thất bại, chặn kiểm tra type của contract auth/ticket; báo cáo S4 ghi `tsc -b --noEmit` vẫn đạt và production build đạt. Không có bằng chứng lỗi runtime do `BASE_URL`; lỗi hiện tại là thiếu khai báo kiểu trong cấu hình compile contract. Nên chuyển fix cho chủ sở hữu shared/tsconfig: nạp kiểu Vite phù hợp hoặc tránh phụ thuộc `ImportMeta.env` trong component, rồi chạy lại contract typecheck.

## Việc còn lại / giới hạn review

1. Chốt fix TS2339 ngoài phạm vi S4–S6 và chạy lại contract typecheck.
2. Nếu cần sign-off hình ảnh hoàn chỉnh, mở toàn bộ after screenshots theo matrix viewport/theme, nhất là S5 AI và S6 knowledge/admin/reports; review này chỉ kiểm tra đại diện.
3. Kết quả test của ba phase được xác nhận qua evidence tài liệu, không được tái chạy full suite trong lượt review này.
