import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../../../e2e/fixtures';
import { storedSession } from '../../../tests/proof';
import { othersPublished, user } from '../../../tests/fixtures';
import { buildTicket } from '../../../tests/builders/ticketBuilder';

const harnessDir = path.dirname(fileURLToPath(import.meta.url));
const shotsDir = path.join(harnessDir, 'screenshots');
const outFile = path.join(harnessDir, 'a11y-keyboard-users.json');
const domOutFile = path.join(harnessDir, 'a11y-dom.json');
const modalOutFile = path.join(harnessDir, 'modal-focus.json');
const logoutOutFile = path.join(harnessDir, 'logout-keyboard.json');
const usersOutFile = path.join(harnessDir, 'users-browser.json');

function saveSection(file: string, key: string, value: unknown) {
  fs.writeFileSync(file, JSON.stringify({
    generatedAt: new Date().toISOString(),
    fixtureOnly: true,
    dbWrites: 0,
    nodeVersion: process.version,
    execPath: process.execPath,
    data: value,
  }, null, 2), 'utf8');
  const existing = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) as Record<string, unknown> : {};
  fs.writeFileSync(outFile, JSON.stringify({
    ...existing,
    generatedAt: new Date().toISOString(),
    fixtureOnly: true,
    dbWrites: 0,
    nodeVersion: process.version,
    execPath: process.execPath,
    routeRagResult: null,
    ragCitationIsolated: 'NOT_RUN (isolated component mount requires modifying or compiling test harness outside runtime dist)',
    [key]: value,
  }, null, 2), 'utf8');
}

const TRIAGE_TEAM_ID = '00000000-0000-0000-0000-000000000501';
const TRIAGE_TEAM_NAME = 'Hàng đợi phân loại chung (Triage)';

const kbArticle = {
  ...othersPublished,
  id: '40000000-0000-0000-0000-000000000042',
  title: 'Hướng dẫn cài đặt VPN nội bộ',
  tags: ['vpn', 'mạng'],
  content: '## Cài đặt\n\nTải ứng dụng VPN nội bộ và đăng nhập.\n\n## Khắc phục sự cố\n\nKiểm tra kết nối mạng.',
};

// Pure browser-side color & WCAG contrast helpers injected into page.evaluate
const contrastHelperScript = `
(() => {
  function parseRgba(input) {
    if (!input) return [0, 0, 0, 0];
    const m = input.match(/rgba?\\((\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\)/);
    if (!m) return [0, 0, 0, 1];
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  }
  function blendOver(fg, bg) {
    const a = fg[3];
    return [
      fg[0] * a + bg[0] * (1 - a),
      fg[1] * a + bg[1] * (1 - a),
      fg[2] * a + bg[2] * (1 - a),
      1,
    ];
  }
  function effectiveBg(el) {
    let cur = el;
    const stack = [];
    while (cur && cur.nodeType === 1) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg[3] > 0) stack.push(bg);
      if (bg[3] === 1) break;
      cur = cur.parentElement;
    }
    let acc = [255, 255, 255, 1];
    for (let i = stack.length - 1; i >= 0; i--) acc = blendOver(stack[i], acc);
    return acc;
  }
  function relLum(rgb) {
    const chan = rgb.slice(0, 3).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  }
  function ratio(c1, c2) {
    const l1 = relLum(c1);
    const l2 = relLum(c2);
    return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
  }
  function snapshot(el) {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const fg = parseRgba(cs.color);
    const bgSelf = parseRgba(cs.backgroundColor);
    const parentBg = effectiveBg(el.parentElement);
    const fill = bgSelf[3] > 0 ? blendOver(bgSelf, parentBg) : parentBg;
    const border = blendOver(parseRgba(cs.borderTopColor), fill);
    const outline = blendOver(parseRgba(cs.outlineColor), parentBg);
    const r = el.getBoundingClientRect();
    return {
      color: cs.color,
      background: cs.backgroundColor,
      borderColor: cs.borderTopColor,
      borderWidth: cs.borderTopWidth,
      outlineColor: cs.outlineColor,
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      outlineOffset: cs.outlineOffset,
      focusVisible: el.matches(':focus-visible'),
      rect: { left: r.left, right: r.right, width: r.width, top: r.top, bottom: r.bottom, height: r.height },
      textRatio: ratio(blendOver(fg, fill), fill),
      borderVsFill: ratio(border, fill),
      borderVsParent: ratio(border, parentBg),
      ringVsParent: cs.outlineStyle !== 'none' ? ratio(outline, parentBg) : null,
      parentBg: 'rgb(' + parentBg.slice(0, 3).map(Math.round).join(', ') + ')',
      fillRgb: 'rgb(' + fill.slice(0, 3).map(Math.round).join(', ') + ')',
    };
  }
  window.__s0Contrast = { parseRgba, effectiveBg, ratio, snapshot, blendOver };
})();
`;

