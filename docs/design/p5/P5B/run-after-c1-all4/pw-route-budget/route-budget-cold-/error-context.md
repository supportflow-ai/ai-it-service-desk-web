# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: route-budget.spec.ts >> cold /
- Location: e2e\route-budget.spec.ts:12:3

# Error details

```
Error: expect(received).toBeLessThanOrEqual(expected)

Expected: <= 8
Received:    13
```

# Page snapshot

```yaml
- generic [ref=e4]:
  - link "Bỏ qua tới nội dung" [ref=e5] [cursor=pointer]:
    - /url: "#noi-dung"
  - banner [ref=e6]:
    - generic [ref=e7]:
      - link "SupportFlow — Trang chủ" [ref=e8] [cursor=pointer]:
        - /url: /
        - generic [ref=e9]: SupportFlow
        - generic [ref=e13]: IT Desk
      - navigation "Các phần của trang" [ref=e14]:
        - link "Quy trình" [ref=e15] [cursor=pointer]:
          - /url: "#quy-trinh"
        - link "Tính năng" [ref=e16] [cursor=pointer]:
          - /url: "#tinh-nang"
        - link "Vai trò" [ref=e17] [cursor=pointer]:
          - /url: "#vai-tro"
        - link "Lộ trình" [ref=e18] [cursor=pointer]:
          - /url: "#lo-trinh"
        - link "Hỏi đáp" [ref=e19] [cursor=pointer]:
          - /url: "#faq"
      - generic [ref=e20]:
        - 'button "Giao diện: Theo hệ thống" [ref=e21] [cursor=pointer]':
          - img "desktop" [ref=e23]
        - link "Đăng nhập" [ref=e26] [cursor=pointer]:
          - /url: /login
        - link "Đăng ký" [ref=e27] [cursor=pointer]:
          - /url: /register
  - main [ref=e28]:
    - region [ref=e29]:
      - generic [ref=e30]:
        - generic [ref=e31]:
          - paragraph [ref=e32]: SupportFlow · IT Service Desk
          - heading [level=1] [ref=e33]:
            - text: Gửi yêu cầu IT một lần,
            - emphasis [ref=e34]: theo dõi đến khi xong
          - paragraph [ref=e35]: Mô tả sự cố một lần và theo dõi trọn vẹn quá trình xử lý. AI gợi ý phân loại, kỹ thuật viên kiểm duyệt và chọn nhóm tiếp nhận.
          - generic [ref=e36]:
            - link "Tạo yêu cầu hỗ trợ" [ref=e37] [cursor=pointer]:
              - /url: /tickets/new
              - text: Tạo yêu cầu hỗ trợ
              - generic [aria-hidden] [ref=e38]: →
            - link "Tra cứu phiếu của tôi" [ref=e39] [cursor=pointer]:
              - /url: /requester-dashboard/tickets
          - generic [ref=e40]:
            - link "Đăng nhập" [ref=e41] [cursor=pointer]:
              - /url: /login
            - generic [aria-hidden] [ref=e42]: ·
            - link "Tạo tài khoản" [ref=e43] [cursor=pointer]:
              - /url: /register
            - generic [aria-hidden] [ref=e44]: ·
            - link "Xem quy trình" [ref=e45] [cursor=pointer]:
              - /url: "#quy-trinh"
          - paragraph [ref=e49]: Mọi tài khoản mới đăng ký đều có quyền Người yêu cầu.
        - generic [ref=e50]:
          - generic [ref=e53]:
            - generic [ref=e54]:
              - generic [ref=e55]: Hàng đợi xử lý
              - generic [ref=e56]: Minh họa bố cục
            - generic [ref=e57]:
              - generic [ref=e58]:
                - generic [ref=e59]: Đang xử lý
                - generic [ref=e64]: Đã gửi
                - generic [ref=e69]: Đã giải quyết
              - generic [ref=e74]:
                - generic [ref=e75]:
                  - generic [ref=e76]: Vùng gợi ý phân loại AI
                  - generic [ref=e81]: Chờ IT duyệt
                - generic [ref=e82]:
                  - generic [ref=e83]:
                    - strong [ref=e84]: "Danh mục:"
                    - text: Theo nội dung yêu cầu
                  - generic [ref=e85]:
                    - strong [ref=e86]: "Quyết định:"
                    - text: Kỹ thuật viên xác nhận
          - paragraph [ref=e87]: Minh họa bố cục giao diện — không chứa dữ liệu ticket thật
    - region [ref=e88]:
      - generic [ref=e89]:
        - generic [ref=e90]:
          - paragraph [ref=e91]: Cách hoạt động
          - heading "Ba bước xử lý sự cố." [level=2] [ref=e92]
          - paragraph [ref=e93]: Trình tự rõ ràng từ lúc gửi yêu cầu đến khi xác nhận kết thúc.
        - list [ref=e94]:
          - listitem [ref=e95]:
            - generic [ref=e104]:
              - generic [ref=e105]: Bước 01
              - heading "Gửi yêu cầu" [level=3] [ref=e106]
              - paragraph [ref=e107]: Mô tả sự cố một lần, chọn danh mục và đính kèm tệp nếu cần để đội IT nắm rõ ngữ cảnh.
              - generic [ref=e108]: Biểu mẫu gọn, tự định danh người gửi
          - listitem [ref=e109]:
            - generic [ref=e116]:
              - generic [ref=e117]: Bước 02
              - heading "Tiếp nhận và xử lý" [level=3] [ref=e118]
              - paragraph [ref=e119]: Kỹ thuật viên kiểm tra gợi ý phân loại, nhận xử lý hoặc chuyển nhóm phù hợp kèm ghi chú nội bộ.
              - generic [ref=e120]: AI gợi ý, con người quyết định cuối cùng
          - listitem [ref=e121]:
            - generic [ref=e130]:
              - generic [ref=e131]: Bước 03
              - heading "Giải quyết và xác nhận" [level=3] [ref=e132]
              - paragraph [ref=e133]: IT cập nhật cách khắc phục; người gửi xác nhận đóng yêu cầu hoặc mở lại nếu sự cố chưa ổn.
              - generic [ref=e134]: Lưu đầy đủ lịch sử trao đổi minh bạch
    - region [ref=e135]:
      - generic [ref=e136]:
        - generic [ref=e137]:
          - paragraph [ref=e138]: Nền tảng cốt lõi
          - heading "Mọi thứ cho một vòng đời yêu cầu." [level=2] [ref=e139]
          - paragraph [ref=e140]: Thiết kế tinh gọn, tập trung vào tác vụ thật của đội ngũ hỗ trợ IT nội bộ.
        - generic [ref=e141]:
          - article [ref=e142]:
            - generic [ref=e143]: Cốt lõi
            - heading "Quản lý yêu cầu đa vai trò & Theo dõi tiến trình" [level=3] [ref=e150]
            - paragraph [ref=e151]: Tự phục vụ gửi yêu cầu và theo dõi trạng thái từ lúc tiếp nhận đến khi giải quyết xong. Phân định rõ ràng giữa Người yêu cầu, Kỹ thuật viên và Quản trị viên.
            - generic [aria-hidden] [ref=e152]:
              - generic [ref=e153]:
                - generic [ref=e154]: 1. Đã gửi
                - generic [ref=e158]: 2. Kiểm tra
                - generic [ref=e162]: 3. Hoàn tất
              - generic [ref=e163]:
                - generic [ref=e164]:
                  - term [ref=e165]: Tập trung
                  - definition [ref=e166]: Một luồng trao đổi xuyên suốt cho từng sự cố
                - generic [ref=e167]:
                  - term [ref=e168]: Kiểm soát
                  - definition [ref=e169]: Mỗi bước chuyển trạng thái đều lưu vết lịch sử
          - list [ref=e170]:
            - listitem [ref=e171]:
              - generic [ref=e176]:
                - generic [ref=e177]:
                  - heading "Trợ lý AI gợi ý phân loại" [level=3] [ref=e178]
                  - generic [ref=e179]: Human-in-the-loop
                - paragraph [ref=e180]: Đề xuất danh mục và mức độ ưu tiên theo nội dung sự cố. Mọi cập nhật đều do nhân viên IT kiểm duyệt trước khi áp dụng.
            - listitem [ref=e181]:
              - generic [ref=e186]:
                - generic [ref=e187]:
                  - heading "Hàng đợi tập trung cho kỹ thuật viên" [level=3] [ref=e188]
                  - generic [ref=e189]: Điều phối
                - paragraph [ref=e190]: Lọc theo trạng thái, danh mục và mức độ khẩn cấp. Nhận xử lý, phân công và chuyển nhóm tiếp nhận rõ ràng.
            - listitem [ref=e191]:
              - generic [ref=e196]:
                - generic [ref=e197]:
                  - heading "Trao đổi và ghi chú nội bộ" [level=3] [ref=e198]
                  - generic [ref=e199]: Bảo mật
                - paragraph [ref=e200]: Tách biệt bình luận công khai với người yêu cầu và ghi chú nội bộ chỉ kỹ thuật viên, quản trị viên nhìn thấy.
            - listitem [ref=e201]:
              - generic [ref=e206]:
                - generic [ref=e207]:
                  - heading "Tệp đính kèm rõ ràng" [level=3] [ref=e208]
                  - generic [ref=e209]: Minh chứng
                - paragraph [ref=e210]: Gửi ảnh chụp màn hình, tài liệu hoặc nhật ký sự cố (PDF, PNG, JPG, DOCX, TXT, ZIP tối đa 10 MB) ngay trên yêu cầu.
    - region [ref=e211]:
      - generic [ref=e212]:
        - generic [ref=e213]:
          - paragraph [ref=e214]: Phân quyền theo vai trò
          - heading "Một hệ thống, ba góc nhìn." [level=2] [ref=e215]
          - paragraph [ref=e216]: Chọn vai trò và tình huống minh họa để xem từng người dùng thao tác gì trên cùng một vòng đời yêu cầu.
        - generic [ref=e217]:
          - tablist "Góc nhìn theo vai trò" [ref=e218]:
            - tab "Người gửi Requester" [selected] [ref=e219] [cursor=pointer]:
              - generic [ref=e220]: Người gửi
              - generic [ref=e221]: Requester
            - tab "Kỹ thuật viên Agent" [ref=e222] [cursor=pointer]:
              - generic [ref=e223]: Kỹ thuật viên
              - generic [ref=e224]: Agent
            - tab "Quản trị viên Admin" [ref=e225] [cursor=pointer]:
              - generic [ref=e226]: Quản trị viên
              - generic [ref=e227]: Admin
          - tabpanel "Người gửi Requester" [ref=e228]:
            - complementary "Kịch bản minh họa" [ref=e229]:
              - paragraph [ref=e230]: Kịch bản minh họa
              - generic [ref=e231]:
                - button "Mất kết nối VPN Chờ phân loại" [pressed] [ref=e232] [cursor=pointer]:
                  - generic [ref=e233]: Mất kết nối VPN
                  - generic [ref=e234]: Chờ phân loại
                - button "Đặt lại xác thực 2 bước Đang kiểm tra" [ref=e235] [cursor=pointer]:
                  - generic [ref=e236]: Đặt lại xác thực 2 bước
                  - generic [ref=e237]: Đang kiểm tra
                - button "Máy in kẹt giấy khay 2 Bản nháp" [ref=e238] [cursor=pointer]:
                  - generic [ref=e239]: Máy in kẹt giấy khay 2
                  - generic [ref=e240]: Bản nháp
              - paragraph [ref=e241]: Mô phỏng tại trình duyệt · không chứa dữ liệu thật
            - article [ref=e242]:
              - generic [ref=e243]:
                - generic [ref=e244]: Chờ phân loại
                - generic [ref=e245]: Tình huống mẫu
              - heading "Mất kết nối VPN" [level=3] [ref=e252]
              - paragraph [ref=e253]: Không thể truy cập máy chủ nội bộ khi làm việc từ xa trên máy tính cá nhân.
              - generic [ref=e254]: Đã tiếp nhận mô tả. Kỹ thuật viên sẽ kiểm tra gợi ý phân loại.
              - button "Xem phía kỹ thuật viên →" [ref=e256] [cursor=pointer]
              - generic [ref=e257]:
                - paragraph [ref=e258]: Tạo yêu cầu và theo dõi phản hồi ở một nơi.
                - list [ref=e259]:
                  - listitem [ref=e260]:
                    - generic [ref=e264]: Gửi và theo dõi tiến độ yêu cầu của mình
                  - listitem [ref=e265]:
                    - generic [ref=e269]: Bình luận và đính kèm tệp minh chứng
                  - listitem [ref=e270]:
                    - generic [ref=e274]: Xác nhận đóng hoặc mở lại khi chưa hết lỗi
    - region [ref=e275]:
      - generic [ref=e276]:
        - generic [ref=e277]:
          - paragraph [ref=e278]: Định hướng phát triển
          - heading "Sắp ra mắt & lộ trình." [level=2] [ref=e279]
          - paragraph [ref=e280]: Những hạng mục đang được hoàn thiện kết nối và mở rộng theo từng giai đoạn.
        - list [ref=e281]:
          - listitem [ref=e282]:
            - generic [ref=e284]:
              - generic [ref=e285]:
                - generic [ref=e286]: Sắp có
                - generic [ref=e287]: Tích hợp luồng kiểm duyệt AI
              - heading "Gợi ý phân loại bằng AI" [level=3] [ref=e288]
              - paragraph [ref=e289]: Kỹ thuật viên sẽ nhận gợi ý danh mục, mức ảnh hưởng và mức khẩn cấp để xem xét. Mọi quyết định vẫn do con người duyệt.
          - listitem [ref=e290]:
            - generic [ref=e292]:
              - generic [ref=e293]:
                - generic [ref=e294]: Sắp có
                - generic [ref=e295]: Tự phục vụ thông minh
              - heading "Kho tri thức" [level=3] [ref=e296]
              - paragraph [ref=e297]: Bài viết hướng dẫn để tự tìm câu trả lời trước khi gửi yêu cầu.
          - listitem [ref=e298]:
            - generic [ref=e300]:
              - generic [ref=e301]:
                - generic [ref=e302]: Lộ trình
                - generic [ref=e303]: Lưu trữ đám mây
              - heading "Đính kèm tệp trực tiếp qua Cloudflare R2" [level=3] [ref=e304]
              - paragraph [ref=e305]: Tải tệp trực tiếp lên kho lưu trữ đối tượng qua đường dẫn ký sẵn, tối ưu băng thông và kiểm soát truy cập.
          - listitem [ref=e306]:
            - generic [ref=e308]:
              - generic [ref=e309]:
                - generic [ref=e310]: Lộ trình
                - generic [ref=e311]: Xác thực tập trung
              - heading "Đăng nhập một lần SSO doanh nghiệp" [level=3] [ref=e312]
              - paragraph [ref=e313]: Tích hợp xác thực tập trung SAML 2.0 / OpenID Connect cho tổ chức và trường học có nhiều thành viên.
    - region [ref=e314]:
      - generic [ref=e315]:
        - generic [ref=e316]:
          - paragraph [ref=e317]: Giải đáp
          - heading "Bạn muốn biết thêm?" [level=2] [ref=e318]
          - paragraph [ref=e319]: Những câu hỏi phổ biến khi bắt đầu sử dụng SupportFlow.
        - generic [ref=e320]:
          - group [ref=e321]:
            - generic "Tôi có cần biết lỗi thuộc nhóm nào trước khi gửi? +" [ref=e322] [cursor=pointer]
            - paragraph [ref=e324]: Không cần. Bạn chỉ cần mô tả điều đang xảy ra, thiết bị và thời điểm gặp lỗi. Đội IT sẽ kiểm tra gợi ý phân loại và chuyển yêu cầu đến nhóm phù hợp.
          - group [ref=e325]:
            - generic "AI có tự quyết định chuyển ticket không? +" [ref=e326] [cursor=pointer]
          - group [ref=e327]:
            - generic "Tài khoản mới đăng ký có quyền gì? +" [ref=e328] [cursor=pointer]
          - group [ref=e329]:
            - generic "Hệ thống có yêu cầu cài đặt phần mềm không? +" [ref=e330] [cursor=pointer]
    - region [ref=e331]:
      - generic [ref=e332]:
        - generic [ref=e333]: Bắt đầu ngay
        - heading "Gửi yêu cầu đầu tiên của bạn." [level=2] [ref=e334]
        - paragraph [ref=e335]: Mở một yêu cầu hỗ trợ IT, theo dõi tiến trình minh bạch và xác nhận khi sự cố đã được xử lý xong.
        - generic [ref=e336]:
          - link "Tạo yêu cầu ngay" [ref=e337] [cursor=pointer]:
            - /url: /tickets/new
            - text: Tạo yêu cầu ngay
            - generic [aria-hidden] [ref=e338]: →
          - link "Tạo tài khoản" [ref=e339] [cursor=pointer]:
            - /url: /register
          - link "Đăng nhập" [ref=e340] [cursor=pointer]:
            - /url: /login
  - contentinfo [ref=e341]:
    - generic [ref=e342]:
      - generic [ref=e343]:
        - link "SupportFlow — Về đầu trang" [ref=e344] [cursor=pointer]:
          - /url: /
          - generic [ref=e345]: SupportFlow
        - generic [ref=e349]: Hệ thống IT Service Desk nội bộ
      - generic [ref=e350]:
        - link "Quy trình" [ref=e351] [cursor=pointer]:
          - /url: "#quy-trinh"
        - link "Tính năng" [ref=e352] [cursor=pointer]:
          - /url: "#tinh-nang"
        - link "Vai trò" [ref=e353] [cursor=pointer]:
          - /url: "#vai-tro"
        - link "Lộ trình" [ref=e354] [cursor=pointer]:
          - /url: "#lo-trinh"
        - link "Hỏi đáp" [ref=e355] [cursor=pointer]:
          - /url: "#faq"
        - link "Phiếu hỗ trợ" [ref=e356] [cursor=pointer]:
          - /url: /requester-dashboard/tickets
        - link "Đăng nhập" [ref=e357] [cursor=pointer]:
          - /url: /login
        - link "Đăng ký" [ref=e358] [cursor=pointer]:
          - /url: /register
```

