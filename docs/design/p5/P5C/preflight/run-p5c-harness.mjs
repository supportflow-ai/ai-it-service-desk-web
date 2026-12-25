import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  CORE_ROUTES,
  EXTRA_ROUTES,
  MATRIX_ROLES,
  REPO_ROOT,
  SESSION_STORAGE_KEY,
  SYNTHETIC_IDS,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  buildScreenshotName,
  parseCliArgs,
  printHelp,
} from './config.mjs';
import { installLoopbackFixtures, storedSession, verifyFixtureManifest } from './fixtures.mjs';
import {
  injectContrastHelper,
  probeContrastSample,
  probeLayoutAndIdentity,
  probeReducedMotion,
  probeTableKeyboardScroll,
} from './probes.mjs';

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function makeBaseMeta(opts) {
  return {
    generatedAt: new Date().toISOString(),
    fixtureOnly: true,
    dbWrites: 0,
    nodeVersion: process.version,
    execPath: process.execPath,
    expectedNode: opts.expectNode,
    nodeMatchesExpected: process.version === opts.expectNode,
    baseUrl: opts.baseUrl,
    port: opts.port,
    themeStorageKey: THEME_STORAGE_KEY,
    expectedThemeColors: THEME_COLORS,
  };
}

async function waitForServer(url, timeoutMs) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Server still starting.
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

async function loadChromium() {
  try {
    const pw = await import('playwright');
    if (pw?.chromium) return pw.chromium;
  } catch {
    // Fall back to @playwright/test export.
  }
  const pwt = await import('@playwright/test');
  if (pwt?.chromium) return pwt.chromium;
  throw new Error('Could not load Playwright chromium. Install or run inside repo with @playwright/test.');
}

async function startPreviewServer(opts) {
  const indexHtml = path.join(opts.distDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    throw new Error(`Missing built bundle at "${indexHtml}". Run "npm run build" before executing live browser suites.`);
  }
  const viteBin = path.join(REPO_ROOT, 'node_modules/vite/bin/vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Missing vite binary at "${viteBin}".`);
  }
  const parsed = new URL(opts.baseUrl);
  const host = parsed.hostname === '::1' || parsed.hostname === '[::1]' ? '::1' : '127.0.0.1';
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--outDir', opts.distDir, '--host', host, '--port', String(opts.port), '--strictPort'],
    { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += String(chunk);
  });
  const ready = await waitForServer(opts.baseUrl, opts.timeoutMs);
  if (!ready) {
    child.kill();
    throw new Error(`Preview server failed to start at ${opts.baseUrl} within ${opts.timeoutMs}ms. ${stderr.trim()}`);
  }
  return child;
}

function attachListeners(page, bucket) {
  const onConsole = (msg) => {
    if (msg.type() === 'error') bucket.consoleErrors.push(msg.text());
  };
  const onPageError = (err) => bucket.pageErrors.push(err.message);
  const onResponse = (res) => {
    if (res.status() >= 400) bucket.httpErrors.push(`${res.status()} ${res.url()}`);
  };
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);
  return () => {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    page.off('response', onResponse);
  };
}

async function applyInitStorage(page, { sessionRecord, themeMode }) {
  await page.addInitScript(
    ({ sessionKey, themeKey, rec, mode }) => {
      if (rec) localStorage.setItem(sessionKey, rec);
      else localStorage.removeItem(sessionKey);
      if (mode === 'light' || mode === 'dark') localStorage.setItem(themeKey, mode);
      else localStorage.removeItem(themeKey);
    },
    { sessionKey: SESSION_STORAGE_KEY, themeKey: THEME_STORAGE_KEY, rec: sessionRecord, mode: themeMode },
  );
}

