# SupportFlow FE · Đề xuất P5–P7 Futami × Linear

Bản trình duyệt ngày 23/12/2026 · Mục Orca 29 · Chưa giao triển khai

## Quyết định cần duyệt

Đề xuất chia phần việc còn lại thành P5 ổn định kiểm thử và hiệu năng, P6 hoàn thiện tích hợp gợi ý tri thức trong Ticket Workspace, P7 nghiệm thu liên vai trò và bàn giao. Tài liệu hiện có ghi nhận cảnh báo dung lượng cho P5+ nhưng chưa ấn định trọn phạm vi từng P. Đây là phương án phân bổ mới. S1–S6 là các đợt cải thiện giao diện đã triển khai. S7 là vòng kiểm chứng tích hợp của các đợt đó.

Giữ Hero, mẫu Ticket Workspace mềm mại đã duyệt, màu và kiểu chữ S1, component S2, Landing S3, shell và xác thực S4, ticket và AI S5, quản trị, tri thức và báo cáo S6. Chỉ thay đổi giao diện khi có lỗi tái hiện được hoặc trạng thái mới trong P6. Không thiết kế lại cả trang, đổi quyền, bổ sung endpoint, nâng dependency lớn, đổi cấu hình live, ghi Git hoặc triển khai production.

### Mốc xuất phát và phụ thuộc

| Mốc | Bằng chứng phải đọc | Điều kiện đi tiếp |
|---|---|---|
| Trước khi giao việc | AGENTS.md, docs/design/DESIGN_SYSTEM.md, SCREEN_INVENTORY.md, QA_CHECKLIST.md, docs/architecture/api-baseline.md, review S7 và log mới nhất | Chủ dự án duyệt kế hoạch. Ghi HEAD, trạng thái thay đổi gồm cả tệp mới, hash mã/test/config và Node thực chạy. Tách thay đổi của người dùng khỏi phạm vi từng nhóm. |
| P5A | Log Vitest tích hợp, kết quả chạy riêng và mã lỗi | Có thể xử lý lỗi đang chặn S7 ngay sau duyệt. Nếu S7 đã đạt thì chỉ kiểm tra khả năng tái chạy và lưu log. |
| P5B và P5C | Bản build cùng mã nguồn, cấu hình route và bộ audit hiện có | Khởi động sau khi khóa mốc đo ban đầu. Có thể phân tích song song với P5A. Không chạy build và suite nặng trong khi đo thời gian Vitest. |
| P6 | P5 đã qua kiểm chứng và S7 đã đóng các lỗi bắt buộc | Xác minh hợp đồng, quyền và hành vi runtime trước khi nối API. |
| P7 | Bản tích hợp P5 và P6 đã qua review | Nghiệm thu trên cùng phiên bản mã. Ghi riêng phần bị chặn và chuyển chủ dự án quyết định phát hành. |

## Quy tắc giao việc

- ThapCam_Bot điều phối, lập danh sách tệp cụ thể trước mỗi lượt, đối chiếu thay đổi, tích hợp theo thứ tự và tổng hợp báo cáo. Antigravity `gemini-helium` high thực hiện. Codex `gpt-6-luna` high kiểm chứng độc lập theo chỉ định mới nhất. Kiểm tra agent, model và effort thực chạy với cấu hình. Khi lệch hoặc hết quota, giữ bằng chứng và chuyển BOSS_LAPTOP xử lý.
- Đi theo hướng main/App → app → features → shared. Dùng public index khi vượt ranh giới feature, ưu tiên ghép bằng props ở app. Không import sâu sang feature khác. Nếu buộc thêm phụ thuộc, cập nhật registry, tài liệu và ca kiểm tra biên trong phạm vi được duyệt trước.
- TypeScript theo cấu hình repo, giữ quy tắc số tệp mỗi thư mục và kiểm soát tệp trên 300 dòng. Tách logic theo trách nhiệm. UI không gọi HTTP trực tiếp. Dùng client, adapter, hook, TanStack Query và quy tắc phiên hiện hữu. Tôn trọng allowedActions và quyền từ backend. Không suy ra quyền từ nhãn giao diện.
- Giữ alias, token sáng/tối, Ant Design, focus, reduced motion và CSP. Không hardcode màu mới, dữ liệu giả trong sản phẩm, nội dung lỗi thô của nhà cung cấp, token truy cập hoặc dữ liệu cá nhân vào bằng chứng.
- Mỗi gói chỉ ghi các đường dẫn chỉ định cùng thư mục bằng chứng riêng `docs/design/pN/<gói>/<lượt>/`. Chụp trạng thái trước/sau. Tệp dùng chung do một người sở hữu. Dừng phần chồng lấn, tiếp tục phần độc lập. Không stage, commit, push, tạo PR hay sửa file do Orca quản lý.

