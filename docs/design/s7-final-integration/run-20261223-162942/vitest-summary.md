# Kết quả Full Vitest S1–S6

- Thời điểm bắt đầu: 2026-12-23 16:29:42 +07:00
- Runtime: Node v22.24.0 portable, Vitest v5.1.2
- Lệnh: node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=verbose --reporter=json --outputFile.json=results.json
- Kết quả: **12/93 tệp lỗi; 20/673 ca lỗi; 653/673 ca đạt; 0 skipped.**
- Log: [vitest.log](vitest.log), [stderr.log](stderr.log), [results.json](results.json), [run.txt](run.txt).
- Wrapper không lưu mã thoát tiến trình, nhưng Vitest in tổng kết thất bại ở stdout.
- S1–S6 chưa được nghiệm thu PASS. Các ca lỗi cần tái hiện.

## Ca lỗi
- src/app/compositions/WorkspaceAiPanels.test.tsx — shows the evidence panel to Agent beside the triage panel; assertion/lookup; 19358 ms. Error: Unable to find an element with the text: Gợi ý trả lời từ tri thức chưa được bật cho ticket này.. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
- src/app/layouts/MainLayout.test.tsx — switches between light, dark and the system setting from the header; timeout 30s; 33802 ms. TestTimeoutError: Test timed out in 30000ms.
- src/app/pages/HomePage.test.tsx — shows a requester the overview of their own tickets; assertion/lookup; 7820 ms. Error: Unable to find role="link" and name "Đổi mật khẩu email"
- src/features/auth/pages/ForgotPasswordPage.test.tsx — requests OTP and resets password successfully; timeout 30s; 31283 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/auth/pages/ForgotPasswordPage.test.tsx — shows an error when confirmation password does not match; timeout 30s; 30075 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/auth/pages/LoginPage.test.tsx — says the email or password is wrong, and that repeated failures lock the account; timeout 30s; 35036 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/auth/pages/LoginPage.test.tsx — asks the person to wait when the backend rate limits sign-in, without blaming the password; timeout 30s; 31811 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/auth/pages/LoginPage.test.tsx — keeps the generic message for a server failure; timeout 30s; 36671 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/auth/pages/LoginPage.test.tsx — moves focus to the first field that failed validation, so a keyboard user can fix it at once; assertion/lookup; 13028 ms. Error: Unable to find an element with the text: Vui lòng nhập Email.. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
- src/features/auth/pages/LoginPage.test.tsx — shows the expiry notice after the server ended the session, and drops it once signed in again; timeout 30s; 30502 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/auth/pages/RegisterPage.test.tsx — rejects a password the backend would refuse before sending anything; timeout 30s; 32274 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/reports/pages/ReportsPage.test.tsx — renders SLA, ticket distribution, and AI performance sections with export button; timeout 30s; 41584 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/support-teams/pages/TeamManagementPage.test.tsx — TeamManagementPage removes a member after confirmation; timeout 30s; 32019 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/tickets/pages/TicketWorkspacePage.test.tsx — runs the whole agent flow on one screen: self-assign, claim, comment, resolve; timeout 30s; 35717 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/tickets/pages/TicketWorkspacePage.test.tsx — shows a not-found page with a way back when the ticket does not exist; assertion/lookup; 3737 ms. Error: Unable to find an element with the text: Không tìm thấy ticket. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
- src/features/tickets/pages/TicketWorkspacePage.test.tsx — preserves the operation key on network failure and renews it on edits and success; timeout 30s; 30065 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/users/pages/AdminUsersPage.test.tsx — preserves roles and version when changing membership: true; timeout 30s; 32383 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/users/pages/AdminUsersPage.test.tsx — shows email, Vietnamese role badges, status tags, lock modal and unlock action; timeout 30s; 37971 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/knowledge/pages/NewArticlePage.test.tsx — checks the fields like the backend before sending anything; timeout 30s; 33079 ms. TestTimeoutError: Test timed out in 30000ms.
- src/features/knowledge/components/admin/KnowledgeDashboardCard.test.tsx — shows the three newest Published articles, linked to the reader; assertion/lookup; 1821 ms. Error: Unable to find role="link" and name "Đổi mật khẩu email"

## Tiếp theo

- Chạy từng lỗi và từng tệp với timeout hiện tại, giữ mọi assertion và trạng thái keyboard/focus.
- Kiểm tra lỗi lookup tại fixture, route và selector trước khi phân loại là lỗi sản phẩm.
- Chạy lại cổng liên quan và full suite trên bản tích hợp, lưu mã thoát thật.