async function runMatrixSuite(browser, opts) {
  const results = {
    ...makeBaseMeta(opts),
    summary: {},
    authenticated: [],
    landing: [],
    systemPreferenceChange: null,
  };
  const binaryCheckThemes = opts.themes;

  // Authenticated matrix: viewports x 3 roles x selected themes (7x3x3 = 63 full)
  for (const vp of opts.viewports) {
    for (const { role, path: routePath, expectedHeading } of MATRIX_ROLES) {
      for (const mode of binaryCheckThemes) {
        const osScheme = mode === 'dark' || mode === 'system' ? 'dark' : 'light';
        const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: osScheme });
        const page = await ctx.newPage();
        const errors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
        const detach = attachListeners(page, errors);
        const state = await installLoopbackFixtures(page, { roles: [role] });
        await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: mode });

        await page.goto(`${opts.baseUrl}${routePath}`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
        await page.evaluate(() => document.fonts?.ready);
        const probe = await probeLayoutAndIdentity(page);
        const expMeta = THEME_COLORS[osScheme];

        let osDarkToLight = null;
        if (mode === 'system') {
          await page.emulateMedia({ colorScheme: 'light' });
          await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light', null, { timeout: 5_000 }).catch(() => {});
          const switched = await page.evaluate(() => ({
            theme: document.documentElement.getAttribute('data-theme'),
            meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
          }));
          osDarkToLight = {
            ...switched,
            pass: switched.theme === 'light' && switched.meta === THEME_COLORS.light,
          };
        }

        const routeOk = probe.actualPath === routePath && (!expectedHeading || (probe.heading ?? '').includes(expectedHeading));
        const themeOk = probe.theme === osScheme;
        const metaOk = probe.metaThemeColor === expMeta;
        const overflowOk = !probe.pageOverflow && probe.cardOverflows.length === 0 && probe.unexpectedTableOverflows.length === 0;
        const errorsOk = errors.consoleErrors.length === 0 && errors.pageErrors.length === 0 && state.unexpectedRequests.length === 0;
        const pass = routeOk && themeOk && metaOk && overflowOk && errorsOk && (osDarkToLight ? osDarkToLight.pass : true);

        let screenshot = null;
        if (opts.screenshots) {
          screenshot = buildScreenshotName({ suite: 'matrix', role, route: routePath, width: vp.width, height: vp.height, theme: mode });
          await page.screenshot({ path: path.join(opts.shotsDir, screenshot), fullPage: false });
        }

        detach();
        await ctx.close();
        results.authenticated.push({
          viewport: vp.label,
          role,
          mode,
          expectedPath: routePath,
          actualPath: probe.actualPath,
          heading: probe.heading,
          routeOk,
          theme: probe.theme,
          expectedTheme: osScheme,
          themeOk,
          metaThemeColor: probe.metaThemeColor,
          expectedMeta: expMeta,
          metaOk,
          pageOverflow: probe.pageOverflow,
          cardOverflows: probe.cardOverflows,
          unexpectedTableOverflows: probe.unexpectedTableOverflows,
          intentionalScrollTables: probe.tables.filter((t) => t.intentionalHorizontalScroll).length,
          ...(osDarkToLight ? { osDarkToLight } : {}),
          ...errors,
          unexpectedRequests: state.unexpectedRequests,
          screenshot,
          pass,
        });
      }
    }
  }

  // Guest Landing matrix: viewports x selected themes (7x3 = 21 full)
  for (const vp of opts.viewports) {
    for (const mode of binaryCheckThemes) {
      const osScheme = mode === 'dark' || mode === 'system' ? 'dark' : 'light';
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: osScheme });
      const page = await ctx.newPage();
      const errors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
      const detach = attachListeners(page, errors);
      const state = await installLoopbackFixtures(page);
      await applyInitStorage(page, { sessionRecord: null, themeMode: mode });

      await page.goto(`${opts.baseUrl}/`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      await page.evaluate(() => document.fonts?.ready);
      const probe = await probeLayoutAndIdentity(page);
      const expMeta = THEME_COLORS[osScheme];

      if (mode === 'system' && (vp.width === 1440 || !results.systemPreferenceChange)) {
        const before = { theme: probe.theme, meta: probe.metaThemeColor };
        await page.emulateMedia({ colorScheme: 'light' });
        await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'light', null, { timeout: 5_000 }).catch(() => {});
        const after = await page.evaluate(() => ({
          theme: document.documentElement.getAttribute('data-theme'),
          meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
        }));
        results.systemPreferenceChange = {
          viewport: vp.label,
          before,
          after,
          pass: before.theme === 'dark' && before.meta === THEME_COLORS.dark && after.theme === 'light' && after.meta === THEME_COLORS.light,
        };
      }

      const routeOk = probe.actualPath === '/' && (probe.heading ?? '').includes('Gửi yêu cầu IT');
      const themeOk = probe.theme === osScheme;
      const metaOk = probe.metaThemeColor === expMeta;
      const overflowOk = !probe.pageOverflow && probe.cardOverflows.length === 0 && probe.unexpectedTableOverflows.length === 0;
      const errorsOk = errors.consoleErrors.length === 0 && errors.pageErrors.length === 0 && state.unexpectedRequests.length === 0;
      const pass = routeOk && themeOk && metaOk && overflowOk && errorsOk;

      let screenshot = null;
      if (opts.screenshots) {
        screenshot = buildScreenshotName({ suite: 'landing', role: 'guest', routeLabel: 'landing', width: vp.width, height: vp.height, theme: mode });
        await page.screenshot({ path: path.join(opts.shotsDir, screenshot), fullPage: false });
      }

      detach();
      await ctx.close();
      results.landing.push({
        viewport: vp.label,
        mode,
        expectedPath: '/',
        actualPath: probe.actualPath,
        heading: probe.heading,
        routeOk,
        theme: probe.theme,
        expectedTheme: osScheme,
        themeOk,
        metaThemeColor: probe.metaThemeColor,
        expectedMeta: expMeta,
        metaOk,
        pageOverflow: probe.pageOverflow,
        cardOverflows: probe.cardOverflows,
        unexpectedTableOverflows: probe.unexpectedTableOverflows,
        ...errors,
        unexpectedRequests: state.unexpectedRequests,
        screenshot,
        pass,
      });
    }
  }

  results.summary = {
    authenticatedTotal: results.authenticated.length,
    authenticatedPassed: results.authenticated.filter((r) => r.pass).length,
    landingTotal: results.landing.length,
    landingPassed: results.landing.filter((r) => r.pass).length,
    systemSwitchPass: results.systemPreferenceChange ? results.systemPreferenceChange.pass : null,
    pass: results.authenticated.every((r) => r.pass)
      && results.landing.every((r) => r.pass)
      && (results.systemPreferenceChange ? results.systemPreferenceChange.pass : true),
  };
  writeJson(path.join(opts.outDir, 'matrix.json'), results);
  return results.summary;
}

