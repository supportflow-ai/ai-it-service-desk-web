import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../../../e2e/fixtures';
import { storedSession } from '../../../tests/proof';
import { othersPublished, ownDraft, ticketA } from '../../../tests/fixtures';

const harnessDir = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.join(harnessDir, 'routes-34.json');

interface RouteCase {
  role: 'Guest' | 'Requester' | 'Agent' | 'Admin';
  route: string;
  label: string;
}

// 17 primary routes x 2 themes (light, dark) = 34 route checks matching R2 gate 5.
const coreRoutes: readonly RouteCase[] = [
  { role: 'Guest', route: '/', label: 'Landing' },
  { role: 'Guest', route: '/login', label: 'Login' },
  { role: 'Guest', route: '/register', label: 'Register' },
  { role: 'Guest', route: '/forgot-password', label: 'ForgotPassword' },
  { role: 'Requester', route: '/tickets/new', label: 'CreateTicket' },
  { role: 'Requester', route: '/requester-dashboard/tickets', label: 'RequesterTickets' },
  { role: 'Requester', route: `/requester-dashboard/tickets/${ticketA.id}`, label: 'RequesterTicketDetail' },
  { role: 'Agent', route: '/agent-workspace', label: 'AgentQueue' },
  { role: 'Agent', route: `/agent-workspace/tickets/${ticketA.id}`, label: 'AgentTicketWorkspace' },
  { role: 'Agent', route: '/knowledge', label: 'KnowledgeSearch' },
  { role: 'Agent', route: `/knowledge/${othersPublished.id}`, label: 'PublishedArticle' },
  { role: 'Agent', route: '/knowledge/manage', label: 'KnowledgeAdmin' },
  { role: 'Agent', route: '/knowledge/manage/new', label: 'NewArticle' },
  { role: 'Admin', route: '/admin-panel', label: 'AdminUsers' },
  { role: 'Admin', route: '/departments', label: 'Departments' },
  { role: 'Admin', route: '/support-teams', label: 'SupportTeams' },
  { role: 'Admin', route: '/reports', label: 'Reports' },
];

// Additional routes in routeConfig.ts / AppRouter.tsx reported separately from the 34-route baseline.
const extraRoutes: readonly RouteCase[] = [
  { role: 'Requester', route: '/', label: 'RequesterHome' },
  { role: 'Agent', route: `/knowledge/manage/${ownDraft.id}`, label: 'ArticleDetailManage' },
  { role: 'Agent', route: `/knowledge/manage/${ownDraft.id}/edit`, label: 'EditArticleManage' },
  { role: 'Guest', route: '/403', label: 'Forbidden' },
  { role: 'Guest', route: '/does-not-exist-s0', label: 'NotFound' },
];

const themes = ['light', 'dark'] as const;

interface RouteResult {
  role: string;
  route: string;
  label: string;
  mode: string;
  finalPath: string;
  theme: string | null;
  meta: string | null;
  scrollWidth: number;
  innerWidth: number;
  overflow: boolean;
  bodyTextLength: number;
  heading: string | null;
  consoleErrors: string[];
  pageErrors: string[];
  pass: boolean;
}

const report = {
  generatedAt: new Date().toISOString(),
  fixtureOnly: true,
  dbWrites: 0,
  nodeVersion: process.version,
  execPath: process.execPath,
  viewport: '1440x900',
  summary: {
    coreTotal: 0,
    corePassed: 0,
    coreFailed: 0,
    extraTotal: 0,
    extraPassed: 0,
    extraFailed: 0,
  },
  coreRoutes: [] as RouteResult[],
  extraRoutes: [] as RouteResult[],
};

async function installReportMocks(page: import('@playwright/test').Page) {
  await page.route('**/api/reports/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/reports/sla-performance') {
      return route.fulfill({
        json: {
          totalTickets: 12,
          resolvedTickets: 9,
          firstResponseComplianceRate: 0.85,
          resolutionComplianceRate: 0.78,
          averageMttaMinutes: 14.5,
          averageMttrMinutes: 120.2,
          firstResponseBreachedCount: 2,
          resolutionBreachedCount: 1,
        },
      });
    }
    if (url.pathname === '/api/reports/ticket-distribution') {
      return route.fulfill({
        json: {
          byStatus: { Submitted: 3, InProgress: 4, Resolved: 5 },
          byPriority: { P1: 1, P2: 3, P3: 6, P4: 2 },
          byCategory: { NET: 5, VPN: 4, MAIL: 3 },
          byAssignee: [{ agentId: '00000000-0000-0000-0000-000000000005', agentName: 'Trần Thị Bình', activeTicketCount: 3, resolvedTicketCount: 6 }],
        },
      });
    }
    if (url.pathname === '/api/reports/ai-performance') {
      return route.fulfill({
        json: {
          totalAnalyses: 10,
          succeededAnalyses: 9,
          acceptedCount: 6,
          overriddenCount: 2,
          rejectedCount: 1,
          acceptanceRate: 0.67,
          byConfidenceBand: [
            { band: 'High', total: 5, accepted: 4, overridden: 1, rejected: 0, pending: 0 },
            { band: 'Medium', total: 3, accepted: 2, overridden: 1, rejected: 0, pending: 0 },
            { band: 'Low', total: 2, accepted: 0, overridden: 0, rejected: 1, pending: 1 },
          ],
        },
      });
    }
    return route.fulfill({ status: 501 });
  });
}

