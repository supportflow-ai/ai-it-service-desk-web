import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../../../e2e/fixtures';
import { storedSession } from '../../../tests/proof';
import { othersPublished } from '../../../tests/fixtures';

const harnessDir = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.join(harnessDir, 'matrix.json');

const viewports = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

const roles = [
  { role: 'Requester', path: '/requester-dashboard/tickets' },
  { role: 'Agent', path: '/agent-workspace' },
  { role: 'Admin', path: '/admin-panel' },
] as const;

const modes = ['light', 'dark', 'system'] as const;

const expectedMeta = (theme: 'light' | 'dark') => (theme === 'dark' ? '#101827' : '#216647');

interface MatrixRow {
  viewport: string;
  role?: string;
  mode: string;
  path: string;
  width: number;
  scrollWidth: number;
  innerWidth: number;
  theme: string | null;
  expectedTheme: string;
  meta: string | null;
  expectedMeta: string;
  overflow: boolean;
  themeOk: boolean;
  metaOk: boolean;
  pass: boolean;
  osDarkToLight?: {
    theme: string | null;
    meta: string | null;
    pass: boolean;
  };
}

const results: {
  generatedAt: string;
  fixtureOnly: true;
  dbWrites: 0;
  nodeVersion: string;
  execPath: string;
  port: number;
  summary: {
    authenticatedTotal: number;
    authenticatedPassed: number;
    authenticatedOverflows: number;
    landingTotal: number;
    landingPassed: number;
    landingOverflows: number;
    consoleErrors: number;
    pageErrors: number;
  };
  matrix: MatrixRow[];
  landing: MatrixRow[];
  systemPreferenceChange: {
    before: { theme: string | null; meta: string | null };
    after: { theme: string | null; meta: string | null };
    pass: boolean;
  } | null;
  consoleErrors: string[];
  pageErrors: string[];
} = {
  generatedAt: new Date().toISOString(),
  fixtureOnly: true,
  dbWrites: 0,
  nodeVersion: process.version,
  execPath: process.execPath,
  port: 4175,
  summary: {
    authenticatedTotal: 0,
    authenticatedPassed: 0,
    authenticatedOverflows: 0,
    landingTotal: 0,
    landingPassed: 0,
    landingOverflows: 0,
    consoleErrors: 0,
    pageErrors: 0,
  },
  matrix: [],
  landing: [],
  systemPreferenceChange: null,
  consoleErrors: [],
  pageErrors: [],
};

