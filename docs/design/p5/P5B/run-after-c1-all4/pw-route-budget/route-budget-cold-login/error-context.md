# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: route-budget.spec.ts >> cold /login
- Location: e2e\route-budget.spec.ts:12:3

# Error details

```
Error: expect(received).toBeLessThanOrEqual(expected)

Expected: <= 6
Received:    11
```

# Page snapshot

```yaml
- main [ref=e4]:
  - complementary [ref=e5]:
    - link "SupportFlow – Trang chủ" [ref=e6] [cursor=pointer]:
      - /url: /
      - generic [ref=e7]: SupportFlow
    - paragraph [ref=e12]:
      - text: Hỗ trợ IT,
      - generic [ref=e13]: ngay khi cần.
    - paragraph [ref=e15]: Xem tiến độ, đọc phản hồi và theo dõi kết quả xử lý ngay trong từng yêu cầu.
  - generic [ref=e17]:
    - navigation "Tài khoản" [ref=e18]:
      - link "Đăng nhập" [ref=e19] [cursor=pointer]:
        - /url: /login
      - link "Đăng ký" [ref=e20] [cursor=pointer]:
        - /url: /register
    - generic [ref=e21]:
      - generic [ref=e22]: SupportFlow
      - heading "Đăng nhập" [level=2] [ref=e23]
      - generic [ref=e24]: Đăng nhập để gửi và theo dõi yêu cầu hỗ trợ IT.
      - generic [ref=e25]:
        - generic [ref=e27]:
          - generic "Email" [ref=e29]: "* Email"
          - textbox "* Email" [ref=e33]:
            - /placeholder: example@domain.com
        - generic [ref=e35]:
          - generic "Mật khẩu" [ref=e37]: "* Mật khẩu"
          - generic [ref=e41]:
            - textbox "* Mật khẩu" [ref=e42]:
              - /placeholder: Nhập mật khẩu
            - img "eye-invisible" [ref=e44] [cursor=pointer]
        - button "Đăng nhập" [ref=e48] [cursor=pointer]
      - generic [ref=e50]:
        - link "Đăng ký ngay" [ref=e51] [cursor=pointer]:
          - /url: /register
        - link "Quên mật khẩu?" [ref=e52] [cursor=pointer]:
          - /url: /forgot-password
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