async function runRouteSet(
  page: import('@playwright/test').Page,
  api: { roles: string[]; articles: typeof ownDraft[]; supportTeams: Record<string, unknown>[] },
  list: readonly RouteCase[],
  target: RouteResult[],
) {
  await page.setViewportSize({ width: 1440, height: 900 });
  api.articles = [ownDraft, othersPublished];
  api.supportTeams = [
    { id: '00000000-0000-0000-0000-000000000501', code: 'TRIAGE', name: 'Hàng đợi phân loại chung (Triage)', isTriageQueue: true, isActive: true, members: [] },
  ];

  for (const mode of themes) {
    for (const item of list) {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const onConsole = (msg: import('@playwright/test').ConsoleMessage) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      };
      const onPageError = (err: Error) => pageErrors.push(err.message);
      page.on('console', onConsole);
      page.on('pageerror', onPageError);

      await page.emulateMedia({ colorScheme: mode });
      if (item.role === 'Guest') {
        await page.addInitScript(
          (selectedMode) => {
            localStorage.removeItem('sd.session');
            localStorage.setItem('sd.themeMode', selectedMode);
          },
          mode,
        );
      } else {
        api.roles = [item.role];
        await page.addInitScript(
          ({ record, selectedMode }) => {
            localStorage.setItem('sd.session', record);
            localStorage.setItem('sd.themeMode', selectedMode);
          },
          { record: storedSession(), selectedMode: mode },
        );
      }

      await page.goto(item.route, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts?.ready);

      const info = await page.evaluate(() => ({
        finalPath: window.location.pathname,
        theme: document.documentElement.getAttribute('data-theme'),
        meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        bodyTextLength: document.body.innerText.trim().length,
        heading: document.querySelector('h1, h2')?.textContent?.trim() ?? null,
      }));

      page.off('console', onConsole);
      page.off('pageerror', onPageError);

      const expMeta = mode === 'dark' ? '#101827' : '#216647';
      const overflow = info.scrollWidth > info.innerWidth;
      const pass = !overflow
        && info.theme === mode
        && info.meta === expMeta
        && info.bodyTextLength > 0
        && consoleErrors.length === 0
        && pageErrors.length === 0;

      target.push({
        role: item.role,
        route: item.route,
        label: item.label,
        mode,
        finalPath: info.finalPath,
        theme: info.theme,
        meta: info.meta,
        scrollWidth: info.scrollWidth,
        innerWidth: info.innerWidth,
        overflow,
        bodyTextLength: info.bodyTextLength,
        heading: info.heading,
        consoleErrors,
        pageErrors,
        pass,
      });
    }
  }
}

test.describe('34-route verification + extra routeConfig coverage', () => {
  test.afterAll(() => {
    report.summary = {
      coreTotal: report.coreRoutes.length,
      corePassed: report.coreRoutes.filter((r) => r.pass).length,
      coreFailed: report.coreRoutes.filter((r) => !r.pass).length,
      extraTotal: report.extraRoutes.length,
      extraPassed: report.extraRoutes.filter((r) => r.pass).length,
      extraFailed: report.extraRoutes.filter((r) => !r.pass).length,
    };
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');
  });

  test('34 core routes (17 routes x 2 themes)', async ({ page, api }) => {
    test.setTimeout(180_000);
    await installReportMocks(page);
    await runRouteSet(page, api, coreRoutes, report.coreRoutes);
    expect(report.coreRoutes.length).toBe(34);
    expect(report.coreRoutes.filter((r) => !r.pass)).toEqual([]);
  });

  test('extra routes (Requester /, knowledge manage detail/edit, 403, 404 x 2 themes)', async ({ page, api }) => {
    test.setTimeout(120_000);
    await installReportMocks(page);
    await runRouteSet(page, api, extraRoutes, report.extraRoutes);
    expect(report.extraRoutes.length).toBe(10);
    expect(report.extraRoutes.filter((r) => !r.pass)).toEqual([]);
  });
});
