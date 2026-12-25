# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: route-budget.spec.ts >> cold /requester-dashboard/tickets
- Location: e2e\route-budget.spec.ts:12:3

# Error details

```
Error: expect(received).toBeLessThanOrEqual(expected)

Expected: <= 11
Received:    14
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
        - generic [ref=e72]:
          - heading "Yêu cầu hỗ trợ của tôi" [level=2] [ref=e75]
          - link "Tạo yêu cầu mới" [ref=e76] [cursor=pointer]:
            - /url: /tickets/new
        - generic [ref=e81]:
          - table [ref=e85]:
            - rowgroup [ref=e86]:
              - row [ref=e87]:
                - columnheader "Mã Ticket" [ref=e88]
                - columnheader "Tiêu đề" [ref=e89]
                - columnheader "Danh mục" [ref=e90]
                - columnheader "Trạng thái" [ref=e91]
            - rowgroup [ref=e92]:
              - row [ref=e93]:
                - cell [ref=e94]:
                  - link "IT-2026-0001" [ref=e95] [cursor=pointer]:
                    - /url: /requester-dashboard/tickets/10000000-0000-0000-0000-000000000001
                - cell "Ticket A" [ref=e96]
                - cell "Mạng & Wi-Fi" [ref=e97]
                - cell "Đã gửi" [ref=e98]
          - list [ref=e100]:
            - listitem "Trang Trước" [ref=e101]:
              - button [disabled] [ref=e102]:
                - img "left" [ref=e103]
            - listitem "1" [ref=e106] [cursor=pointer]
            - listitem "Trang Kế" [ref=e108]:
              - button [disabled] [ref=e109]:
                - img "right" [ref=e110]
            - listitem [ref=e113]:
              - generic "kích thước trang" [ref=e114] [cursor=pointer]:
                - generic [ref=e116]:
                  - combobox "kích thước trang" [ref=e118]
                  - generic "10 / trang" [ref=e119]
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