## P5 · Ổn định bản tích hợp

### P5A · Xử lý lỗi kiểm thử có bằng chứng

**Đầu vào** gồm run.txt, vitest.log, stderr.log, results.json mới nhất của S7, test nguồn và lịch sử các ca chậm. So sánh cùng Node 22.24.0, cấu hình và mã nguồn. Không dùng số ca từ S0 để kết luận cho bản mới.

**Phạm vi ghi** chỉ gồm tệp test phát sinh lỗi được xác nhận sau khi đọc log. Mở gói riêng nếu tái hiện lỗi sản phẩm. Giữ nguyên test setup toàn cục, timeout, assertion, chế độ retry và cấu hình CI.

1. Ghi tệp, tên ca, bước, lỗi đầu tiên, thời lượng và mức song song. Phân biệt timeout, sai kỳ vọng, lỗi nạp module, lỗi sau teardown và trường hợp tiến trình chưa kết thúc.
2. Chạy riêng ca lỗi, chạy cả tệp rồi chạy cùng nhóm liên quan. Nếu chậm, đo thời gian render, MSW, truy vấn role và thao tác người dùng. Thu hẹp truy vấn theo dialog hoặc vùng có ngữ nghĩa khi bằng chứng chỉ ra chi phí quét DOM. Giữ kiểm tra keyboard, validation, focus và tương tác thật tương ứng.
3. Lưu bản tái hiện trước sửa, kết quả sau sửa với một và hai worker. Chạy full suite hai worker trên mã tích hợp, thu stdout, stderr, JSON và exit code thật. Nếu suite dừng in log, kiểm tra tiến trình, CPU và tệp cuối trước khi kết luận bị treo.

**Đạt** khi mọi ca lỗi được giải thích và kiểm tra lại, full Vitest thoát 0, không có lỗi ngoài test hoặc số ca bị bỏ qua tăng. Một lượt chạy riêng đạt không xóa lỗi của lượt full. Bàn giao bảng lỗi theo tên đầy đủ cùng đường dẫn log. Nếu phải sửa nghiệp vụ ngoài phạm vi, báo chặn và xin quyết định riêng.

### P5B · Dung lượng và tải tuyến

**Đầu vào** gồm vite.config, src/app/router, đồ thị import, build mới và e2e/route-budget.spec.ts. Cảnh báo cũ khoảng 783 kB là mốc tham khảo. Đo lại kích thước thực, gzip, JS đã giải mã và số request ở preview production với cache lạnh.

**Phạm vi ghi** giới hạn ở cấu hình Vite và khai báo tải module trong src/app/router sau khi xác định nguyên nhân. Không đổi URL, route guard, public API hay ngưỡng kiểm thử. So sánh import đồng bộ với lazy route sẵn có. Chỉ tách module khi giảm tải ban đầu mà không làm tăng lỗi tải hoặc phá ngân sách. Kiểm tra chuyển trang, deep link, reload, fallback lỗi tải, quay lại trang và đường dẫn asset khi có RELEASE_ASSET_BASE.

| Tuyến | JS giải mã tối đa (byte) | Request JS tối đa |
|---|---:|---:|
| / | 1.100.000 | 8 |
| /login | 1.100.000 | 6 |
| /requester-dashboard/tickets | 1.350.000 | 11 |
| /requester-dashboard/tickets/:id | 1.250.000 | 18 |

**Đạt** khi 4/4 ngân sách đạt, build và session/flows đạt. Xuất bảng byte, request và chunk trước/sau. Nếu không có lợi ích đo được, giữ mã cũ và ghi nguyên nhân. Không tăng ngưỡng Vite để ẩn cảnh báo.

### P5C · Kiểm thử giao diện có thể chạy lại