const report: Record<string, unknown> = {
  generatedAt: new Date().toISOString(),
  fixtureOnly: true,
  dbWrites: 0,
  nodeVersion: process.version,
  execPath: process.execPath,
  routeRagResult: null,
  ragCitationIsolated: 'NOT_RUN (isolated component mount requires modifying or compiling test harness outside runtime dist)',
  landing: [],
  workspace: [],
  reportsSla: [],
  knowledgeSource: [],
  reducedMotion: [],
  modalFocus: [],
  logoutKeyboard: [],
  usersBrowser: {},
};

test.beforeAll(() => {
  fs.mkdirSync(shotsDir, { recursive: true });
});

test.afterAll(() => {
  // Sections are persisted incrementally by saveSection() so worker restarts never lose prior results.
});

async function setupReportAndTeamMocks(page: import('@playwright/test').Page) {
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
      return route.fulfill({ json: { byStatus: {}, byPriority: {}, byCategory: {}, byAssignee: [] } });
    }
    if (url.pathname === '/api/reports/ai-performance') {
      return route.fulfill({
        json: {
          totalAnalyses: 0, succeededAnalyses: 0, acceptedCount: 0, overriddenCount: 0, rejectedCount: 0,
          acceptanceRate: 0, byConfidenceBand: [],
        },
      });
    }
    return route.fulfill({ status: 501 });
  });
}

