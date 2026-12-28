# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: route-budget.spec.ts >> cold /requester-dashboard/tickets/10000000-0000-0000-0000-000000000001
- Location: e2e\route-budget.spec.ts:12:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Ticket A').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Ticket A').first() with timeout 5000ms
  - waiting for getByText('Ticket A').first()

```

```yaml
- complementary:
  - link "SupportFlow – Trang chủ":
    - /url: /
    - text: SupportFlow
  - text: Hệ thống hỗ trợ IT nội bộ
  - menu:
    - menuitem "appstore Tổng quan":
      - img "appstore"
      - text: Tổng quan
    - menuitem "plus-circle Tạo yêu cầu":
      - img "plus-circle"
      - text: Tạo yêu cầu
    - menuitem "check-square Yêu cầu của tôi":
      - img "check-square"
      - text: Yêu cầu của tôi
    - menuitem "book Kho tri thức":
      - img "book"
      - text: Kho tri thức
  - text: synthetic@example.invalid Người yêu cầu
- banner:
  - img "search"
  - textbox "Tìm kiếm (chưa hỗ trợ)" [disabled]:
    - /placeholder: "Tìm kiếm: chưa hỗ trợ"
  - 'button "Giao diện: Theo hệ thống"':
    - img "desktop"
  - button "Thông báo (chưa hỗ trợ)" [disabled]:
    - img "bell"
  - text: Xin chào, synthetic@example.invalid
  - button "key Đổi mật khẩu":
    - img "key"
    - text: Đổi mật khẩu
  - button "logout Đăng xuất":
    - img "logout"
    - text: Đăng xuất
- main:
  - img "close-circle"
  - alert: Đã xảy ra lỗi hiển thị
  - text: Thành phần này gặp sự cố ngoài dự kiến. Bạn có thể thử lại hoặc tải lại trang.
  - button "Tải lại trang"
  - button "Thử lại"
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
> 18 |     if (route.startsWith('/requester')) await expect(page.getByText(ticketA.title, { exact: false }).first()).toBeVisible();
     |                                                                                                               ^ Error: expect(locator).toBeVisible() failed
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
  31 |     expect(values.count).toBeLessThanOrEqual(requests);
  32 |     await test.info().attach('route-budget', { body: JSON.stringify(values), contentType: 'application/json' });
  33 |   });
  34 | }
  35 | 
```