**Đầu vào** gồm docs/design/s0-harness-recovery, audit S4–S6, e2e/fixtures.ts và followup-escape.md. **Phạm vi ghi** trong thư mục bằng chứng P5C cho script và hướng dẫn, không ghi đè bằng chứng cũ hoặc sửa component dùng chung.

- Chuẩn hóa tham số base URL, cổng riêng, theme, viewport và thư mục đầu ra. Chỉ dùng fixture loopback. Chụp lỗi console, nội dung tràn bên trong card, bảng và trang, focus, màu thực và ảnh có tên theo tuyến/vai trò.
- Đo riêng Escape trong hiệu ứng mở và sau khi focus vào dialog ở /support-teams. Dùng tín hiệu focus thật, không chèn sleep cố định. Xác nhận đóng và trả focus đúng nút mở ở cả chế độ thường và giảm chuyển động. Nếu cần thay đổi hành vi trước khi focus, báo riêng phạm vi ActionModal.
- **Đạt** khi người review chạy lại được bằng một lệnh đã ghi, thu JSON và ảnh đủ trường hợp, thiếu fixture hoặc route sai phải báo lỗi. Giữ hành vi cuộn ngang có chủ đích trong bảng SLA, kiểm tra cột cuối truy cập được bằng bàn phím ở 1366 px.

## P6 · Luồng gợi ý tri thức trong Ticket Workspace

### P6A · Hợp đồng và dữ liệu

**Đầu vào** gồm GET /api/tickets/{id}/rag-suggestions, operation GetTicketRagSuggestions, RagSuggestionView, RagCitationDto, src/features/ai-assistance/model/rag.types.ts và luồng triage đã có. Tài liệu OpenAPI mô tả runtime hiện trả NoEvidence với answer null và citations rỗng. Không cam kết có câu trả lời thật từ AI.

**Phạm vi ghi** trong src/features/ai-assistance/api, hooks, model và unit test cùng vị trí. Chốt trước kiểu trả về cho P6B và bộ fixture cho P6C. Thêm adapter theo quy ước aiApi, aiContract, aiQueries. Tách khóa theo ticket và phiên, xét revision khi có từ nguồn hiện hữu. Hủy yêu cầu khi đổi phiếu, chặn phản hồi đến muộn, loại dữ liệu cũ khi mất quyền hoặc đăng xuất. Không sửa snapshot hoặc sinh endpoint từ phỏng đoán.

**Đạt** khi unit test và MSW xác minh đường dẫn, kiểu UUID, NoEvidence, null, mảng rỗng, outcome lạ, response thiếu trường, timeout, mạng lỗi, 401/403/404 và đổi A → B khi A trả chậm. Kiểm tra không tự gọi lại vô hạn. Lưu bảng HTTP → trạng thái UI, test và kết quả contract:check. Nếu backend chưa cho phép gọi theo vai trò, dừng kết nối cho vai trò đó.

### P6B · Bảng gợi ý và nguồn trích dẫn

**Đầu vào** gồm giao diện hook do P6A thống nhất, WorkspaceRagPanel, RagEvidencePanel, RagCitationList, RagFallbackNotice, RagSourceAdapter và ảnh Ticket Workspace đã duyệt. **Phạm vi ghi** trong components/rag cùng test đi kèm. Giao diện giữa feature chỉ đổi khi có phê duyệt tệp bổ sung.

- Thay giá trị null cố định bằng kết quả hook khi có quyền và đủ điều kiện. Tách chưa bật, đang tải, không có bằng chứng, mất quyền, dịch vụ gián đoạn và kết quả có nguồn. Dọn dữ liệu cũ trước khi hiển thị trạng thái mới.
- Dùng đường dẫn tìm kiếm kho tri thức do app truyền. Chỉ mở nguồn hợp lệ theo adapter và quyền. Đoạn trích là văn bản thuần. Không biến score thành xác suất, không chèn HTML hay tự áp dụng phản hồi. Giữ thao tác phê duyệt của IT.
- **Đạt** khi người dùng đọc được nội dung dài trên 360/390 px, dùng Tab/Enter được, focus không mất khi tải lại, không lộ dữ liệu sau 403/404, theme sáng và tối đạt tương phản. Lưu ảnh từng trạng thái và kiểm tra chống hiển thị markup thực thi. Gắn nhãn rõ ảnh giả lập Answered.

### P6C · Kiểm thử xuyên tuyến và quyền

