# BẢNG SỔ CÁI PHÁT HIỆN KIỂM TOÁN (FINDINGS LEDGER)

| ID | Phase | Severity | Epistemic Status | RootCause (P4) | Location (File::Symbol) | Tóm tắt 1 dòng |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REL-01** | Phase 1/5 | Critical | `[CONFIRMED]` | RC-01 | `tests/setup.ts:29` | Node 26 experimental localStorage trả undefined làm crash 100% test suite (479 tests). |
| **SEC-01** | Phase 3 | High | `[CONFIRMED]` | RC-02 | `src/features/auth/lib/sessionStore.ts:24-28` | Lưu trữ cả Access Token và Refresh Token trong localStorage, có nguy cơ lộ lọt qua XSS. |
| **SEC-02** | Phase 3 | Medium | `[CONFIRMED]` | RC-03 | `src/features/tickets/hooks/useTicketWrite.ts:40` | Thiếu cơ chế đếm ngược/xử lý giao diện cho HTTP 429 (Rate Limit) trên các thao tác ghi phiếu. |
| **SEC-03** | Phase 3 | High | `[CONFIRMED]` | RC-04 | `src/shared/api/uploadClient.ts:39` | Lỗi 403 ExpiredRequest từ Cloudflare R2 thiếu CORS khiến trình duyệt báo lỗi mạng mơ hồ. |
| **SEC-04** | Phase 3 | Medium | `[CONFIRMED]` | RC-01 | `package.json:28-50` | 16 lỗ hổng bảo mật (5 Critical, 3 High) trong chuỗi cung ứng devDependencies (vitest, vite, tinypool). |
| **BIZ-01** | Phase 2 | High | `[CONFIRMED]` | RC-05 | `src/features/ai-assistance/hooks/useSuggestionDecision.ts:22` | Quyết định duyệt AI bỏ qua useTicketWrite, không kiểm soát `expectedRevision` đồng thời. |
| **BIZ-02** | Phase 2 | Medium | `[CONFIRMED]` | RC-06 | `src/features/tickets/model/ticketCategories.ts:1` | Lệch định nghĩa danh mục sự cố: ACC (Tài khoản) vs ACCESS (Truy cập vật lý) gây nhầm lẫn. |
| **BIZ-03** | Phase 2 | High | `[CONFIRMED]` | RC-07 | `src/features/tickets/model/ticketPermissions.ts:77` | Thiếu phạm vi SupportTeam (ADR-016): UI cho phép gán cho mọi Agent mà không kiểm tra team membership. |
| **BIZ-04** | Phase 2 | Medium | `[CONFIRMED]` | RC-08 | `src/features/auth/pages/AdminUsersPage.tsx:36` | Merge client-side danh sách user không có phân trang server-side, gãy khi vượt quá 200 users. |
| **BIZ-05** | Phase 2 | Low | `[CONFIRMED]` | RC-06 | `src/features/tickets/components/CreateTicketForm.tsx:1` | Form tạo phiếu không cho chọn Phòng ban (`requesterDepartmentId`) dù API backend hỗ trợ. |
| **ARCH-01**| Phase 4 | High | `[CONFIRMED]` | RC-04 | `src/shared/api/uploadClient.ts:27-38` | Tồn tại song song 2 nhánh upload (MinIO POST policy và R2 PUT), cản trở hoàn thiện ADR-017. |
| **ARCH-02**| Phase 4 | Medium | `[CONFIRMED]` | RC-02 | `src/shared/api/apiClient.ts:54` | Session version coupling toàn cục hủy toàn bộ query cache khi refresh token hoàn tất. |
| **ARCH-03**| Phase 4 | Medium | `[CONFIRMED]` | RC-05 | `src/app/router/WorkspaceAiPanels.tsx:47` | Khe cắm composition AI panel chưa bao bọc trạng thái đồng bộ dữ liệu phiếu cha. |
| **PERF-01**| Phase 4 | Medium | `[CONFIRMED]` | RC-08 | `src/features/tickets/components/AgentQueueToolbar.tsx:28` | Fetch toàn bộ danh bạ Agent không phân trang và không debounce trên mỗi lần mở chi tiết phiếu. |
| **PERF-02**| Phase 4 | Low | `[CONFIRMED]` | RC-09 | `src/features/tickets/components/TicketTimeline.tsx:12` | Toàn bộ dòng thời gian và markdown re-render lại khi có bình luận mới, thiếu memoization. |
| **REL-02** | Phase 4 | Medium | `[CONFIRMED]` | RC-05 | `src/features/tickets/hooks/useTicketWrite.ts:42` | Refetch khi gặp 403/404 chỉ ẩn chi tiết phiếu mà chưa dọn dẹp các cache hàng đợi liên quan. |
| **REL-03** | Phase 4 | Medium | `[CONFIRMED]` | RC-04 | `e2e/attachments.spec.ts:1` | Kiểm thử E2E Playwright chỉ mock API giả, chưa kiểm chứng tương thích upload R2 thực tế. |

<!-- PHASE_COMPLETE -->