test.describe('Matrix responsive/theme/role 63+21', () => {
  test.afterAll(() => {
    results.summary = {
      authenticatedTotal: results.matrix.length,
      authenticatedPassed: results.matrix.filter((r) => r.pass).length,
      authenticatedOverflows: results.matrix.filter((r) => r.overflow).length,
      landingTotal: results.landing.length,
      landingPassed: results.landing.filter((r) => r.pass).length,
      landingOverflows: results.landing.filter((r) => r.overflow).length,
      consoleErrors: results.consoleErrors.length,
      pageErrors: results.pageErrors.length,
    };
    fs.writeFileSync(outFile, JSON.stringify(results, null, 2), 'utf8');
  });

  test('63 authenticated matrix cases (7 viewports x 3 roles x 3 modes) with system dark->light switch', async ({ page, api }) => {
    test.setTimeout(180_000);
    api.articles = [othersPublished];
    page.on('console', (msg) => {
      if (msg.type() === 'error') results.consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      results.pageErrors.push(err.message);
    });

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const { role, path: routePath } of roles) {
        api.roles = [role];
        for (const mode of modes) {
          const osScheme: 'light' | 'dark' = mode === 'dark' || mode === 'system' ? 'dark' : 'light';
          await page.emulateMedia({ colorScheme: osScheme });
          await page.addInitScript(
            ({ record, selectedMode }) => {
              localStorage.setItem('sd.session', record);
              localStorage.setItem('sd.themeMode', selectedMode);
            },
            { record: storedSession(), selectedMode: mode },
          );
          await page.goto(routePath, { waitUntil: 'networkidle' });
          await page.evaluate(() => document.fonts?.ready);

          const probe = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            theme: document.documentElement.getAttribute('data-theme'),
            meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
          }));

          const expTheme = osScheme;
          const expMeta = expectedMeta(expTheme);
          const overflow = probe.scrollWidth > probe.innerWidth;
          const themeOk = probe.theme === expTheme;
          const metaOk = probe.meta === expMeta;

          let osDarkToLight: MatrixRow['osDarkToLight'];
          if (mode === 'system') {
            await page.emulateMedia({ colorScheme: 'light' });
            await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light', null, { timeout: 5_000 }).catch(() => {});
            const after = await page.evaluate(() => ({
              theme: document.documentElement.getAttribute('data-theme'),
              meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
            }));
            osDarkToLight = {
              theme: after.theme,
              meta: after.meta,
              pass: after.theme === 'light' && after.meta === expectedMeta('light'),
            };
          }

          const row: MatrixRow = {
            viewport: `${vp.width}x${vp.height}`,
            role,
            mode,
            path: routePath,
            width: vp.width,
            scrollWidth: probe.scrollWidth,
            innerWidth: probe.innerWidth,
            theme: probe.theme,
            expectedTheme: expTheme,
            meta: probe.meta,
            expectedMeta: expMeta,
            overflow,
            themeOk,
            metaOk,
            pass: !overflow && themeOk && metaOk && (osDarkToLight ? osDarkToLight.pass : true),
            ...(osDarkToLight ? { osDarkToLight } : {}),
          };
          results.matrix.push(row);
        }
      }
    }

    expect(results.matrix.length).toBe(63);
    expect(results.matrix.filter((r) => !r.pass)).toEqual([]);
    expect(results.consoleErrors).toEqual([]);
    expect(results.pageErrors).toEqual([]);
  });

  test('21 guest Landing matrix cases (7 viewports x 3 modes) + system OS switch', async ({ page }) => {
    test.setTimeout(120_000);
    const localConsoleErrors: string[] = [];
    const localPageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        localConsoleErrors.push(msg.text());
        results.consoleErrors.push(`[landing] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      localPageErrors.push(err.message);
      results.pageErrors.push(`[landing] ${err.message}`);
    });

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const mode of modes) {
        const osScheme: 'light' | 'dark' = mode === 'dark' || mode === 'system' ? 'dark' : 'light';
        await page.emulateMedia({ colorScheme: osScheme });
        await page.addInitScript(
          (selectedMode) => {
            localStorage.removeItem('sd.session');
            localStorage.setItem('sd.themeMode', selectedMode);
          },
          mode,
        );
        await page.goto('/', { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts?.ready);

        const probe = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          theme: document.documentElement.getAttribute('data-theme'),
          meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
        }));

        const expTheme = osScheme;
        const expMeta = expectedMeta(expTheme);
        const overflow = probe.scrollWidth > probe.innerWidth;
        const themeOk = probe.theme === expTheme;
        const metaOk = probe.meta === expMeta;

        results.landing.push({
          viewport: `${vp.width}x${vp.height}`,
          mode,
          path: '/',
          width: vp.width,
          scrollWidth: probe.scrollWidth,
          innerWidth: probe.innerWidth,
          theme: probe.theme,
          expectedTheme: expTheme,
          meta: probe.meta,
          expectedMeta: expMeta,
          overflow,
          themeOk,
          metaOk,
          pass: !overflow && themeOk && metaOk,
        });

        if (vp.width === 1440 && mode === 'system') {
          const before = { theme: probe.theme, meta: probe.meta };
          await page.emulateMedia({ colorScheme: 'light' });
          await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light', null, { timeout: 5_000 }).catch(() => {});
          const after = await page.evaluate(() => ({
            theme: document.documentElement.getAttribute('data-theme'),
            meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
          }));
          results.systemPreferenceChange = {
            before,
            after,
            pass: before.theme === 'dark' && before.meta === '#101827' && after.theme === 'light' && after.meta === '#216647',
          };
        }
      }
    }

    expect(results.landing.length).toBe(21);
    expect(results.landing.filter((r) => !r.pass)).toEqual([]);
    expect(results.systemPreferenceChange?.pass).toBe(true);
    expect(localConsoleErrors).toEqual([]);
    expect(localPageErrors).toEqual([]);
  });
});