test('A11Y DOM contrast, focus-visible, Triage card overflow, SLA, KB highlight, reduced motion', async ({ page, api }) => {
  test.setTimeout(180_000);
  const triageTicket = buildTicket({
    status: 2,
    assignedToId: user.userId,
    supportTeamId: TRIAGE_TEAM_ID,
  } as Parameters<typeof buildTicket>[0]);
  api.tickets = [triageTicket];
  api.articles = [kbArticle];
  api.supportTeams = [
    { id: TRIAGE_TEAM_ID, code: 'TRIAGE', name: TRIAGE_TEAM_NAME, isTriageQueue: true, isActive: true, members: [] },
  ];
  await setupReportAndTeamMocks(page);

  const landingResults: unknown[] = [];
  const workspaceResults: unknown[] = [];
  const slaResults: unknown[] = [];
  const kbResults: unknown[] = [];
  const motionResults: unknown[] = [];

  for (const mode of ['light', 'dark'] as const) {
    // 1. Landing contrast & CTA t0/hover/focus
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'no-preference' });
    await page.addInitScript((m) => {
      localStorage.removeItem('sd.session');
      localStorage.setItem('sd.themeMode', m);
    }, mode);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts?.ready);
    await page.addScriptTag({ content: contrastHelperScript });

    const cta = page.locator('.lp-btn-accent').first();
    const landingStatic = await page.evaluate(() => {
      const h = (window as unknown as { __s0Contrast: { snapshot: (el: Element | null) => unknown } }).__s0Contrast;
      const bodyText = document.body.innerText;
      return {
        heroHeading: h.snapshot(document.querySelector('#hero-title')),
        ctaT0: h.snapshot(document.querySelector('.lp-btn-accent')),
        aiPreview: h.snapshot(document.querySelector('.lp-preview-ai')),
        aiState: h.snapshot(document.querySelector('.lp-preview-ai-state')),
        previewAriaHidden: document.querySelector('.lp-hero-stage')?.getAttribute('aria-hidden') === 'true',
        bodyHasFakeTicket: /\bIT-104[0-9]\b/.test(bodyText),
        stateText: document.querySelector('.lp-preview-ai-state')?.textContent?.trim() ?? null,
      };
    });
    await cta.hover();
    await page.waitForTimeout(200);
    const ctaHover = await page.evaluate(() => (window as unknown as { __s0Contrast: { snapshot: (el: Element | null) => unknown } }).__s0Contrast.snapshot(document.querySelector('.lp-btn-accent')));
    await cta.focus();
    await page.keyboard.press('Shift');
    const ctaFocus = await page.evaluate(() => (window as unknown as { __s0Contrast: { snapshot: (el: Element | null) => unknown } }).__s0Contrast.snapshot(document.querySelector('.lp-btn-accent')));
    landingResults.push({ mode, ...landingStatic, ctaHover, ctaFocus });

    // Reduced motion check on Landing
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'networkidle' });
    const landingMotion = await page.evaluate((m) => {
      const els = [...document.querySelectorAll('*')];
      let nonZeroTD = 0, nonZeroTDel = 0, nonZeroAD = 0, nonZeroADel = 0;
      const animNames = new Set<string>();
      const scrollBehaviors = new Set<string>();
      const isZero = (v: string) => v.split(',').every((p) => parseFloat(p.trim()) === 0);
      for (const el of els) {
        const cs = getComputedStyle(el);
        if (!isZero(cs.transitionDuration)) nonZeroTD++;
        if (!isZero(cs.transitionDelay)) nonZeroTDel++;
        if (!isZero(cs.animationDuration)) nonZeroAD++;
        if (!isZero(cs.animationDelay)) nonZeroADel++;
        animNames.add(cs.animationName);
        scrollBehaviors.add(cs.scrollBehavior);
      }
      return {
        page: 'landing',
        mode: m,
        elementCount: els.length,
        nonZeroTransitionDuration: nonZeroTD,
        nonZeroTransitionDelay: nonZeroTDel,
        nonZeroAnimationDuration: nonZeroAD,
        nonZeroAnimationDelay: nonZeroADel,
        animationNames: [...animNames],
        scrollBehaviors: [...scrollBehaviors],
      };
    }, mode);
    motionResults.push(landingMotion);

    // 2. Agent Workspace: Triage card, Resolve, Internal Note, AI/RAG panels
    api.roles = ['Agent'];
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'no-preference' });
    await page.addInitScript(({ rec, m }) => {
      localStorage.setItem('sd.session', rec);
      localStorage.setItem('sd.themeMode', m);
    }, { rec: storedSession(), m: mode });
    await page.goto(`/agent-workspace/tickets/${triageTicket.id}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts?.ready);
    await page.addScriptTag({ content: contrastHelperScript });

    const triageDesktop = await page.evaluate((teamLabel) => {
      const tag = [...document.querySelectorAll('.ant-tag')].find((el) => el.textContent?.includes(teamLabel));
      const card = tag?.closest('.ant-card');
      const tr = tag?.getBoundingClientRect();
      const cr = card?.getBoundingClientRect();
      return {
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        cardWidth: cr?.width ?? null,
        cardRight: cr?.right ?? null,
        tagWidth: tr?.width ?? null,
        tagRight: tr?.right ?? null,
        tagText: tag?.textContent?.trim() ?? null,
        tagRightWithinCard: tr && cr ? tr.right <= cr.right + 0.5 : false,
      };
    }, TRIAGE_TEAM_NAME);

    await page.evaluate((teamLabel) => {
      const tag = [...document.querySelectorAll('.ant-tag')].find((el) => el.textContent?.includes(teamLabel));
      tag?.closest('.ant-card')?.scrollIntoView({ block: 'center' });
    }, TRIAGE_TEAM_NAME);
    await page.screenshot({ path: path.join(shotsDir, `triage-1366-${mode}.png`), fullPage: false });

    const resolveBtn = page.getByRole('button', { name: 'Giải quyết' });
    const resolveVisible = await resolveBtn.isVisible().catch(() => false);
    const resolveSnap = resolveVisible
      ? await resolveBtn.evaluate((el) => {
          const h = (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast;
          return { button: h.snapshot(el), icon: h.snapshot(el.querySelector('svg')) };
        })
      : null;

    await page.getByRole('button', { name: 'Ghi chú nội bộ' }).click();
    const internalBtn = page.getByRole('button', { name: 'Lưu ghi chú nội bộ' });
    const beforeTypingDisabled = await internalBtn.isDisabled();
    await page.getByRole('textbox', { name: 'Nội dung ghi chú nội bộ' }).fill('Kiểm tra contrast nút ghi chú nội bộ');
    const internalT0 = await internalBtn.evaluate((el) => (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast.snapshot(el));
    await internalBtn.hover();
    await page.waitForTimeout(200);
    const internalHover = await internalBtn.evaluate((el) => (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast.snapshot(el));
    await internalBtn.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    const internalFocus = await internalBtn.evaluate((el) => (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast.snapshot(el));

    const ragSnap = await page.evaluate(() => {
      const h = (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast;
      const cards = [...document.querySelectorAll('.ant-card')];
      const ragCard = cards.find((c) => c.textContent?.includes('Gợi ý từ Kho tri thức'));
      const aiCard = cards.find((c) => c.textContent?.includes('Gợi ý AI'));
      return {
        ragPanelNullFixture: ragCard ? { result: null, card: h.snapshot(ragCard), icon: h.snapshot(ragCard.querySelector('svg')) } : null,
        aiPanel: aiCard ? { card: h.snapshot(aiCard), icon: h.snapshot(aiCard.querySelector('svg')) } : null,
      };
    });

    // Triage mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const triageMobile = await page.evaluate((teamLabel) => {
      const tag = [...document.querySelectorAll('.ant-tag')].find((el) => el.textContent?.includes(teamLabel));
      const card = tag?.closest('.ant-card');
      const tr = tag?.getBoundingClientRect();
      const cr = card?.getBoundingClientRect();
      return {
        width: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        cardWidth: cr?.width ?? null,
        cardRight: cr?.right ?? null,
        tagWidth: tr?.width ?? null,
        tagRight: tr?.right ?? null,
        tagRightWithinCard: tr && cr ? tr.right <= cr.right + 0.5 : false,
      };
    }, TRIAGE_TEAM_NAME);

    // Reduced motion check on Agent Workspace
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
    await page.goto(`/agent-workspace/tickets/${triageTicket.id}`, { waitUntil: 'networkidle' });
    const wsMotion = await page.evaluate((m) => {
      const els = [...document.querySelectorAll('*')];
      let nonZeroTD = 0, nonZeroTDel = 0, nonZeroAD = 0, nonZeroADel = 0;
      const animNames = new Set<string>();
      const scrollBehaviors = new Set<string>();
      const isZero = (v: string) => v.split(',').every((p) => parseFloat(p.trim()) === 0);
      for (const el of els) {
        const cs = getComputedStyle(el);
        if (!isZero(cs.transitionDuration)) nonZeroTD++;
        if (!isZero(cs.transitionDelay)) nonZeroTDel++;
        if (!isZero(cs.animationDuration)) nonZeroAD++;
        if (!isZero(cs.animationDelay)) nonZeroADel++;
        animNames.add(cs.animationName);
        scrollBehaviors.add(cs.scrollBehavior);
      }
      return {
        page: 'workspace',
        mode: m,
        elementCount: els.length,
        nonZeroTransitionDuration: nonZeroTD,
        nonZeroTransitionDelay: nonZeroTDel,
        nonZeroAnimationDuration: nonZeroAD,
        nonZeroAnimationDelay: nonZeroADel,
        animationNames: [...animNames],
        scrollBehaviors: [...scrollBehaviors],
      };
    }, mode);
    motionResults.push(wsMotion);

    workspaceResults.push({
      mode,
      triageDesktop,
      triageMobile,
      resolve: resolveSnap,
      internalNoteButton: { beforeTypingDisabled, t0: internalT0, hover: internalHover, focus: internalFocus },
      ...ragSnap,
    });

    // 3. Reports SLA danger text
    api.roles = ['Admin'];
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'no-preference' });
    await page.goto('/reports', { waitUntil: 'networkidle' });
    await page.addScriptTag({ content: contrastHelperScript });
    const slaSnap = await page.evaluate(() => {
      const h = (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast;
      const stat = [...document.querySelectorAll('.ant-statistic')].find((s) => s.textContent?.includes('Vi phạm phản hồi đầu'));
      const val = stat?.querySelector('.ant-statistic-content-value') ?? null;
      return h.snapshot(val);
    });
    slaResults.push({ mode, slaDanger: slaSnap });

    // 4. KB source section highlight
    api.roles = ['Requester'];
    await page.goto('/knowledge', { waitUntil: 'networkidle' });
    await page.evaluate(
      ({ articlePath }) => {
        window.history.pushState({ usr: { section: 'Cài đặt' }, key: 'kb-s0', idx: 1 }, '', articlePath);
        window.dispatchEvent(new PopStateEvent('popstate', { state: { usr: { section: 'Cài đặt' }, key: 'kb-s0', idx: 1 } }));
      },
      { articlePath: `/knowledge/${kbArticle.id}` },
    );
    await page.waitForSelector('.kb-source-section', { timeout: 10_000 }).catch(() => {});
    await page.addScriptTag({ content: contrastHelperScript });
    const kbSnap = await page.evaluate(() => {
      const h = (window as unknown as { __s0Contrast: { snapshot: (e: Element | null) => unknown } }).__s0Contrast;
      const el = document.querySelector('.kb-source-section');
      return el ? { found: true, section: el.textContent?.trim() ?? null, ...((h.snapshot(el) as object) ?? {}) } : { found: false };
    });
    kbResults.push({ mode, ...kbSnap });
  }

  report.landing = landingResults;
  report.workspace = workspaceResults;
  report.reportsSla = slaResults;
  report.knowledgeSource = kbResults;
  report.reducedMotion = motionResults;
  saveSection(domOutFile, 'a11yDom', {
    routeRagResult: null,
    ragCitationIsolated: 'NOT_RUN (isolated component mount requires modifying or compiling test harness outside runtime dist)',
    landing: landingResults,
    workspace: workspaceResults,
    reportsSla: slaResults,
    knowledgeSource: kbResults,
    reducedMotion: motionResults,
  });

  for (const w of workspaceResults as { triageDesktop: { tagRightWithinCard: boolean }; triageMobile: { tagRightWithinCard: boolean } }[]) {
    expect(w.triageDesktop.tagRightWithinCard, 'Triage tag must fit inside card at 1366').toBe(true);
    expect(w.triageMobile.tagRightWithinCard, 'Triage tag must fit inside card at 390').toBe(true);
  }
  for (const m of motionResults as { nonZeroTransitionDuration: number; nonZeroAnimationDuration: number }[]) {
    expect(m.nonZeroTransitionDuration, 'reduced-motion transitionDuration must be 0s').toBe(0);
    expect(m.nonZeroAnimationDuration, 'reduced-motion animationDuration must be 0s').toBe(0);
  }
});

test('6 modals Escape and focus return to trigger', async ({ page, api }) => {
  test.setTimeout(120_000);
  const ticket = buildTicket({ status: 2, assignedToId: user.userId, supportTeamId: TRIAGE_TEAM_ID } as Parameters<typeof buildTicket>[0]);
  api.tickets = [ticket];
  api.supportTeams = [
    { id: TRIAGE_TEAM_ID, code: 'TRIAGE', name: TRIAGE_TEAM_NAME, isTriageQueue: true, isActive: true, members: [] },
  ];

  // Override /api/admin/users to include isActive & email cleanly
  await page.route('**/api/admin/users**', async (route) => {
    return route.fulfill({
      json: {
        items: [{
          userId: '00000000-0000-0000-0000-000000000003',
          fullName: 'Agent One',
          email: 'agent.one@example.com',
          roles: ['Requester', 'Agent'],
          isActive: true,
          isLockedOut: false,
          version: 'v1',
        }],
        page: 1,
        pageSize: 20,
        totalCount: 1,
      },
    });
  });

  const modalSpecs = [
    { name: 'change-password', role: 'Requester', routePath: '/requester-dashboard/tickets', trigger: 'Đổi mật khẩu' },
    { name: 'assign-roles', role: 'Admin', routePath: '/admin-panel', trigger: 'Phân quyền' },
    { name: 'user-status', role: 'Admin', routePath: '/admin-panel', trigger: 'Khóa' },
    { name: 'transfer-team', role: 'Admin', routePath: `/agent-workspace/tickets/${ticket.id}`, trigger: 'Điều phối / Chuyển đội' },
    { name: 'create-team', role: 'Admin', routePath: '/support-teams', trigger: 'Tạo đội' },
    { name: 'create-department', role: 'Admin', routePath: '/departments', trigger: 'Thêm phòng ban' },
  ] as const;

  const modalResults: unknown[] = [];
  await page.setViewportSize({ width: 1366, height: 768 });

  for (const spec of modalSpecs) {
    api.roles = [spec.role];
    await page.addInitScript((rec) => {
      localStorage.setItem('sd.session', rec);
      localStorage.setItem('sd.themeMode', 'light');
    }, storedSession());
    await page.goto(spec.routePath, { waitUntil: 'networkidle' });

    const btn = page.getByRole('button', { name: new RegExp(spec.trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first();
    await expect(btn, `Trigger visible for ${spec.name}`).toBeVisible();
    await btn.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog, `Dialog opens for ${spec.name}`).toBeVisible();
    await page.waitForFunction(() => {
      const wrap = document.querySelector('.ant-modal-wrap');
      return Boolean(wrap && document.activeElement && wrap.contains(document.activeElement));
    }, null, { timeout: 5_000 }).catch(() => {});
    const activeAfterOpen = await page.evaluate(() => {
      const el = document.activeElement;
      const wrap = document.querySelector('.ant-modal-wrap');
      return {
        tag: el?.tagName ?? null,
        role: el?.getAttribute('role') ?? null,
        insideModal: Boolean(wrap && el && wrap.contains(el)),
      };
    });

    await page.keyboard.press('Escape');
    await expect(dialog, `Dialog closes on Escape for ${spec.name}`).toBeHidden({ timeout: 5_000 });
    await page.waitForTimeout(150);

    const focusCheck = await btn.evaluate((el) => ({
      restored: document.activeElement === el,
      activeTag: document.activeElement?.tagName ?? null,
      activeText: document.activeElement?.textContent?.trim() ?? null,
    }));
    modalResults.push({ ...spec, activeAfterOpen, escapeClosed: true, ...focusCheck });
  }

  report.modalFocus = modalResults;
  saveSection(modalOutFile, 'modalFocus', modalResults);
  expect((modalResults as { restored: boolean }[]).every((m) => m.restored), 'All 6 modals must restore focus to trigger').toBe(true);
});

test('Keyboard logout at 360x800 and 390x844', async ({ page, api }) => {
  const logoutResults: unknown[] = [];
  api.roles = ['Requester'];

  for (const vp of [{ width: 360, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(vp);
    await page.addInitScript((rec) => {
      localStorage.setItem('sd.session', rec);
      localStorage.setItem('sd.themeMode', 'light');
    }, storedSession());
    await page.goto('/requester-dashboard/tickets', { waitUntil: 'networkidle' });

    const logoutBtn = page.getByRole('button', { name: 'Đăng xuất' });
    await expect(logoutBtn).toBeVisible();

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
      await page.waitForTimeout(400);
      finalUrl = page.url();
      const sessionAfter = await page.evaluate(() => localStorage.getItem('sd.session'));
      signedOut = sessionAfter === null;
    }

    logoutResults.push({
      viewport: `${vp.width}x${vp.height}`,
      tabsToLogout: tabs,
      focused,
      signedOut,
      finalUrl,
    });
  }

  report.logoutKeyboard = logoutResults;
  saveSection(logoutOutFile, 'logoutKeyboard', logoutResults);
  expect((logoutResults as { focused: boolean; signedOut: boolean }[]).every((r) => r.focused && r.signedOut)).toBe(true);
});

test('Users & Departments real browser interactions (no force click, dbWrites=0)', async ({ page, api }) => {
  test.setTimeout(120_000);
  api.roles = ['Admin'];
  await page.setViewportSize({ width: 1366, height: 768 });

  let adminGetCount = 0;
  let adminPhase: 1 | 2 | 3 = 1;
  let adminUser = {
    userId: '00000000-0000-0000-0000-000000000003',
    fullName: 'Agent One',
    email: 'agent.one@example.com',
    roles: ['Requester', 'Agent'] as string[],
    isActive: true,
    isLockedOut: true,
    version: 'v1',
  };
  let rolePutCalls = 0;
  let statusPutCalls = 0;
  let unlockPostCalls = 0;
  const departments: { id: string; code: string; name: string; description: string | null }[] = [];
  let deptPostCalls = 0;
  let deptPutCalls = 0;

  await page.route('**/api/admin/users**', async (route) => {
    adminGetCount++;
    if (adminPhase === 1) {
      return route.fulfill({ status: 500, json: { error: 'mock-admin-500' } });
    }
    if (adminPhase === 2) {
      // Incomplete data: missing version triggers invalid-response AppError
      return route.fulfill({
        status: 200,
        json: {
          items: [{ userId: adminUser.userId, fullName: adminUser.fullName, roles: adminUser.roles }],
          page: 1,
          pageSize: 20,
          totalCount: 1,
        },
      });
    }
    return route.fulfill({
      status: 200,
      json: { items: [adminUser], page: 1, pageSize: 20, totalCount: 1 },
    });
  });

  await page.route(`**/api/users/${adminUser.userId}/roles`, async (route) => {
    rolePutCalls++;
    adminUser = { ...adminUser, version: 'v2', roles: ['Requester', 'Agent', 'Admin'] };
    return route.fulfill({ status: 409, json: { error: 'version conflict' } });
  });

  await page.route(`**/api/users/${adminUser.userId}/status`, async (route) => {
    statusPutCalls++;
    const body = route.request().postDataJSON() as { isActive: boolean };
    adminUser = { ...adminUser, isActive: body.isActive };
    return route.fulfill({ status: 200, json: { message: body.isActive ? 'Kích hoạt tài khoản thành công.' : 'Đã khóa tài khoản.' } });
  });

  await page.route(`**/api/users/${adminUser.userId}/unlock`, async (route) => {
    unlockPostCalls++;
    adminUser = { ...adminUser, isLockedOut: false };
    return route.fulfill({ status: 200, json: { message: 'Mở khóa tài khoản thành công.' } });
  });

  await page.route('**/api/departments**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'GET') {
      return route.fulfill({ status: 200, json: departments });
    }
    if (req.method() === 'POST') {
      deptPostCalls++;
      const body = req.postDataJSON() as { code: string; name: string; description: string | null };
      if (deptPostCalls === 1) {
        return route.fulfill({ status: 409, json: { error: 'duplicate' } });
      }
      const created = { id: '00000000-0000-0000-0000-000000000701', ...body };
      departments.push(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (req.method() === 'PUT' && url.pathname.startsWith('/api/departments/')) {
      deptPutCalls++;
      const id = url.pathname.split('/').pop()!;
      const body = req.postDataJSON() as { name: string; description: string | null };
      const item = departments.find((d) => d.id === id);
      if (!item) return route.fulfill({ status: 404 });
      Object.assign(item, body);
      return route.fulfill({ status: 200, json: item });
    }
    return route.fulfill({ status: 501 });
  });

  await page.addInitScript((rec) => {
    localStorage.setItem('sd.session', rec);
    localStorage.setItem('sd.themeMode', 'light');
  }, storedSession());

  // 1. Admin Users retry guards
  await page.goto('/admin-panel', { waitUntil: 'networkidle' });
  const retryBtn = page.getByRole('button', { name: 'Thử lại' });
  await expect(retryBtn).toBeVisible();
  const initialRoleCount = await page.getByRole('button', { name: 'Phân quyền' }).count();
  expect(initialRoleCount).toBe(0);

  adminPhase = 2;
  await retryBtn.click();
  await expect(retryBtn).toBeVisible();
  const incompleteRoleCount = await page.getByRole('button', { name: 'Phân quyền' }).count();
  expect(incompleteRoleCount).toBe(0);

  adminPhase = 3;
  await retryBtn.click();
  const roleBtn = page.getByRole('button', { name: 'Phân quyền' });
  await expect(roleBtn).toBeVisible();
  await expect(roleBtn).toBeEnabled();

  // 2. Role conflict 409
  await roleBtn.click();
  await page.getByRole('checkbox', { name: /Quản trị viên \(Admin\)/ }).click();
  await page.getByRole('button', { name: 'Lưu vai trò' }).click();
  await expect(page.getByText(/Quyền đã thay đổi/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu vai trò' })).toBeDisabled();
  await page.getByRole('button', { name: 'Hủy' }).click();

  // 3. Unlock & Lock/Activate
  await page.getByRole('button', { name: 'Mở khóa' }).click();
  await expect(page.getByText('Mở khóa tài khoản thành công.')).toBeVisible();

  await page.getByRole('button', { name: 'Khóa' }).click();
  await page.getByPlaceholder('Nhập lý do khóa tài khoản...').fill('Kiểm thử S0');
  await page.getByRole('button', { name: 'Xác nhận khóa' }).click();
  await expect(page.getByText('Đã khóa', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Kích hoạt' }).click();
  await page.getByRole('button', { name: 'Xác nhận kích hoạt' }).click();
  await expect(page.getByText('Hoạt động', { exact: true })).toBeVisible();

  // 4. Departments 409 -> create -> edit
  await page.goto('/departments', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Thêm phòng ban' }).click();
  await page.getByLabel('Mã phòng ban').fill('IT');
  await page.getByLabel('Tên phòng ban').fill('Công nghệ thông tin');
  await page.getByRole('button', { name: 'Tạo phòng ban' }).click();
  await expect(page.getByText(/Mã phòng ban đã tồn tại/)).toBeVisible();

  await page.getByLabel('Mã phòng ban').fill('IT-S0');
  await page.getByRole('button', { name: 'Tạo phòng ban' }).click();
  await expect(page.getByText('IT-S0')).toBeVisible();

  await page.getByRole('button', { name: 'Sửa' }).click();
  await page.getByLabel('Tên phòng ban').fill('Công nghệ thông tin (Đã sửa)');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByText('Công nghệ thông tin (Đã sửa)')).toBeVisible();

  report.usersBrowser = {
    forceClicks: 0,
    dbWrites: 0,
    adminGetAttempts: adminGetCount,
    initialRoleActionCount: initialRoleCount,
    incompleteRoleActionCount: incompleteRoleCount,
    recoveredRoleActionEnabled: true,
    roleConflict409Calls: rolePutCalls,
    unlockCalls: unlockPostCalls,
    statusCalls: statusPutCalls,
    departmentPostCalls: deptPostCalls,
    departmentPutCalls: deptPutCalls,
    pass: true,
  };
  saveSection(usersOutFile, 'usersBrowser', report.usersBrowser);
});
