import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../..');
const shotDir = path.join(__dirname, 'after');
fs.mkdirSync(shotDir, { recursive: true });

const PORT = 4181;
const BASE = `http://127.0.0.1:${PORT}`;
const TICKET_ID = '10000000-0000-0000-0000-000000000001';
const USER_ID = '00000000-0000-0000-0000-000000000001';
const AGENT_ID = '00000000-0000-0000-0000-000000000005';
const TEAM_NET = '30000000-0000-0000-0000-000000000001';
const TEAM_SEC = '30000000-0000-0000-0000-000000000002';
const DEPT_FIN = '50000000-0000-0000-0000-000000000001';

const fakeToken = `web-${'a'.repeat(32)}.${'A'.repeat(64)}`;
const storedSession = JSON.stringify({ v: 1, id: 'a'.repeat(32), token: fakeToken, refreshToken: null });

const baseTicket = {
  id: TICKET_ID,
  ticketNumber: 'IT-2026-0001',
  title: 'Không kết nối được VPN nội bộ từ mạng gia đình',
  description: 'Từ 08:30 sáng nay khi đăng nhập Cisco AnyConnect vào hệ thống nội bộ thì báo lỗi xác thực 809.\nĐã thử khởi động lại modem và đổi DNS nhưng vẫn không kết nối được.',
  categoryId: 'NET',
  status: 2,
  createdAt: '2026-10-19T08:00:00Z',
  requesterDepartmentId: DEPT_FIN,
  supportTeamId: TEAM_NET,
  requesterId: '00000000-0000-0000-0000-000000000009',
  assignedToId: AGENT_ID,
  revision: 7,
  priority: 'P1',
  sla: {
    isApplicable: true,
    evaluatedAt: '2026-10-19T09:15:00Z',
    overallStatus: 'AtRisk',
    firstResponse: {
      targetMinutes: 60,
      elapsedMinutes: 45,
      remainingMinutes: 15,
      deadline: '2026-10-19T09:30:00Z',
      isBreached: false,
      state: 'CompletedAchieved',
    },
    resolution: {
      targetMinutes: 240,
      elapsedMinutes: 205,
      remainingMinutes: 35,
      deadline: '2026-10-19T12:00:00Z',
      isBreached: false,
      state: 'RunningAtRisk',
    },
  },
  allowedActions: {
    claim: false,
    resolve: true,
    pend: true,
    resume: false,
    assign: true,
    unassign: true,
    transfer: true,
    update: false,
    reopen: false,
    close: false,
    cancel: false,
  },
};

const sampleTimeline = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    ticketId: TICKET_ID,
    authorId: '00000000-0000-0000-0000-000000000009',
    authorName: 'Lê Minh Anh',
    authorRole: 'Requester',
    content: 'Em đã thử dùng hotspot điện thoại nhưng vẫn gặp cùng mã lỗi 809 khi xác thực.',
    isInternal: false,
    createdAt: '2026-10-19T08:12:00Z',
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    ticketId: TICKET_ID,
    authorId: AGENT_ID,
    authorName: 'Trần Thị Bình',
    authorRole: 'Agent',
    content: 'Kiểm tra log gateway VPN: tài khoản chưa được đồng bộ chứng chỉ sau đợt nâng cấp CA cuối tuần.',
    isInternal: true,
    createdAt: '2026-10-19T08:40:00Z',
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    ticketId: TICKET_ID,
    authorId: AGENT_ID,
    authorName: 'Trần Thị Bình',
    authorRole: 'Agent',
    content: 'Đội Mạng đang cấp lại chứng chỉ VPN cho tài khoản của bạn. Dự kiến phản hồi trong ít phút.',
    isInternal: false,
    createdAt: '2026-10-19T08:46:00Z',
  },
];

const sampleAttachments = [
  {
    id: '30000000-0000-0000-0000-000000000011',
    ticketId: TICKET_ID,
    fileName: 'vpn-error-809-screenshot.png',
    fileSizeBytes: 248320,
    contentType: 'image/png',
    storageKey: `tickets/${TICKET_ID}/attachments/1`,
    uploadedBy: '00000000-0000-0000-0000-000000000009',
    createdAt: '2026-10-19T08:02:00Z',
  },
  {
    id: '30000000-0000-0000-0000-000000000012',
    ticketId: TICKET_ID,
    fileName: 'anyconnect-diagnostic-log.txt',
    fileSizeBytes: 18432,
    contentType: 'text/plain',
    storageKey: `tickets/${TICKET_ID}/attachments/2`,
    uploadedBy: AGENT_ID,
    createdAt: '2026-10-19T08:35:00Z',
  },
];