# Test source

```ts
  1  | import { storedSession } from '../tests/proof';
  2  | import { test, expect } from './fixtures';
  3  | import { ticketA } from '../tests/fixtures';
  4  | 
  5  | // Cold production preview, decoded bytes and requests. Keep headroom for minor dependency updates.
  6  | for (const [route, bytes, requests] of [
  7  |   ['/', 1_100_000, 8],
  8  |   ['/login', 1_100_000, 6],
  9  |   ['/requester-dashboard/tickets', 1_350_000, 11],
  10 |   ['/requester-dashboard/tickets/' + ticketA.id, 1_250_000, 18],
  11 | ] as const) {
  12 |   test('cold ' + route, async ({ page, api }) => {
  13 |     api.tickets = [ticketA];
  14 |     if (route.startsWith('/requester')) await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  15 |     await page.goto(route);
  16 |     await page.waitForLoadState('networkidle');
  17 |     expect(new URL(page.url()).pathname).toBe(route);
  18 |     if (route.startsWith('/requester')) await expect(page.getByText(ticketA.title, { exact: false }).first()).toBeVisible();
  19 |     else if (route === '/login') await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  20 |     else await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  21 |     const values = await page.evaluate(() => {
  22 |       const scripts = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(e => new URL(e.name).pathname.endsWith('.js'));
  23 |       return {
  24 |         js: scripts.reduce((sum, e) => sum + e.decodedBodySize, 0),
  25 |         transfer: scripts.reduce((sum, e) => sum + e.transferSize, 0),
  26 |         count: scripts.length,
  27 |       };
  28 |     });
  29 |     expect(values.js).toBeGreaterThan(0);
  30 |     expect(values.js).toBeLessThanOrEqual(bytes);
> 31 |     expect(values.count).toBeLessThanOrEqual(requests);
     |                          ^ Error: expect(received).toBeLessThanOrEqual(expected)
  32 |     await test.info().attach('route-budget', { body: JSON.stringify(values), contentType: 'application/json' });
  33 |   });
  34 | }
  35 | 
```