async function runRoutesSuite(browser, opts) {
  const themes = opts.themes.filter((t) => t === 'light' || t === 'dark');
  const routeThemes = themes.length > 0 ? themes : ['light', 'dark'];
  const vp = { width: 1440, height: 900, label: '1440x900' };
  const results = {
    ...makeBaseMeta(opts),
    viewport: vp.label,
    summary: {},
    coreRoutes: [],
    extraRoutes: [],
  };

  async function executeList(list, target, suiteTag) {
    for (const mode of routeThemes) {
      for (const item of list) {
        const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: mode });
        const page = await ctx.newPage();
        const errors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
        const detach = attachListeners(page, errors);
        const isGuest = item.role === 'Guest';
        const state = await installLoopbackFixtures(page, { roles: isGuest ? [] : [item.role] });
        await applyInitStorage(page, { sessionRecord: isGuest ? null : storedSession(), themeMode: mode });

        await page.goto(`${opts.baseUrl}${item.route}`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
        await page.evaluate(() => document.fonts?.ready);
        const probe = await probeLayoutAndIdentity(page);
        const contrast = await probeContrastSample(page, 'main');
        const expMeta = THEME_COLORS[mode];

        const pathMatched = probe.actualPath === item.expectedPath;
        const headingMatched = !item.expectedHeading || (probe.heading ?? '').includes(item.expectedHeading);
        const themeOk = probe.theme === mode && probe.metaThemeColor === expMeta;
        const overflowOk = !probe.pageOverflow && probe.cardOverflows.length === 0 && probe.unexpectedTableOverflows.length === 0;
        const errorsOk = errors.consoleErrors.length === 0 && errors.pageErrors.length === 0 && state.unexpectedRequests.length === 0;
        const pass = pathMatched && headingMatched && themeOk && overflowOk && errorsOk;

        let screenshot = null;
        if (opts.screenshots) {
          screenshot = buildScreenshotName({ suite: suiteTag, role: item.role, routeLabel: item.label, width: vp.width, height: vp.height, theme: mode });
          await page.screenshot({ path: path.join(opts.shotsDir, screenshot), fullPage: false });
        }

        detach();
        await ctx.close();
        target.push({
          role: item.role,
          label: item.label,
          requestedRoute: item.route,
          expectedPath: item.expectedPath,
          actualPath: probe.actualPath,
          expectedHeading: item.expectedHeading,
          actualHeading: probe.heading,
          pathMatched,
          headingMatched,
          theme: probe.theme,
          metaThemeColor: probe.metaThemeColor,
          expectedMeta: expMeta,
          themeOk,
          pageOverflow: probe.pageOverflow,
          cardOverflows: probe.cardOverflows,
          unexpectedTableOverflows: probe.unexpectedTableOverflows,
          intentionalScrollTables: probe.tables.filter((t) => t.intentionalHorizontalScroll).length,
          contrastChecked: contrast.checked,
          contrastMinRatio: contrast.minRatio,
          contrastFailures: contrast.failures,
          ...errors,
          unexpectedRequests: state.unexpectedRequests,
          screenshot,
          pass,
        });
      }
    }
  }

  await executeList(CORE_ROUTES, results.coreRoutes, 'routes-core');
  await executeList(EXTRA_ROUTES, results.extraRoutes, 'routes-extra');

  results.summary = {
    coreTotal: results.coreRoutes.length,
    corePassed: results.coreRoutes.filter((r) => r.pass).length,
    extraTotal: results.extraRoutes.length,
    extraPassed: results.extraRoutes.filter((r) => r.pass).length,
    pass: results.coreRoutes.every((r) => r.pass) && results.extraRoutes.every((r) => r.pass),
  };
  writeJson(path.join(opts.outDir, 'routes.json'), results);
  return results.summary;
}

/**
 * Dedicated Escape timing suite for /support-teams (create + edit) and the 6-modal matrix.
 * Never uses fixed waitForTimeout sleeps before Escape:
 * - Phase "during-opening-animation": presses Escape immediately upon [role="dialog"] visibility
 *   and records activeElement/animation state honestly.
 * - Phase "after-focus-in-wrap": waits on real focus entering .ant-modal-wrap, presses Escape,
 *   and waits on real focus returning to the trigger button.
 */
