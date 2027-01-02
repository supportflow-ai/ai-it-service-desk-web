import { storedSession } from '../tests/proof';
import { test, expect } from './fixtures';
import { ticketA } from '../tests/fixtures';

// Cold production preview, decoded bytes and requests. Keep headroom for minor dependency updates.
// The public landing route carries the axios 1.22 security bump (FE-03), and /requester-dashboard/tickets
// includes the shared ticketCoreApi/Contract additions (similar, triage, sla-policies).
for (const [route, bytes, requests] of [
  ['/', 1_110_000, 8],
  ['/login', 1_100_000, 6],
  ['/requester-dashboard/tickets', 1_360_000, 11],
  ['/requester-dashboard/tickets/' + ticketA.id, 1_250_000, 18],
] as const) {
  test('cold ' + route, async ({ page, api }) => {
    api.tickets = [ticketA];
    if (route.startsWith('/requester')) await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    expect(new URL(page.url()).pathname).toBe(route);
    if (route.startsWith('/requester')) await expect(page.getByText(ticketA.title, { exact: false }).first()).toBeVisible();
    else if (route === '/login') await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
    else await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const values = await page.evaluate(() => {
      const scripts = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(e => new URL(e.name).pathname.endsWith('.js'));
      return {
        js: scripts.reduce((sum, e) => sum + e.decodedBodySize, 0),
        transfer: scripts.reduce((sum, e) => sum + e.transferSize, 0),
        count: scripts.length,
      };
    });
    expect(values.js).toBeGreaterThan(0);
    expect(values.js).toBeLessThanOrEqual(bytes);
    expect(values.count).toBeLessThanOrEqual(requests);
    await test.info().attach('route-budget', { body: JSON.stringify(values), contentType: 'application/json' });
  });
}