const sampleTriage = {
  outcome: 0,
  suggestedCategory: 1,
  suggestedImpact: 1,
  suggestedUrgency: 2,
  categoryScore: 0.91,
  impactScore: 0.68,
  urgencyScore: 0.84,
  categoryConfidence: 2,
  impactConfidence: 1,
  urgencyConfidence: 2,
  requiresManualTriage: false,
  failureReason: null,
  validationErrors: [],
  analysisId: '00000000-0000-0000-0000-0000000000c1',
  analyzedTicketRevision: 6,
  isStale: true,
  decisionStatus: 'Pending',
};

const supportTeams = [
  { id: TEAM_NET, code: 'NET', name: 'Mạng & Hạ tầng', isTriageQueue: false, isActive: true, members: [] },
  { id: TEAM_SEC, code: 'SEC', name: 'An toàn thông tin', isTriageQueue: false, isActive: true, members: [] },
];

const departments = [
  { id: DEPT_FIN, code: 'FIN', name: 'Phòng Kế toán' },
];

const agents = [
  { userId: AGENT_ID, fullName: 'Trần Thị Bình' },
  { userId: '00000000-0000-0000-0000-000000000006', fullName: 'Phạm Quốc Huy' },
];

async function startServer() {
  const proc = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Preview server timeout')), 15_000);
    proc.stdout.on('data', (chunk) => {
      if (String(chunk).includes(String(PORT))) {
        clearTimeout(timer);
        resolve();
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Preview server exited with ${code}`));
    });
  });
  return proc;
}

async function setupRoutes(page, opts = {}) {
  const {
    roles = ['Agent'],
    ticket = baseTicket,
    timeline = sampleTimeline,
    attachments = sampleAttachments,
    triage = sampleTriage,
    triageStatus = 200,
    ticketStatus = 200,
    delayTicketMs = 0,
  } = opts;

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname}`;
    if (key === 'GET /api/auth/me') {
      return route.fulfill({ json: { userId: USER_ID, fullName: 'Nguyễn Văn An', email: 'an@company.local', roles } });
    }
    if (key === 'GET /api/users') {
      return route.fulfill({ json: url.searchParams.get('role') === 'Agent' ? agents : [] });
    }
    if (key === 'GET /api/support-teams') return route.fulfill({ json: supportTeams });
    if (key === 'GET /api/departments') return route.fulfill({ json: departments });
    if (key === `GET /api/tickets/${TICKET_ID}`) {
      if (delayTicketMs > 0) await new Promise((r) => setTimeout(r, delayTicketMs));
      if (ticketStatus !== 200) return route.fulfill({ status: ticketStatus, json: { error: 'not found' } });
      return route.fulfill({ json: ticket });
    }
    if (key === `GET /api/tickets/${TICKET_ID}/timeline`) {
      return route.fulfill({ json: timeline });
    }
    if (key === `GET /api/tickets/${TICKET_ID}/attachments`) {
      return route.fulfill({ json: attachments });
    }
    if (key === `GET /api/tickets/${TICKET_ID}/triage`) {
      if (triageStatus !== 200) return route.fulfill({ status: triageStatus, json: { error: 'disabled' } });
      return route.fulfill({ json: triage });
    }
    return route.fulfill({ status: 404, json: { error: `Unmocked ${key}` } });
  });
}

async function measurePage(page) {
  return page.evaluate(() => {
    function parseRgba(str) {
      if (!str) return null;
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    }
    function blend(fg, bg) {
      const a = fg.a + bg.a * (1 - fg.a);
      if (a === 0) return { r: 255, g: 255, b: 255, a: 0 };
      return {
        r: Math.round((fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a),
        g: Math.round((fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a),
        b: Math.round((fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a),
        a,
      };
    }
    function lum({ r, g, b }) {
      const f = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function ratio(fg, bg) {
      const l1 = lum(fg);
      const l2 = lum(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function effectiveBg(el) {
      const layers = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        const c = parseRgba(cs.backgroundColor);
        if (c && c.a > 0) layers.push(c);
        // Handle simple linear-gradient washes by sampling their stop colors
        const bgImg = cs.backgroundImage;
        if (bgImg && bgImg.includes('gradient')) {
          const matches = [...bgImg.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)];
          if (matches.length > 0) {
            const first = matches[0];
            layers.push({ r: +first[1], g: +first[2], b: +first[3], a: first[4] === undefined ? 1 : +first[4] });
          }
        }
        cur = cur.parentElement;
      }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
      return bg;
    }

    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    const root = document.querySelector('.tk-workspace') || document.body;
    const failures = [];
    let minRatio = 99;
    let checked = 0;

    const nodes = root.querySelectorAll('h1,h2,h3,p,span,a,button,dt,dd,strong,.ant-alert-message,.ant-alert-description,.ant-card-head-title,.status-tag');
    for (const el of nodes) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!directText) continue;
      if (el.closest('button:disabled, .ant-btn-disabled, [aria-disabled="true"]')) continue;
      const fgRaw = parseRgba(style.color);
      if (!fgRaw || fgRaw.a === 0) continue;
      const bg = effectiveBg(el);
      const fg = blend(fgRaw, bg);
      const r = ratio(fg, bg);
      checked++;
      if (r < minRatio) minRatio = r;
      const fsPx = parseFloat(style.fontSize);
      const bold = parseInt(style.fontWeight, 10) >= 700;
      const threshold = fsPx >= 24 || (fsPx >= 18.66 && bold) ? 3.0 : 4.5;
      if (r < threshold) {
        failures.push({
          text: el.textContent.trim().slice(0, 40),
          ratio: Number(r.toFixed(2)),
          threshold,
          color: style.color,
          bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
        });
      }
    }

    const alertEl = document.querySelector('.tk-ai-review-card .tk-ws-alert');
    const alertMsg = alertEl ? alertEl.querySelector('.ant-alert-message') : null;
    const alertBtn = alertEl ? alertEl.querySelector('.ant-alert-action button') : null;
    const alertCheck = alertEl && alertMsg && alertBtn ? {
      alertWidth: Math.round(alertEl.getBoundingClientRect().width),
      msgWidth: Math.round(alertMsg.getBoundingClientRect().width),
      msgHeight: Math.round(alertMsg.getBoundingClientRect().height),
      btnTop: Math.round(alertBtn.getBoundingClientRect().top),
      msgBottom: Math.round(alertMsg.getBoundingClientRect().bottom),
      wrappedBelow: alertBtn.getBoundingClientRect().top >= alertMsg.getBoundingClientRect().bottom - 2,
    } : null;

    function surfaceInfo(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      const s = getComputedStyle(el);
      return {
        borderRadius: s.borderRadius,
        borderTopWidth: s.borderTopWidth,
        boxShadow: s.boxShadow === 'none' ? 'none' : 'present',
      };
    }

    const surfaceTokens = {
      header: surfaceInfo('.tk-ws-header-card'),
      command: surfaceInfo('.tk-ws-command-band .ant-card'),
      timeline: surfaceInfo('.tk-ws-timeline-band .ant-card'),
      message: surfaceInfo('.tk-ws-timeline-band .msg-card'),
      composer: surfaceInfo('.tk-ws-composer-band .ant-card'),
      attachments: surfaceInfo('.tk-ws-attachments-band .ant-card'),
      attachmentRow: surfaceInfo('.tk-ws-attachments-band .ant-card-body > .ant-space > .ant-space-item > div'),
      aiReview: surfaceInfo('.tk-ai-review-card'),
      aiDecision: surfaceInfo('.tk-ai-decision-card'),
      rag: surfaceInfo('.tk-ai-rag-card'),
      meta: surfaceInfo('.tk-ws-meta-card'),
      sla: surfaceInfo('.tk-ws-sla-card'),
      slaClock: surfaceInfo('.tk-sla-clock'),
      assignment: surfaceInfo('.tk-ws-assignment-card'),
      teamTag: surfaceInfo('.tk-ws-team-tag'),
    };

    return {
      overflow,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      theme: document.documentElement.getAttribute('data-theme'),
      checked,
      minRatio: Number(minRatio.toFixed(2)),
      contrastFailures: failures,
      alertCheck,
      surfaceTokens,
    };
  });
}

async function openWorkspace(browser, { width, height, colorScheme, opts = {}, reducedMotion = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme,
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  await page.addInitScript(({ record, scheme }) => {
    localStorage.setItem('sd.session', record);
    if (scheme) localStorage.setItem('supportflow.theme', scheme);
  }, { record: storedSession, scheme: colorScheme });
  await setupRoutes(page, opts);
  return { context, page, consoleErrors, pageErrors };
}

async function main() {
  const server = await startServer();
  const browser = await chromium.launch();
  const report = { node: process.version, date: new Date().toISOString(), matrix: [], states: {} };

  try {
    const matrix = [
      { name: 'desktop-1440-light', width: 1440, height: 900, scheme: 'light', shot: true },
      { name: 'desktop-1440-dark', width: 1440, height: 900, scheme: 'dark', shot: true },
      { name: 'desktop-1366-light', width: 1366, height: 768, scheme: 'light', shot: true },
      { name: 'desktop-1366-dark', width: 1366, height: 768, scheme: 'dark', shot: true },
      { name: 'desktop-1920-light', width: 1920, height: 1080, scheme: 'light', shot: false },
      { name: 'desktop-1280-light', width: 1280, height: 800, scheme: 'light', shot: false },
      { name: 'tablet-1024-light', width: 1024, height: 768, scheme: 'light', shot: false },
      { name: 'tablet-768-light', width: 768, height: 1024, scheme: 'light', shot: true },
      { name: 'mobile-390-light', width: 390, height: 844, scheme: 'light', shot: true },
      { name: 'mobile-390-dark', width: 390, height: 844, scheme: 'dark', shot: true },
      { name: 'mobile-360-light', width: 360, height: 780, scheme: 'light', shot: true },
    ];

    for (const item of matrix) {
      const { context, page, consoleErrors, pageErrors } = await openWorkspace(browser, {
        width: item.width, height: item.height, colorScheme: item.scheme,
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.getByRole('heading', { name: baseTicket.title }).waitFor();
      await page.getByText('Gợi ý AI').waitFor();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(180);

      const m = await measurePage(page);
      report.matrix.push({ name: item.name, ...m, consoleErrors, pageErrors });

      if (item.shot) {
        await page.screenshot({ path: path.join(shotDir, `${item.name}.png`), fullPage: true });
      }
      if (['desktop-1366-light', 'desktop-1366-dark', 'mobile-390-light'].includes(item.name)) {
        const aiCard = page.locator('.tk-ai-review-card');
        await aiCard.scrollIntoViewIfNeeded();
        await aiCard.screenshot({ path: path.join(shotDir, `ai-stale-${item.name}.png`) });
      }
      await context.close();
    }

    // Loading state
    {
      const { context, page } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'light', opts: { delayTicketMs: 5000 },
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.waitForSelector('.ant-spin, [aria-busy="true"], .page-loader', { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(250);
      const hasLoader = await page.evaluate(() => Boolean(document.querySelector('.ant-spin, [aria-busy="true"], .page-loader')));
      await page.screenshot({ path: path.join(shotDir, 'state-loading-1366-light.png') });
      report.states.loading = { hasLoader };
      await context.close();
    }

    // Empty state
    {
      const { context, page, consoleErrors } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'light',
        opts: { timeline: [], attachments: [], triageStatus: 501 },
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.getByText('Chưa có trao đổi nào cho ticket này.').waitFor();
      await page.getByText('Chưa có tệp đính kèm nào').waitFor();
      const m = await measurePage(page);
      await page.screenshot({ path: path.join(shotDir, 'state-empty-1366-light.png'), fullPage: true });
      report.states.empty = { overflow: m.overflow, contrastFailures: m.contrastFailures, consoleErrors };
      await context.close();
    }

    // Error state 403
    {
      const { context, page } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'light',
        opts: { ticketStatus: 403 },
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.getByText('Không tìm thấy ticket').waitFor();
      const sessionStillThere = await page.evaluate(() => Boolean(localStorage.getItem('sd.session')));
      await page.screenshot({ path: path.join(shotDir, 'state-error-403-1366-light.png') });
      report.states.error403 = { visible: true, sessionPreserved: sessionStillThere };
      await context.close();
    }

    // Requester RBAC block
    {
      const { context, page } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'light',
        opts: { roles: ['Requester'] },
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.waitForURL('**/403');
      await page.screenshot({ path: path.join(shotDir, 'state-role-requester-403.png') });
      report.states.roleRequesterBlocked = { url: page.url() };
      await context.close();
    }

    // Modals, Internal Note, Keyboard Focus
    {
      const { context, page } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'light',
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.getByRole('heading', { name: baseTicket.title }).waitFor();

      await page.getByRole('button', { name: 'Ghi chú nội bộ' }).click();
      await page.getByRole('button', { name: 'Lưu ghi chú nội bộ' }).waitFor();
      const composer = page.locator('.tk-ws-composer-band');
      await composer.scrollIntoViewIfNeeded();
      await composer.screenshot({ path: path.join(shotDir, 'state-internal-note-1366-light.png') });

      const resolveBtn = page.getByRole('button', { name: 'Giải quyết' });
      await resolveBtn.scrollIntoViewIfNeeded();
      await page.locator('.tk-ws-back-link').focus();
      await page.keyboard.press('Tab');
      const focusStyle = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return null;
        const s = getComputedStyle(el);
        return {
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 30),
          outlineWidth: s.outlineWidth,
          outlineStyle: s.outlineStyle,
          outlineColor: s.outlineColor,
          outlineOffset: s.outlineOffset,
        };
      });
      await page.screenshot({ path: path.join(shotDir, 'state-focus-1366-light.png') });

      await resolveBtn.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(shotDir, 'modal-resolve-1366-light.png') });
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });

      await page.getByRole('button', { name: /Điều phối \/ Chuyển đội/ }).click();
      await page.getByRole('dialog').waitFor();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(shotDir, 'modal-transfer-1366-light.png') });
      await page.keyboard.press('Escape');

      report.states.focus = focusStyle;
      report.states.internalNoteTab = true;
      report.states.modals = { resolveOpenedAndEscaped: true, transferOpenedAndEscaped: true };
      await context.close();
    }

    // Dark modal + internal note
    {
      const { context, page } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'dark',
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.getByRole('heading', { name: baseTicket.title }).waitFor();
      await page.getByRole('button', { name: 'Ghi chú nội bộ' }).click();
      await page.locator('.tk-ws-composer-band').scrollIntoViewIfNeeded();
      await page.locator('.tk-ws-composer-band').screenshot({ path: path.join(shotDir, 'state-internal-note-1366-dark.png') });
      await page.getByRole('button', { name: 'Giải quyết' }).click();
      await page.getByRole('dialog').waitFor();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(shotDir, 'modal-resolve-1366-dark.png') });
      await context.close();
    }

    // Reduced Motion check
    {
      const { context, page } = await openWorkspace(browser, {
        width: 1366, height: 768, colorScheme: 'light', reducedMotion: true,
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`);
      await page.getByRole('heading', { name: baseTicket.title }).waitFor();
      const rm = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const link = document.querySelector('.tk-ws-back-link');
        const btn = document.querySelector('.tk-ws-command-band .ant-btn');
        const ls = link ? getComputedStyle(link) : null;
        const bs = btn ? getComputedStyle(btn) : null;
        return {
          motionFast: root.getPropertyValue('--motion-fast').trim(),
          motionBase: root.getPropertyValue('--motion-base').trim(),
          linkTransitionDuration: ls?.transitionDuration ?? null,
          btnTransitionDuration: bs?.transitionDuration ?? null,
          linkAnimationName: ls?.animationName ?? null,
        };
      });
      report.states.reducedMotion = rm;
      await context.close();
    }

    fs.writeFileSync(path.join(__dirname, 'measurements.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({
      matrixCount: report.matrix.length,
      overflows: report.matrix.filter((x) => x.overflow).map((x) => x.name),
      contrastFailScenarios: report.matrix.filter((x) => x.contrastFailures.length > 0).map((x) => ({ name: x.name, fails: x.contrastFailures })),
      consoleErrors: report.matrix.filter((x) => x.consoleErrors.length > 0).map((x) => ({ name: x.name, errors: x.consoleErrors })),
      alertChecks: report.matrix.filter((x) => ['desktop-1366-light', 'desktop-1440-light', 'mobile-390-light', 'mobile-360-light'].includes(x.name)).map((x) => ({ name: x.name, ...x.alertCheck })),
      surfaceTokensDesktop: report.matrix.find((x) => x.name === 'desktop-1440-light')?.surfaceTokens,
      states: report.states,
    }, null, 2));
  } finally {
    await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