async function measureSupportTeamsEscapeCase(browser, opts, { motionMode, theme, dialogName, triggerPattern }) {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    colorScheme: theme,
    reducedMotion: motionMode,
  });
  const page = await ctx.newPage();
  const errors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
  const detach = attachListeners(page, errors);
  const state = await installLoopbackFixtures(page, { roles: ['Admin'] });
  await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: theme });

  await page.goto(`${opts.baseUrl}/support-teams`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
  await page.evaluate(() => document.fonts?.ready);

  const trigger = page.getByRole('button', { name: triggerPattern }).first();
  await trigger.waitFor({ state: 'visible', timeout: 10_000 });
  const triggerHandle = await trigger.elementHandle();

  // Phase 1: Escape immediately when dialog appears (during opening animation if motion != reduce)
  const clickTs1 = Date.now();
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ state: 'visible', timeout: 5_000 });
  const immediateState = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    const modal = d?.closest('.ant-modal') || d;
    const wrap = d?.closest('.ant-modal-wrap');
    const el = document.activeElement;
    const anims = d ? d.getAnimations({ subtree: true }).map((a) => ({
      name: a.animationName ?? null,
      playState: a.playState,
      currentTime: a.currentTime,
    })) : [];
    return {
      activeTag: el?.tagName ?? null,
      activeText: (el?.textContent || '').trim().slice(0, 40),
      insideModalWrap: Boolean(wrap && el && wrap.contains(el)),
      modalClass: modal?.className ?? '',
      appearActive: Boolean(modal?.className?.includes('ant-zoom-appear-active')),
      runningAnimations: anims,
    };
  });
  const escapeDuringMs = Date.now() - clickTs1;
  await page.keyboard.press('Escape');
  const closedDuringAnimation = await dialog.waitFor({ state: 'hidden', timeout: 3_000 }).then(() => true, () => false);
  const restoredDuringAnimation = closedDuringAnimation && triggerHandle
    ? await page.waitForFunction((el) => document.activeElement === el, triggerHandle, { timeout: 2_000 }).then(() => true, () => false)
    : false;

  // Cleanly close if Phase 1 did not close it (documented rc-dialog pre-focus behavior).
  if (!closedDuringAnimation) {
    await page.waitForFunction(() => {
      const wrap = document.querySelector('.ant-modal-wrap');
      return Boolean(wrap && document.activeElement && wrap.contains(document.activeElement));
    }, null, { timeout: 5_000 }).catch(() => {});
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden', timeout: 5_000 });
    if (triggerHandle) {
      await page.waitForFunction((el) => document.activeElement === el, triggerHandle, { timeout: 2_000 }).catch(() => {});
    }
  }

  // Phase 2: Escape AFTER real focus enters .ant-modal-wrap (no fixed sleep)
  const clickTs2 = Date.now();
  await trigger.click();
  await dialog.waitFor({ state: 'visible', timeout: 5_000 });
  const focusEntered = await page.waitForFunction(() => {
    const wrap = document.querySelector('.ant-modal-wrap');
    return Boolean(wrap && document.activeElement && wrap.contains(document.activeElement));
  }, null, { timeout: 5_000 }).then(() => true, () => false);
  const focusInWrapMs = Date.now() - clickTs2;
  const activeAfterFocus = await page.evaluate(() => ({
    tag: document.activeElement?.tagName ?? null,
    className: typeof document.activeElement?.className === 'string' ? document.activeElement.className.slice(0, 60) : '',
  }));

  let screenshot = null;
  if (opts.screenshots) {
    screenshot = buildScreenshotName({
      suite: 'escape',
      role: 'Admin',
      routeLabel: `support-teams-${dialogName}`,
      width: 1366,
      height: 768,
      theme,
      state: motionMode === 'reduce' ? 'reduced-motion' : 'normal',
    });
    await page.screenshot({ path: path.join(opts.shotsDir, screenshot), fullPage: false });
  }

  await page.keyboard.press('Escape');
  const closedAfterFocus = await dialog.waitFor({ state: 'hidden', timeout: 5_000 }).then(() => true, () => false);
  const restoredAfterFocus = closedAfterFocus && triggerHandle
    ? await page.waitForFunction((el) => document.activeElement === el, triggerHandle, { timeout: 3_000 }).then(() => true, () => false)
    : false;

  detach();
  await ctx.close();

  const needsActionModalFollowup = motionMode === 'no-preference' && !closedDuringAnimation && !immediateState.insideModalWrap;
  const reducedMotionImmediatePass = motionMode === 'reduce' ? (closedDuringAnimation && restoredDuringAnimation) : true;
  const afterFocusPass = focusEntered && closedAfterFocus && restoredAfterFocus;
  const pass = afterFocusPass && reducedMotionImmediatePass && errors.consoleErrors.length === 0 && errors.pageErrors.length === 0 && state.unexpectedRequests.length === 0;

  return {
    dialogName,
    motionMode,
    theme,
    duringOpeningAnimation: {
      elapsedBeforeEscapeMs: escapeDuringMs,
      ...immediateState,
      closed: closedDuringAnimation,
      focusRestored: restoredDuringAnimation,
      finding: needsActionModalFollowup
        ? 'rc-dialog only handles Escape on .ant-modal-wrap after focus enters sentinelStart (post-animation). Escalate ActionModal.tsx separately if pre-focus Escape is required.'
        : null,
    },
    afterRealFocus: {
      focusEntered,
      focusInWrapMs,
      activeAfterFocus,
      closed: closedAfterFocus,
      focusRestored: restoredAfterFocus,
    },
    ...errors,
    unexpectedRequests: state.unexpectedRequests,
    screenshot,
    pass,
  };
}

