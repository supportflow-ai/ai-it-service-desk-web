# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: route-budget.spec.ts >> cold /requester-dashboard/tickets/10000000-0000-0000-0000-000000000001
- Location: e2e\route-budget.spec.ts:12:3

# Error details

```
Error: expect(received).toBeLessThanOrEqual(expected)

Expected: <= 18
Received:    21
```

# Page snapshot

```yaml
- generic [ref=e4]:
  - complementary [ref=e5]:
    - generic [ref=e6]:
      - generic [ref=e7]:
        - link "SupportFlow – Trang chủ" [ref=e8] [cursor=pointer]:
          - /url: /
          - generic [ref=e9]: SupportFlow
        - generic [ref=e13]: Hệ thống hỗ trợ IT nội bộ
      - menu [ref=e15]:
        - menuitem "appstore Tổng quan" [ref=e16] [cursor=pointer]:
          - img "appstore" [ref=e17]
          - generic [ref=e20]: Tổng quan
        - menuitem "plus-circle Tạo yêu cầu" [ref=e21] [cursor=pointer]:
          - img "plus-circle" [ref=e22]
          - generic [ref=e26]: Tạo yêu cầu
        - menuitem "check-square Yêu cầu của tôi" [ref=e27] [cursor=pointer]:
          - img "check-square" [ref=e28]
          - generic [ref=e32]: Yêu cầu của tôi
        - menuitem "book Kho tri thức" [ref=e33] [cursor=pointer]:
          - img "book" [ref=e34]
          - generic [ref=e37]: Kho tri thức
      - generic [ref=e38]:
        - generic [ref=e39]: synthetic@example.invalid
        - generic [ref=e40]: Người yêu cầu
  - generic [ref=e41]:
    - banner [ref=e42]:
      - generic "Chưa hỗ trợ tìm kiếm" [ref=e43]:
        - generic [ref=e44]:
          - img "search" [ref=e46]
          - textbox "Tìm kiếm (chưa hỗ trợ)" [disabled] [ref=e49]:
            - /placeholder: "Tìm kiếm: chưa hỗ trợ"
      - generic [ref=e50]:
        - 'button "Giao diện: Theo hệ thống" [ref=e51] [cursor=pointer]':
          - img "desktop" [ref=e53]
        - button "Thông báo (chưa hỗ trợ)" [disabled] [ref=e56]:
          - generic:
            - img "bell"
        - generic [ref=e57]: Xin chào, synthetic@example.invalid
        - button "key Đổi mật khẩu" [ref=e58] [cursor=pointer]:
          - img "key" [ref=e60]
          - generic [ref=e63]: Đổi mật khẩu
        - button "logout Đăng xuất" [ref=e64] [cursor=pointer]:
          - img "logout" [ref=e66]
          - generic [ref=e69]: Đăng xuất
    - main [ref=e70]:
      - generic [ref=e71]:
        - navigation "Điều hướng yêu cầu" [ref=e72]:
          - link "Quay lại danh sách" [ref=e73] [cursor=pointer]:
            - /url: /requester-dashboard/tickets
          - generic [aria-hidden] [ref=e78]: /
          - generic [ref=e79]: IT-2026-0001
        - generic [ref=e80]:
          - generic [ref=e83]:
            - generic [ref=e84]:
              - generic [ref=e86]:
                - generic [ref=e87]: IT-2026-0001
                - generic [ref=e89]: Đã gửi
              - heading "Ticket A" [level=2] [ref=e91]
            - generic [ref=e92]:
              - generic [ref=e93]:
                - generic [ref=e94]:
                  - term [ref=e95]: Danh mục
                  - definition [ref=e96]: Mạng & Wi-Fi
                - generic [ref=e97]:
                  - term [ref=e98]: Ngày tạo
                  - definition [ref=e99]: 07:00:00 19/10/2026
              - generic [ref=e100]:
                - generic [ref=e101]: Mô tả chi tiết
                - generic [ref=e102]: Mô tả sự cố A đầy đủ.
          - generic [ref=e105]:
            - generic [ref=e106]: Thao tác xử lý
            - generic [ref=e109]: Không có thao tác nào khả dụng với trạng thái hiện tại và vai trò của bạn.
          - generic [ref=e113]:
            - generic [ref=e115]:
              - generic [ref=e117]:
                - img "paper-clip" [ref=e118]
                - generic [ref=e121]: Tệp đính kèm (0)
              - button "upload Đính kèm tệp" [ref=e123] [cursor=pointer]:
                - img "upload" [ref=e125]
                - generic [ref=e128]: Đính kèm tệp
            - generic [ref=e130]:
              - img "Trống" [ref=e132]
              - generic [ref=e138]: "Chưa có tệp đính kèm nào (Tối đa 10 MB mỗi tệp, 10 tệp và 50 MB mỗi phiếu: PDF, PNG, JPG, DOCX, TXT, ZIP)."
          - generic [ref=e141]:
            - generic [ref=e142]: Hoạt động & Trao đổi
            - generic [ref=e146]:
              - img "Trống" [ref=e148]
              - generic [ref=e154]: Chưa có trao đổi nào cho ticket này.
          - generic [ref=e157]:
            - generic [ref=e158]: Soạn phản hồi
            - generic [ref=e161]:
              - generic [ref=e162]:
                - textbox "Nội dung bình luận" [ref=e163]:
                  - /placeholder: Phản hồi này đội hỗ trợ IT sẽ nhìn thấy
                - generic: 0 / 4000
              - button "Gửi bình luận" [disabled] [ref=e167]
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