**Đầu vào** gồm hợp đồng P6A, route /agent-workspace/tickets/:id, e2e/fixtures.ts và dữ liệu kiểm thử được phép. **Phạm vi ghi** một spec E2E RAG mới và fixture riêng cùng nhóm. Chỉ một người sửa e2e/fixtures.ts nếu thật sự cần. Không chạm mã sản phẩm.

| Tình huống | Kỳ vọng có thể quan sát |
|---|---|
| Phiếu hợp lệ, NoEvidence | Không bịa câu trả lời, có lối sang tìm kiếm khi được phép. |
| Answered có nguồn, giả lập | Tiêu đề và đoạn trích đúng, nhấn nguồn đi đúng bài được phép, không tự ghi bình luận. |
| Nguồn thiếu, bị thu hồi hoặc ID lỗi | Không có liên kết nguy hiểm hoặc văn bản cũ, còn đường quay lại phiếu. |
| Requester không có quyền, phiên hết hạn | Guard theo quyền thực, không gọi API trái phép, không còn nội dung trước đó. |
| Đổi phiếu, logout, 403/404, trả kết quả sai thứ tự | Không hiển thị lại câu trả lời của phiếu A trên B hoặc ở phiên khác. |
| Timeout, 5xx và phản hồi rỗng | Có thông báo an toàn và cách thử lại phù hợp, nghiệp vụ ticket vẫn dùng được. |

**Đạt** khi chạy lại spec trên build tích hợp, cả regression ticket, AI và knowledge đều đạt. Lưu log mạng đã lược thông tin nhạy cảm, số request và ảnh. Chỉ đánh dấu live khi có bằng chứng độc lập trên stack thật. Nếu embedding vẫn noop hoặc chưa xác nhận xác thực S2S, ghi giới hạn và chuyển hạng mục hạ tầng riêng.

## P7 · Nghiệm thu và bàn giao

### P7A · Kiểm chứng bản tích hợp

Luna High đọc toàn bộ diff và manifest của P5–P6, kiểm tra không lẫn thay đổi ngoài phạm vi hoặc tệp bị bỏ sót. Chỉ ghi bằng chứng. Dùng Node 22.24.0 cùng lockfile hiện hữu. Chạy tuần tự, lưu lệnh, timestamp, phiên bản, mã thoát thật, stdout, stderr và JSON khi có.

1. `git diff --check`, kiểm tra tệp mới và đối chiếu hash. Chạy `npm run lint` gồm arch:check, `npm run typecheck` gồm app/test/contracts và `npm run contract:check`.
2. Chạy full Vitest `node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=verbose --reporter=json --outputFile.json=<đường-dẫn-mới>/results.json`. Không chạy suite nặng khác đồng thời. Đối chiếu tổng số tệp, tên ca, lỗi, bỏ qua và lỗi tiến trình.
3. Chạy `npm run build`, `npm run test:e2e` với fixture trên bản build đó. Xác nhận đủ flows, session, responsive, attachments, knowledge, knowledge-reader, support-teams, mock-gaps và bốn ngân sách tuyến. Không cộng hai lần suite con. Phân biệt test live và fixture theo cấu hình thực.
4. **Đạt** khi mọi lệnh bắt buộc exit 0, không còn lỗi mới, không bỏ bớt ca hoặc thay đổi giới hạn để đạt. Nộp bảng so với lần đo P5 và lý do mọi thay đổi số lượng test.

### P7B · Kiểm tra thị giác, khả năng truy cập và phân quyền

Luna High dùng harness P5C trên cùng build. Chỉ ghi ảnh, số đo DOM, lỗi console và báo cáo. Đối chiếu ảnh gốc, Hero và mẫu mềm mại. Không chấp nhận chỉ dựa vào màu token tính toán.