async function runEscapeSuite(browser, opts) {
  const results = {
    ...makeBaseMeta(opts),
    summary: {},
    supportTeamsTiming: [],
    sixModals: [],
  };

  const escapeThemes = opts.themes.filter((t) => t === 'light' || t === 'dark');
  const themes = escapeThemes.length > 0 ? escapeThemes : ['light'];
  const motions = ['no-preference', 'reduce'];
  const dialogs = [
    { dialogName: 'create-team', triggerPattern: /Tạo đội/ },
    { dialogName: 'edit-team', triggerPattern: /Sửa/ },
  ];

  for (const theme of themes) {
    for (const motionMode of motions) {
      for (const d of dialogs) {
        results.supportTeamsTiming.push(await measureSupportTeamsEscapeCase(browser, opts, { motionMode, theme, ...d }));
      }
    }
  }

  // Full 6-modal Escape & focus return (P7B reuse)
  const modalSpecs = [
    { name: 'change-password', role: 'Requester', routePath: '/requester-dashboard/tickets', trigger: 'Đổi mật khẩu' },
    { name: 'assign-roles', role: 'Admin', routePath: '/admin-panel', trigger: 'Phân quyền' },
    { name: 'user-status', role: 'Admin', routePath: '/admin-panel', trigger: 'Khóa' },
    { name: 'transfer-team', role: 'Admin', routePath: `/agent-workspace/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, trigger: 'Điều phối / Chuyển đội' },
    { name: 'create-team', role: 'Admin', routePath: '/support-teams', trigger: 'Tạo đội' },
    { name: 'create-department', role: 'Admin', routePath: '/departments', trigger: 'Thêm phòng ban' },
  ];

  for (const spec of modalSpecs) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
    const page = await ctx.newPage();
    const errors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
    const detach = attachListeners(page, errors);
    const state = await installLoopbackFixtures(page, { roles: [spec.role] });
    await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: 'light' });
    await page.goto(`${opts.baseUrl}${spec.routePath}`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });

    const pattern = new RegExp(spec.trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const btn = page.getByRole('button', { name: pattern }).first();
    await btn.waitFor({ state: 'visible', timeout: 10_000 });
    const btnHandle = await btn.elementHandle();
    await btn.click();

    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ state: 'visible', timeout: 5_000 });
    const focusEntered = await page.waitForFunction(() => {
      const wrap = document.querySelector('.ant-modal-wrap');
      return Boolean(wrap && document.activeElement && wrap.contains(document.activeElement));
    }, null, { timeout: 5_000 }).then(() => true, () => false);
    await page.keyboard.press('Escape');
    const closed = await dialog.waitFor({ state: 'hidden', timeout: 5_000 }).then(() => true, () => false);
    const restored = closed && btnHandle
      ? await page.waitForFunction((el) => document.activeElement === el, btnHandle, { timeout: 3_000 }).then(() => true, () => false)
      : false;

    detach();
    await ctx.close();
    results.sixModals.push({
      ...spec,
      focusEntered,
      closed,
      focusRestored: restored,
      ...errors,
      unexpectedRequests: state.unexpectedRequests,
      pass: focusEntered && closed && restored && errors.consoleErrors.length === 0 && errors.pageErrors.length === 0 && state.unexpectedRequests.length === 0,
    });
  }

  results.summary = {
    supportTeamsCases: results.supportTeamsTiming.length,
    supportTeamsAfterFocusPassed: results.supportTeamsTiming.filter((r) => r.afterRealFocus.closed && r.afterRealFocus.focusRestored).length,
    preFocusEscapeFindings: results.supportTeamsTiming.filter((r) => r.duringOpeningAnimation.finding !== null).length,
    sixModalsPassed: results.sixModals.filter((m) => m.pass).length,
    sixModalsTotal: results.sixModals.length,
    pass: results.supportTeamsTiming.every((r) => r.pass) && results.sixModals.every((m) => m.pass),
  };
  writeJson(path.join(opts.outDir, 'escape.json'), results);
  return results.summary;
}

async function runSlaScrollSuite(browser, opts) {
  const results = {
    ...makeBaseMeta(opts),
    viewport: '1366x768',
    summary: {},
    tables: [],
  };

  const targets = [
    { role: 'Agent', route: '/agent-workspace', label: 'agent-queue-sla' },
    { role: 'Admin', route: '/reports', label: 'reports-sla-distribution-ai' },
  ];

  const scrollThemes = opts.themes.filter((t) => t === 'light' || t === 'dark');
  const themes = scrollThemes.length > 0 ? scrollThemes : ['light'];

  for (const theme of themes) {
    for (const target of targets) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: theme });
      const page = await ctx.newPage();
      const errors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
      const detach = attachListeners(page, errors);
      const state = await installLoopbackFixtures(page, { roles: [target.role] });
      await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: theme });

      await page.goto(`${opts.baseUrl}${target.route}`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      await page.evaluate(() => document.fonts?.ready);
      const tables = await probeTableKeyboardScroll(page, target.label);

      let screenshot = null;
      if (opts.screenshots) {
        screenshot = buildScreenshotName({ suite: 'sla-scroll', role: target.role, routeLabel: target.label, width: 1366, height: 768, theme });
        await page.screenshot({ path: path.join(opts.shotsDir, screenshot), fullPage: false });
      }

      detach();
      await ctx.close();
      for (const table of tables) {
        results.tables.push({
          ...table,
          theme,
          screenshot,
          consoleErrors: errors.consoleErrors,
          pageErrors: errors.pageErrors,
          unexpectedRequests: state.unexpectedRequests,
        });
      }
    }
  }

  results.summary = {
    tableChecks: results.tables.length,
    tablesNeedingScroll: results.tables.filter((t) => t.needsScroll).length,
    keyboardAccessible: results.tables.filter((t) => t.lastColumnAccessibleByKeyboard).length,
    keyboardInaccessible: results.tables.filter((t) => !t.lastColumnAccessibleByKeyboard).length,
    pass: results.tables.length > 0 && results.tables.every((t) => t.lastColumnAccessibleByKeyboard && t.consoleErrors.length === 0 && t.pageErrors.length === 0 && t.unexpectedRequests.length === 0),
  };
  writeJson(path.join(opts.outDir, 'sla-scroll.json'), results);
  return results.summary;
}

async function runA11ySuite(browser, opts) {
  const results = {
    ...makeBaseMeta(opts),
    routeRagResult: null,
    ragCitationIsolated: 'NOT_RUN (isolated component mount belongs outside dist runtime; covered in P6)',
    landing: [],
    workspace: [],
    reportsSla: [],
    knowledgeSource: [],
    reducedMotion: [],
    logoutKeyboard: [],
    usersBrowser: null,
    summary: {},
  };
  const themes = opts.themes.filter((t) => t === 'light' || t === 'dark');
  const activeThemes = themes.length > 0 ? themes : ['light', 'dark'];

  for (const mode of activeThemes) {
    // Landing CTA + preview contrast + reduced motion
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: mode, reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      await installLoopbackFixtures(page);
      await applyInitStorage(page, { sessionRecord: null, themeMode: mode });
      await page.goto(`${opts.baseUrl}/`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      await injectContrastHelper(page);
      const cta = page.locator('.lp-btn-accent').first();
      const base = await page.evaluate(() => {
        const h = window.__p5cContrast;
        return {
          heroHeading: h.snapshot(document.querySelector('#hero-title')),
          ctaT0: h.snapshot(document.querySelector('.lp-btn-accent')),
          aiPreview: h.snapshot(document.querySelector('.lp-preview-ai')),
          aiState: h.snapshot(document.querySelector('.lp-preview-ai-state')),
          previewAriaHidden: document.querySelector('.lp-hero-stage')?.getAttribute('aria-hidden') === 'true',
        };
      });
      await cta.hover();
      const ctaHover = await page.evaluate(() => window.__p5cContrast.snapshot(document.querySelector('.lp-btn-accent')));
      await cta.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      const ctaFocus = await page.evaluate(() => window.__p5cContrast.snapshot(document.querySelector('.lp-btn-accent')));
      results.landing.push({ mode, ...base, ctaHover, ctaFocus });

      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
      await page.goto(`${opts.baseUrl}/`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      results.reducedMotion.push({ page: 'landing', mode, ...(await probeReducedMotion(page)) });
      await ctx.close();
    }

    // Agent Workspace: Triage card overflow (1366 + 390), Resolve, Internal Note disabled->enabled, AI/RAG panels
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: mode, reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      await installLoopbackFixtures(page, { roles: ['Agent'] });
      await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: mode });
      await page.goto(`${opts.baseUrl}/agent-workspace/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      await injectContrastHelper(page);
      const desktopLayout = await probeLayoutAndIdentity(page);

      const resolveBtn = page.getByRole('button', { name: 'Giải quyết' });
      const resolveSnap = (await resolveBtn.isVisible().catch(() => false))
        ? await resolveBtn.evaluate((el) => ({ button: window.__p5cContrast.snapshot(el), icon: window.__p5cContrast.snapshot(el.querySelector('svg')) }))
        : null;

      await page.getByRole('button', { name: 'Ghi chú nội bộ' }).click();
      const internalBtn = page.getByRole('button', { name: 'Lưu ghi chú nội bộ' });
      const beforeTypingDisabled = await internalBtn.isDisabled();
      await page.getByRole('textbox', { name: 'Nội dung ghi chú nội bộ' }).fill('Kiểm tra contrast nút ghi chú nội bộ');
      const internalT0 = await internalBtn.evaluate((el) => window.__p5cContrast.snapshot(el));
      await internalBtn.hover();
      const internalHover = await internalBtn.evaluate((el) => window.__p5cContrast.snapshot(el));
      await internalBtn.focus();
      const internalFocus = await internalBtn.evaluate((el) => window.__p5cContrast.snapshot(el));

      await page.setViewportSize({ width: 390, height: 844 });
      const mobileLayout = await probeLayoutAndIdentity(page);

      await page.setViewportSize({ width: 1366, height: 768 });
      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
      await page.goto(`${opts.baseUrl}/agent-workspace/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      results.reducedMotion.push({ page: 'workspace', mode, ...(await probeReducedMotion(page)) });

      results.workspace.push({
        mode,
        desktopCardOverflows: desktopLayout.cardOverflows,
        mobileCardOverflows: mobileLayout.cardOverflows,
        resolve: resolveSnap,
        internalNoteButton: { beforeTypingDisabled, t0: internalT0, hover: internalHover, focus: internalFocus },
      });
      await ctx.close();
    }

    // Reports SLA danger contrast & KB source highlight
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: mode });
      const page = await ctx.newPage();
      await installLoopbackFixtures(page, { roles: ['Admin'] });
      await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: mode });
      await page.goto(`${opts.baseUrl}/reports`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      await injectContrastHelper(page);
      const slaDanger = await page.evaluate(() => {
        const stat = [...document.querySelectorAll('.ant-statistic')].find((s) => s.textContent?.includes('Vi phạm phản hồi đầu'));
        return window.__p5cContrast.snapshot(stat?.querySelector('.ant-statistic-content-value') ?? null);
      });
      results.reportsSla.push({ mode, slaDanger });
      await ctx.close();
    }

    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: mode });
      const page = await ctx.newPage();
      await installLoopbackFixtures(page, { roles: ['Requester'] });
      await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: mode });
      await page.goto(`${opts.baseUrl}/knowledge`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
      await page.evaluate((articlePath) => {
        window.history.pushState({ usr: { section: 'Cài đặt' }, key: 'kb-p5c', idx: 1 }, '', articlePath);
        window.dispatchEvent(new PopStateEvent('popstate', { state: { usr: { section: 'Cài đặt' }, key: 'kb-p5c', idx: 1 } }));
      }, `/knowledge/${SYNTHETIC_IDS.VPN_ARTICLE_ID}`);
      await page.waitForSelector('.kb-source-section', { timeout: 10_000 }).catch(() => {});
      await injectContrastHelper(page);
      const kbSnap = await page.evaluate(() => {
        const el = document.querySelector('.kb-source-section');
        return el ? { found: true, ...window.__p5cContrast.snapshot(el) } : { found: false };
      });
      results.knowledgeSource.push({ mode, ...kbSnap });
      await ctx.close();
    }
  }

  // Mobile keyboard logout (360x800 & 390x844)
  for (const vp of [{ width: 360, height: 800 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, colorScheme: 'light' });
    const page = await ctx.newPage();
    await installLoopbackFixtures(page, { roles: ['Requester'] });
    await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: 'light' });
    await page.goto(`${opts.baseUrl}/requester-dashboard/tickets`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
    const logoutBtn = page.getByRole('button', { name: 'Đăng xuất' });
    await logoutBtn.waitFor({ state: 'visible', timeout: 10_000 });
    let tabs = 0;
    let focused = false;
    while (tabs < 25) {
      await page.keyboard.press('Tab');
      tabs++;
      focused = await logoutBtn.evaluate((el) => document.activeElement === el);
      if (focused) break;
    }
    let signedOut = false;
    let finalUrl = '';
    if (focused) {
      await page.keyboard.press('Enter');
      await page.waitForFunction((key) => localStorage.getItem(key) === null, SESSION_STORAGE_KEY, { timeout: 5_000 }).catch(() => {});
      finalUrl = page.url();
      signedOut = await page.evaluate((key) => localStorage.getItem(key) === null, SESSION_STORAGE_KEY);
    }
    await ctx.close();
    results.logoutKeyboard.push({ viewport: `${vp.width}x${vp.height}`, tabsToLogout: tabs, focused, signedOut, pass: focused && signedOut, finalUrl });
  }

  // Users & Departments real clicks (zero force clicks, dbWrites=0)
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
    const page = await ctx.newPage();
    let adminPhase = 1;
    let adminGetCount = 0;
    let adminUser = {
      userId: SYNTHETIC_IDS.ADMIN_USER_TARGET_ID,
      fullName: 'Agent One',
      email: 'agent.one@example.invalid',
      roles: ['Requester', 'Agent'],
      isActive: true,
      isLockedOut: true,
      version: 'v1',
    };
    const depts = [];
    let rolePutCalls = 0;
    let statusPutCalls = 0;
    let unlockPostCalls = 0;
    let deptPostCalls = 0;
    let deptPutCalls = 0;

    await installLoopbackFixtures(page, {
      roles: ['Admin'],
      adminUsersHandler: (route) => {
        adminGetCount++;
        if (adminPhase === 1) return route.fulfill({ status: 500, json: { error: 'mock-admin-500' } });
        if (adminPhase === 2) return route.fulfill({ status: 200, json: { items: [{ userId: adminUser.userId, fullName: adminUser.fullName, roles: adminUser.roles }], page: 1, pageSize: 20, totalCount: 1 } });
        return route.fulfill({ status: 200, json: { items: [adminUser], page: 1, pageSize: 20, totalCount: 1 } });
      },
      rolePutHandler: (route) => {
        rolePutCalls++;
        adminUser = { ...adminUser, version: 'v2', roles: ['Requester', 'Agent', 'Admin'] };
        return route.fulfill({ status: 409, json: { error: 'version conflict' } });
      },
      statusPutHandler: (route, _url, req) => {
        statusPutCalls++;
        const body = req.postDataJSON();
        adminUser = { ...adminUser, isActive: body.isActive };
        return route.fulfill({ status: 200, json: { message: body.isActive ? 'Kích hoạt tài khoản thành công.' : 'Đã khóa tài khoản.' } });
      },
      unlockPostHandler: (route) => {
        unlockPostCalls++;
        adminUser = { ...adminUser, isLockedOut: false };
        return route.fulfill({ status: 200, json: { message: 'Mở khóa tài khoản thành công.' } });
      },
      departmentsHandler: (route, url, req) => {
        if (req.method() === 'GET') return route.fulfill({ status: 200, json: depts });
        if (req.method() === 'POST') {
          deptPostCalls++;
          if (deptPostCalls === 1) return route.fulfill({ status: 409, json: { error: 'duplicate' } });
          const created = { id: SYNTHETIC_IDS.DEPT_IT_ID, ...req.postDataJSON() };
          depts.push(created);
          return route.fulfill({ status: 201, json: created });
        }
        if (req.method() === 'PUT' && url.pathname.startsWith('/api/departments/')) {
          deptPutCalls++;
          const id = url.pathname.split('/').pop();
          const item = depts.find((d) => d.id === id);
          if (!item) return route.fulfill({ status: 404 });
          Object.assign(item, req.postDataJSON());
          return route.fulfill({ status: 200, json: item });
        }
        return route.fulfill({ status: 501 });
      },
    });
    await applyInitStorage(page, { sessionRecord: storedSession(), themeMode: 'light' });

    await page.goto(`${opts.baseUrl}/admin-panel`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
    const retryBtn = page.getByRole('button', { name: 'Thử lại' });
    await retryBtn.waitFor({ state: 'visible', timeout: 10_000 });
    const initialRoleCount = await page.getByRole('button', { name: 'Phân quyền' }).count();
    adminPhase = 2;
    await retryBtn.click();
    await retryBtn.waitFor({ state: 'visible', timeout: 10_000 });
    const incompleteRoleCount = await page.getByRole('button', { name: 'Phân quyền' }).count();
    adminPhase = 3;
    await retryBtn.click();
    const roleBtn = page.getByRole('button', { name: 'Phân quyền' });
    await roleBtn.waitFor({ state: 'visible', timeout: 10_000 });
    const recoveredRoleEnabled = await roleBtn.isEnabled();

    await roleBtn.click();
    await page.getByRole('checkbox', { name: /Quản trị viên \(Admin\)/ }).click();
    await page.getByRole('button', { name: 'Lưu vai trò' }).click();
    await page.getByText(/Quyền đã thay đổi/).waitFor({ state: 'visible', timeout: 5_000 });
    const saveDisabledOn409 = await page.getByRole('button', { name: 'Lưu vai trò' }).isDisabled();
    await page.getByRole('button', { name: 'Hủy' }).click();

    await page.getByRole('button', { name: 'Mở khóa' }).click();
    await page.getByText('Mở khóa tài khoản thành công.').waitFor({ state: 'visible', timeout: 5_000 });
    await page.getByRole('button', { name: 'Khóa' }).click();
    await page.getByPlaceholder('Nhập lý do khóa tài khoản...').fill('Kiểm thử P5C');
    await page.getByRole('button', { name: 'Xác nhận khóa' }).click();
    await page.getByText('Đã khóa', { exact: true }).waitFor({ state: 'visible', timeout: 5_000 });
    await page.getByRole('button', { name: 'Kích hoạt' }).click();
    await page.getByRole('button', { name: 'Xác nhận kích hoạt' }).click();
    await page.getByText('Hoạt động', { exact: true }).waitFor({ state: 'visible', timeout: 5_000 });

    await page.goto(`${opts.baseUrl}/departments`, { waitUntil: 'networkidle', timeout: opts.timeoutMs });
    await page.getByRole('button', { name: 'Thêm phòng ban' }).click();
    await page.getByLabel('Mã phòng ban').fill('IT');
    await page.getByLabel('Tên phòng ban').fill('Công nghệ thông tin');
    await page.getByRole('button', { name: 'Tạo phòng ban' }).click();
    await page.getByText(/Mã phòng ban đã tồn tại/).waitFor({ state: 'visible', timeout: 5_000 });
    await page.getByLabel('Mã phòng ban').fill('IT-P5C');
    await page.getByRole('button', { name: 'Tạo phòng ban' }).click();
    await page.getByText('IT-P5C').waitFor({ state: 'visible', timeout: 5_000 });
    await page.getByRole('button', { name: 'Sửa' }).click();
    await page.getByLabel('Tên phòng ban').fill('Công nghệ thông tin (Đã sửa)');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await page.getByText('Công nghệ thông tin (Đã sửa)').waitFor({ state: 'visible', timeout: 5_000 });
    await ctx.close();

    results.usersBrowser = {
      forceClicks: 0,
      dbWrites: 0,
      adminGetCount,
      initialRoleCount,
      incompleteRoleCount,
      recoveredRoleEnabled,
      saveDisabledOn409,
      rolePutCalls,
      statusPutCalls,
      unlockPostCalls,
      deptPostCalls,
      deptPutCalls,
      pass: initialRoleCount === 0 && incompleteRoleCount === 0 && recoveredRoleEnabled && saveDisabledOn409,
    };
  }

  results.summary = {
    reducedMotionPassed: results.reducedMotion.every((m) => m.pass),
    workspaceCardOverflowCount: results.workspace.reduce((acc, w) => acc + w.desktopCardOverflows.length + w.mobileCardOverflows.length, 0),
    logoutKeyboardPassed: results.logoutKeyboard.every((l) => l.pass),
    usersBrowserPass: Boolean(results.usersBrowser?.pass),
    pass: results.reducedMotion.every((m) => m.pass)
      && results.workspace.every((w) => w.desktopCardOverflows.length === 0 && w.mobileCardOverflows.length === 0)
      && results.logoutKeyboard.every((l) => l.pass)
      && Boolean(results.usersBrowser?.pass),
  };
  writeJson(path.join(opts.outDir, 'a11y.json'), results);
  return results.summary;
}

async function main() {
  const opts = parseCliArgs();
  if (opts.help) {
    console.log(printHelp());
    return;
  }

  const fixtureManifest = verifyFixtureManifest();
  const nodeMismatch = process.version !== opts.expectNode;
  if (nodeMismatch) {
    const msg = `Node runtime is ${process.version}, expected ${opts.expectNode}.`;
    if (opts.strictNode) throw new Error(msg);
    console.warn(`[WARN] ${msg}`);
  }

  if (opts.dryRun) {
    const plan = {
      ...makeBaseMeta(opts),
      dryRun: true,
      suites: opts.suites,
      themes: opts.themes,
      viewports: opts.viewports.map((v) => v.label),
      outDir: opts.outDir,
      distDir: opts.distDir,
      distExists: fs.existsSync(path.join(opts.distDir, 'index.html')),
      spawnServer: opts.spawnServer,
      reuseServer: opts.reuseServer,
      screenshots: opts.screenshots,
      matrixCounts: {
        authenticated: opts.viewports.length * MATRIX_ROLES.length * opts.themes.length,
        landing: opts.viewports.length * opts.themes.length,
        coreRoutes: CORE_ROUTES.length * (opts.themes.filter((t) => t !== 'system').length || 2),
        extraRoutes: EXTRA_ROUTES.length * (opts.themes.filter((t) => t !== 'system').length || 2),
      },
      fixtureManifest,
      note: 'Dry-run only: no browser or preview server launched.',
    };
    console.log(JSON.stringify(plan, null, 2));
    return;
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  if (opts.screenshots) fs.mkdirSync(opts.shotsDir, { recursive: true });

  let serverProc = null;
  let browser = null;
  const cleanup = async () => {
    if (browser) {
      await browser.close().catch(() => {});
      browser = null;
    }
    if (serverProc && !serverProc.killed) {
      serverProc.kill();
      serverProc = null;
    }
  };
  const onSignal = async () => {
    await cleanup();
    process.exit(130);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  const summary = {
    ...makeBaseMeta(opts),
    options: {
      suites: opts.suites,
      themes: opts.themes,
      viewports: opts.viewports.map((v) => v.label),
      outDir: opts.outDir,
      screenshots: opts.screenshots,
    },
    fixtureManifest,
    suiteResults: {},
    overallPass: false,
  };

  try {
    if (opts.spawnServer) {
      const alreadyUp = await waitForServer(opts.baseUrl, 500);
      if (alreadyUp && !opts.reuseServer) {
        throw new Error(`Port ${opts.port} (${opts.baseUrl}) is already in use. Choose another --port or pass --reuse-server.`);
      }
      if (!alreadyUp) {
        serverProc = await startPreviewServer(opts);
      }
    } else {
      const reachable = await waitForServer(opts.baseUrl, 3_000);
      if (!reachable) {
        throw new Error(`Target loopback URL ${opts.baseUrl} is not reachable. Start vite preview first or omit --no-server/--base-url.`);
      }
    }

    const chromium = await loadChromium();
    browser = await chromium.launch();

    if (opts.suites.includes('matrix')) summary.suiteResults.matrix = await runMatrixSuite(browser, opts);
    if (opts.suites.includes('routes')) summary.suiteResults.routes = await runRoutesSuite(browser, opts);
    if (opts.suites.includes('escape')) summary.suiteResults.escape = await runEscapeSuite(browser, opts);
    if (opts.suites.includes('sla-scroll')) summary.suiteResults.slaScroll = await runSlaScrollSuite(browser, opts);
    if (opts.suites.includes('a11y')) summary.suiteResults.a11y = await runA11ySuite(browser, opts);

    summary.overallPass = Object.values(summary.suiteResults).every((s) => Boolean(s?.pass));
    writeJson(path.join(opts.outDir, 'summary.json'), summary);
    console.log(JSON.stringify(summary, null, 2));
    if (!summary.overallPass) process.exitCode = 1;
  } finally {
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
    await cleanup();
  }
}

main().catch((err) => {
  console.error(`[P5C-HARNESS ERROR] ${err.message}`);
  process.exit(2);
});