- Chạy 7 kích thước × 3 vai trò × 3 theme = 63 trường hợp đăng nhập và 21 Landing khách. Kiểm tra system chuyển tối → sáng. Chạy riêng 34 lượt tuyến chính và 10 lượt bổ sung theo danh sách harness. Ghi URL kỳ vọng, URL thực và heading để tránh tính nhầm trang 403 là pass.
- Kiểm tra Landing và tab vai trò, đăng nhập, sidebar thu gọn, form tạo phiếu, hàng đợi, Triage dài, ghi chú nội bộ, nguồn AI, kho tri thức, Users, Departments, quản lý đội và báo cáo. Đo cả bố cục con. Chú ý 360, 390 và 1366 px.
- Kiểm tra 6 dialog bằng Escape và trả focus, 2 lượt logout bàn phím trên mobile, tương tác Users/Departments bằng click thật, giảm chuyển động, focus 2 px. Đo chữ thường ≥ 4,5:1, chữ lớn và biên thiết yếu ≥ 3:1 với nền kề. Thử disabled → enabled ngay lúc đổi, hover và focus.
- **Đạt** khi không tràn/cắt nội dung ngoài vùng cuộn hợp lệ, không lỗi console bất ngờ, không lộ quyền, mọi trạng thái có ảnh và kết quả. Ghi riêng các khác biệt thẩm mỹ với lỗi chức năng.

### P7C · Kiểm tra live và hồ sơ phát hành

Luna High kiểm tra chỉ đọc FE 5173, proxy, Backend 5000, PostgreSQL và AI 8000 khi được phép và khả dụng. Dùng cổng đã cấu hình nếu khác. Kiểm tra health/live, ready, phản hồi 401 dự kiến khi chưa xác thực, kết nối Backend → AI, DB readiness và tình trạng embedding riêng. Không ghi bí mật, không tự thay cấu hình, cài provider, migration, seed, gửi OTP hoặc ghi dữ liệu thật. Đọc trước cấu hình và hành vi từng test live. Chỉ chạy ca cần xác thực hoặc ghi khi có môi trường, tài khoản kiểm thử và quyền tương ứng.

**Đầu ra** gồm bảng trạng thái từng dịch vụ, phân biệt readiness với inference đã xác thực, nhật ký lỗi đã ẩn dữ liệu, manifest tệp, ảnh trước/sau, cảnh báo bundle, giới hạn và phương án hoàn tác theo từng gói. Hoàn tác chỉ các thay đổi thuộc gói bị lỗi sau khi đối chiếu với bản gốc, giữ nguyên phần việc người khác. Không tự động rollback hay phát hành.

## Điều phối song song và vòng sửa

| Đợt | Có thể chạy đồng thời | Thứ tự tích hợp |
|---|---|---|
| 1 | Helium P5A kiểm tra lỗi, P5B đọc import, P5C chuẩn bị script | P5A → đo P5B trên mốc ổn định → P5C → Luna kiểm chứng |
| 2 | Helium P6A chốt kiểu trước, sau đó P6B làm UI và P6C viết test độc lập | P6A → P6B → P6C → Luna chạy test và review |
| 3 | P7A kiểm tra diff, P7C kiểm tra dịch vụ chỉ đọc nếu tách môi trường | Suite nặng P7A → P7B → P7C xác nhận và tổng hợp |

Mỗi phát hiện ghi ID, mức độ, tệp/dòng, vai trò, bước tái hiện, kết quả mong đợi/thực tế, bằng chứng, người sửa và cách kiểm tra lại. Helium sửa tối thiểu, bổ sung ca hồi quy thích hợp, chạy test liên quan. Luna tự tái hiện và xác nhận trên bản sửa, chạy lại các cổng chịu ảnh hưởng. Nếu thay đổi mã sau P7 phải tạo lại build và bằng chứng liên quan. Sau hai vòng không tiến triển, ngừng sửa phần đó và báo nguyên nhân cùng phương án để chủ dự án quyết định.

- **PASS** khi mọi cổng bắt buộc trên cùng phiên bản đạt, không còn lỗi mở trong phạm vi và bằng chứng đầy đủ.
- **PASS có giới hạn** chỉ cho cảnh báo hoặc phần ngoài phạm vi được chấp nhận rõ ràng. Nêu điều chưa kiểm chứng.
- **Cần sửa** khi có lỗi tái hiện, suite thất bại hoặc vi phạm kiến trúc/quyền.
- **Chưa xác minh** khi thiếu môi trường, log, reviewer hợp lệ hoặc tiến trình không có kết quả. Không chuyển trạng thái này thành PASS.

Chủ dự án duyệt phạm vi P5–P7 trước lần giao việc đầu tiên. Quyết định phát hành, ghi Git và thay đổi hạ tầng nằm ngoài đề xuất này.

