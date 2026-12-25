import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const modeArg = process.argv.find((a) => a.startsWith('--mode='));
const mode = modeArg ? modeArg.split('=')[1] : 'after';
const outDirArg = process.argv.find((a) => a.startsWith('--outDir='));
const outDir = outDirArg ? outDirArg.split('=')[1] : 'dist';
const shotDir = path.join(__dirname, mode);
fs.mkdirSync(shotDir, { recursive: true });

const PORT = 4183;
const BASE = `http://127.0.0.1:${PORT}`;
const TICKET_ID = '10000000-0000-0000-0000-000000000001';
const TICKET_ID_2 = '10000000-0000-0000-0000-000000000002';
const TICKET_ID_3 = '10000000-0000-0000-0000-000000000003';
const USER_ID = '00000000-0000-0000-0000-000000000001';
const AGENT_ID = '00000000-0000-0000-0000-000000000005';
const ADMIN_ID = '00000000-0000-0000-0000-000000000007';
const TEAM_NET = '30000000-0000-0000-0000-000000000001';
const TEAM_SEC = '30000000-0000-0000-0000-000000000002';
const DEPT_FIN = '50000000-0000-0000-0000-000000000001';

const fakeToken = `web-${'a'.repeat(32)}.${'A'.repeat(64)}`;
const storedSession = JSON.stringify({ v: 1, id: 'a'.repeat(32), token: fakeToken, refreshToken: null });

const sampleTickets = [
  {
    id: TICKET_ID,
    ticketNumber: 'IT-2026-0001',
    title: 'Không kết nối được VPN nội bộ từ mạng gia đình',
    description: 'Từ 08:30 sáng nay khi đăng nhập Cisco AnyConnect vào hệ thống nội bộ thì báo lỗi xác thực 809.\nĐã thử khởi động lại modem và đổi DNS nhưng vẫn không kết nối được.',
    categoryId: 'NET',
    status: 2,
    createdAt: '2026-10-19T08:00:00Z',
    requesterDepartmentId: DEPT_FIN,
    supportTeamId: TEAM_NET,
    requesterId: USER_ID,
    assignedToId: AGENT_ID,
    revision: 4,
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
      resolve: false,
      pend: false,
      resume: false,
      assign: false,
      unassign: false,
      transfer: false,
      update: true,
      reopen: false,
      close: false,
      cancel: true,
    },
  },
  {
    id: TICKET_ID_2,
    ticketNumber: 'IT-2026-0002',
    title: 'Yêu cầu cấp quyền truy cập thư mục báo cáo quý IV',
    description: 'Kính nhờ đội IT cấp quyền đọc cho tài khoản phòng Kế toán.',
    categoryId: 'ACC',
    status: 0,
    createdAt: '2026-10-19T09:10:00Z',
    requesterDepartmentId: DEPT_FIN,
    supportTeamId: TEAM_SEC,
    requesterId: USER_ID,
    assignedToId: null,
    revision: 1,
    priority: 'P2',
    sla: {
      isApplicable: true,
      evaluatedAt: '2026-10-19T09:15:00Z',
      overallStatus: 'Breached',
      firstResponse: {
        targetMinutes: 30,
        elapsedMinutes: 55,
        remainingMinutes: -25,
        deadline: '2026-10-19T09:40:00Z',
        isBreached: true,
        state: 'RunningBreached',
      },
      resolution: {
        targetMinutes: 480,
        elapsedMinutes: 55,
        remainingMinutes: 425,
        deadline: '2026-10-19T17:10:00Z',
        isBreached: false,
        state: 'RunningOnTrack',
      },
    },
    allowedActions: {
      claim: true,
      resolve: false,
      pend: false,
      resume: false,
      assign: true,
      unassign: false,
      transfer: true,
      update: true,
      reopen: false,
      close: false,
      cancel: true,
    },
  },
  {
    id: TICKET_ID_3,
    ticketNumber: 'IT-2026-0003',
    title: 'Màn hình phụ bị nhấp nháy sau khi cập nhật driver',
    description: 'Màn hình Dell U2723QE kết nối qua USB-C chập chờn mỗi 10 phút.',
    categoryId: 'HW',
    status: 5,
    createdAt: '2026-10-18T14:20:00Z',
    requesterDepartmentId: DEPT_FIN,
    supportTeamId: TEAM_NET,
    requesterId: USER_ID,
    assignedToId: AGENT_ID,
    revision: 6,
    priority: 'P3',
    sla: {
      isApplicable: true,
      evaluatedAt: '2026-10-19T09:15:00Z',
      overallStatus: 'Achieved',
      firstResponse: {
        targetMinutes: 120,
        elapsedMinutes: 25,
        remainingMinutes: 95,
        deadline: '2026-10-18T16:20:00Z',
        isBreached: false,
        state: 'CompletedAchieved',
      },
      resolution: {
        targetMinutes: 1440,
        elapsedMinutes: 300,
        remainingMinutes: 1140,
        deadline: '2026-10-19T14:20:00Z',
        isBreached: false,
        state: 'CompletedAchieved',
      },
    },
    allowedActions: {
      claim: false,
      resolve: false,
      pend: false,
      resume: false,
      assign: false,
      unassign: false,
      transfer: false,
      update: false,
      reopen: true,
      close: true,
      cancel: false,
    },
  },
];

const sampleTimeline = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    ticketId: TICKET_ID,
    authorId: USER_ID,
    authorName: 'Nguyễn Văn An',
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
    content: 'Kiểm tra log gateway VPN (nội bộ): cần đồng bộ lại chứng chỉ CA.',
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
    uploadedBy: USER_ID,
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

const draftTriageSuccess = {
  outcome: 0,
  suggestedCategory: 'NET',
  categoryConfidence: 'High',
  requiresManualTriage: false,
};

const draftTriageLow = {
  outcome: 0,
  suggestedCategory: 'SEC',
  categoryConfidence: 'Low',
  requiresManualTriage: true,
};

const draftTriageUnavailable = {
  outcome: 1,
  suggestedCategory: null,
  categoryConfidence: null,
  requiresManualTriage: false,
};

const workspaceTriage = {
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
  analyzedTicketRevision: 3,
  isStale: true,
  decisionStatus: 'Pending',
};

const supportTeams = [
  { id: TEAM_NET, code: 'NET', name: 'Mạng & Hạ tầng', isTriageQueue: false, isActive: true, members: [] },
  { id: TEAM_SEC, code: 'SEC', name: 'An toàn thông tin', isTriageQueue: false, isActive: true, members: [] },
];

const departments = [{ id: DEPT_FIN, code: 'FIN', name: 'Phòng Kế toán' }];
const agents = [
  { userId: AGENT_ID, fullName: 'Trần Thị Bình' },
  { userId: '00000000-0000-0000-0000-000000000006', fullName: 'Phạm Quốc Huy' },
];
const knowledgeArticles = {
  items: [
    {
      id: '40000000-0000-0000-0000-000000000001',
      title: 'Hướng dẫn khắc phục lỗi VPN 809 trên Windows',
      summary: 'Các bước kiểm tra tường lửa, chứng chỉ CA và làm mới kết nối Cisco AnyConnect.',
      categoryId: 'NET',
      status: 'Published',
      publishedAt: '2026-10-15T08:00:00Z',
      tags: ['VPN', 'Mạng'],
    },
  ],
  page: 1,
  pageSize: 5,
  totalCount: 1,
};

async function startServer() {
  const proc = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--outDir', outDir, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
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
    roles = ['Requester'],
    tickets = sampleTickets,
    ticketsStatus = 200,
    queueStatus = 200,
    ticketStatus = 200,
    ticketOverride = null,
    delayMs = 0,
    draftTriage = draftTriageSuccess,
    draftTriageStatus = 200,
    triage = workspaceTriage,
    triageStatus = 200,
    attachments = sampleAttachments,
    timeline = sampleTimeline,
  } = opts;

  const userId = roles.includes('Admin') ? ADMIN_ID : roles.includes('Agent') ? AGENT_ID : USER_ID;
  const fullName = roles.includes('Admin') ? 'Lê Hoàng Minh' : roles.includes('Agent') ? 'Trần Thị Bình' : 'Nguyễn Văn An';

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname}`;
    if (key === 'GET /api/auth/me') {
      return route.fulfill({ json: { userId, fullName, email: 'user@company.local', roles } });
    }
    if (key === 'GET /api/users') {
      return route.fulfill({ json: url.searchParams.get('role') === 'Agent' ? agents : [] });
    }
    if (key === 'GET /api/support-teams') return route.fulfill({ json: supportTeams });
    if (key === 'GET /api/departments') return route.fulfill({ json: departments });
    if (key === 'GET /api/knowledge/articles/published' || key === 'GET /api/knowledge/published' || key.startsWith('GET /api/knowledge/')) {
      return route.fulfill({ json: knowledgeArticles });
    }
    if (key === 'GET /api/tickets/me') {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      if (ticketsStatus !== 200) return route.fulfill({ status: ticketsStatus, json: { error: 'error' } });
      return route.fulfill({ json: { items: tickets, page: 1, pageSize: 10, totalCount: tickets.length } });
    }
    if (key === 'GET /api/tickets/queue') {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      if (queueStatus !== 200) return route.fulfill({ status: queueStatus, json: { error: 'error' } });
      return route.fulfill({ json: { items: tickets, page: 1, pageSize: 20, totalCount: tickets.length } });
    }
    if (key === `GET /api/tickets/${TICKET_ID}`) {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      if (ticketStatus !== 200) return route.fulfill({ status: ticketStatus, json: { error: 'error' } });
      return route.fulfill({ json: ticketOverride ?? sampleTickets[0] });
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
    if (key === 'POST /api/ai/classify-draft') {
      if (draftTriageStatus !== 200) return route.fulfill({ status: draftTriageStatus, json: { error: 'ai unavailable' } });
      return route.fulfill({ json: draftTriage });
    }
    return route.fulfill({ status: 404, json: { error: `Unmocked ${key}` } });
  });
}

async function openContext(browser, { width, height, colorScheme, opts = {}, reducedMotion = false }) {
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
    const root = document.querySelector('.tk-page, .tk-workspace') || document.querySelector('main') || document.body;
    const failures = [];
    let minRatio = 99;
    let checked = 0;

    const nodes = root.querySelectorAll('h1,h2,h3,h4,p,span,a,button,dt,dd,th,td,label,strong,.ant-alert-message,.ant-alert-description,.ant-card-head-title,.status-tag');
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

    return {
      overflow,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      theme: document.documentElement.getAttribute('data-theme'),
      checked,
      minRatio: minRatio === 99 ? null : Number(minRatio.toFixed(2)),
      contrastFailures: failures,
    };
  });
}

async function waitStable(page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
}

async function main() {
  const server = await startServer();
  const browser = await chromium.launch();
  const report = { mode, node: process.version, date: new Date().toISOString(), checks: [], states: {} };

  const screens = [
    { key: 'dashboard', path: '/', roles: ['Requester'], waitSel: 'text=Yêu cầu gần đây' },
    { key: 'ticket-list', path: '/requester-dashboard/tickets', roles: ['Requester'], waitSel: 'text=Yêu cầu hỗ trợ của tôi' },
    { key: 'create-ticket', path: '/tickets/new', roles: ['Requester'], waitSel: 'text=Tạo yêu cầu' },
    { key: 'ticket-detail', path: `/requester-dashboard/tickets/${TICKET_ID}`, roles: ['Requester'], waitSel: 'text=IT-2026-0001' },
    { key: 'agent-queue', path: '/agent-workspace', roles: ['Agent'], waitSel: 'text=Hàng đợi xử lý' },
  ];

  const matrix = [
    { label: '1440-light', width: 1440, height: 900, scheme: 'light', shot: true },
    { label: '1440-dark', width: 1440, height: 900, scheme: 'dark', shot: true },
    { label: '1366-light', width: 1366, height: 768, scheme: 'light', shot: false },
    { label: '1366-dark', width: 1366, height: 768, scheme: 'dark', shot: false },
    { label: '768-light', width: 768, height: 1024, scheme: 'light', shot: false },
    { label: '390-light', width: 390, height: 844, scheme: 'light', shot: true },
    { label: '390-dark', width: 390, height: 844, scheme: 'dark', shot: true },
    { label: '360-light', width: 360, height: 780, scheme: 'light', shot: false },
  ];

  try {
    for (const s of screens) {
      for (const m of matrix) {
        const { context, page, consoleErrors, pageErrors } = await openContext(browser, {
          width: m.width,
          height: m.height,
          colorScheme: m.scheme,
          opts: { roles: s.roles },
        });
        await page.goto(`${BASE}${s.path}`, { waitUntil: 'domcontentloaded' });
        await page.locator(s.waitSel).first().waitFor({ timeout: 15_000 });
        await waitStable(page);
        if (s.key === 'create-ticket' && m.shot) {
          // Trigger AI draft triage suggestion by filling title + description
          await page.getByPlaceholder('Mô tả tóm tắt sự cố').fill('Không kết nối được VPN Cisco AnyConnect lỗi 809');
          await page.getByPlaceholder('Mô tả cụ thể triệu chứng, thời điểm xảy ra và các bước đã thử...').fill('Từ 8h30 sáng nay không vào được mạng nội bộ dù đã thử hotspot điện thoại.');
          await page.waitForTimeout(1000);
          await waitStable(page);
        }
        const metrics = await measurePage(page);
        if (m.shot) {
          await page.screenshot({ path: path.join(shotDir, `${s.key}-${m.label}.png`), fullPage: true });
        }
        report.checks.push({
          screen: s.key,
          viewport: m.label,
          ...metrics,
          consoleErrors,
          pageErrors,
        });
        await context.close();
      }
    }

    // Extra states (after + key before checks)
    // 1. Admin queue
    {
      const { context, page, consoleErrors, pageErrors } = await openContext(browser, {
        width: 1440,
        height: 900,
        colorScheme: 'light',
        opts: { roles: ['Admin'] },
      });
      await page.goto(`${BASE}/agent-workspace`, { waitUntil: 'domcontentloaded' });
      await page.locator('text=Hàng đợi xử lý').first().waitFor({ timeout: 15_000 });
      await waitStable(page);
      const metrics = await measurePage(page);
      await page.screenshot({ path: path.join(shotDir, 'state-admin-queue-light.png'), fullPage: true });
      report.states.adminQueue = { ...metrics, consoleErrors, pageErrors };
      await context.close();
    }

    // 2. Requester blocked from /agent-workspace -> /403
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Requester'] },
      });
      await page.goto(`${BASE}/agent-workspace`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      report.states.requesterBlockedQueue = { url: page.url(), ok: page.url().includes('/403') };
      await page.screenshot({ path: path.join(shotDir, 'state-role-requester-403.png') });
      await context.close();
    }

    // 3. Loading state (Agent Queue)
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Agent'], delayMs: 4000 },
      });
      await page.goto(`${BASE}/agent-workspace`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(shotDir, 'state-queue-loading.png') });
      report.states.queueLoading = { spinnerVisible: await page.locator('.ant-spin').count() > 0 };
      await context.close();
    }

    // 4. Error state (500 on Ticket List)
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Requester'], ticketsStatus: 500 },
      });
      await page.goto(`${BASE}/requester-dashboard/tickets`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(shotDir, 'state-list-error-500.png'), fullPage: true });
      const hasSession = await page.evaluate(() => !!localStorage.getItem('sd.session'));
      report.states.listError500 = { hasSession, metrics: await measurePage(page) };
      await context.close();
    }

    // 5. Error 403/404 on Ticket Detail (keeps session!)
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Requester'], ticketStatus: 403 },
      });
      await page.goto(`${BASE}/requester-dashboard/tickets/${TICKET_ID}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(shotDir, 'state-detail-403.png'), fullPage: true });
      const hasSession = await page.evaluate(() => !!localStorage.getItem('sd.session'));
      const text = await page.locator('body').innerText();
      report.states.detail403 = { hasSession, hasNotFoundCopy: text.includes('Không tìm thấy ticket') };
      await context.close();
    }

    // 6. Empty state (Dashboard)
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Requester'], tickets: [] },
      });
      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
      await page.locator('text=Bạn chưa có yêu cầu nào.').first().waitFor({ timeout: 10_000 });
      await waitStable(page);
      await page.screenshot({ path: path.join(shotDir, 'state-dashboard-empty.png'), fullPage: true });
      report.states.dashboardEmpty = await measurePage(page);
      await context.close();
    }

    // 7. Create ticket AI Low confidence / manual triage (security) + dark mode
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'dark',
        opts: { roles: ['Requester'], draftTriage: draftTriageLow },
      });
      await page.goto(`${BASE}/tickets/new`, { waitUntil: 'domcontentloaded' });
      await page.getByPlaceholder('Mô tả tóm tắt sự cố').fill('Phát hiện email lừa đảo mạo danh ban giám đốc');
      await page.getByPlaceholder('Mô tả cụ thể triệu chứng, thời điểm xảy ra và các bước đã thử...').fill('Có đường dẫn giả mạo yêu cầu nhập mật khẩu công ty.');
      await page.waitForTimeout(1000);
      await waitStable(page);
      await page.screenshot({ path: path.join(shotDir, 'state-create-ai-security-dark.png'), fullPage: true });
      report.states.createAiSecurityDark = await measurePage(page);
      await context.close();
    }

    // 8. Create ticket AI unavailable
    {
      const { context, page } = await openContext(browser, {
        width: 390,
        height: 844,
        colorScheme: 'light',
        opts: { roles: ['Requester'], draftTriage: draftTriageUnavailable },
      });
      await page.goto(`${BASE}/tickets/new`, { waitUntil: 'domcontentloaded' });
      await page.getByPlaceholder('Mô tả tóm tắt sự cố').fill('Không mở được phần mềm kế toán MISA');
      await page.getByPlaceholder('Mô tả cụ thể triệu chứng, thời điểm xảy ra và các bước đã thử...').fill('Ứng dụng tự tắt khi vừa đăng nhập vào dữ liệu năm 2026.');
      await page.waitForTimeout(1000);
      await waitStable(page);
      await page.screenshot({ path: path.join(shotDir, 'state-create-ai-unavailable-390.png'), fullPage: true });
      report.states.createAiUnavailable390 = await measurePage(page);
      await context.close();
    }

    // 9. Focus ring check (Ticket List CTA + Agent Queue Tab)
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Requester'] },
      });
      await page.goto(`${BASE}/requester-dashboard/tickets`, { waitUntil: 'domcontentloaded' });
      await page.locator('text=Tạo yêu cầu mới').first().waitFor({ timeout: 10_000 });
      await waitStable(page);
      // Trigger real keyboard focus via Tab traversal
      let ctaFocus = null;
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || !el.classList?.contains('tk-list-cta')) return null;
          const s = getComputedStyle(el);
          return { text: el.textContent.trim(), outlineWidth: s.outlineWidth, outlineStyle: s.outlineStyle, outlineColor: s.outlineColor, outlineOffset: s.outlineOffset };
        });
        if (info) {
          ctaFocus = info;
          break;
        }
      }
      await page.screenshot({ path: path.join(shotDir, 'state-focus-list-cta.png') });
      await context.close();

      const ctx2 = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Agent'] },
      });
      await ctx2.page.goto(`${BASE}/agent-workspace`, { waitUntil: 'domcontentloaded' });
      await ctx2.page.locator('.tk-queue-tab').first().waitFor({ timeout: 10_000 });
      await waitStable(ctx2.page);
      const tab = ctx2.page.locator('.tk-queue-tab').first();
      await tab.focus();
      await ctx2.page.keyboard.press('Tab');
      await ctx2.page.waitForTimeout(150);
      const tabFocus = await ctx2.page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return null;
        const s = getComputedStyle(el);
        return {
          tag: el.tagName,
          text: (el.textContent || '').trim().slice(0, 40),
          outlineWidth: s.outlineWidth,
          outlineStyle: s.outlineStyle,
          outlineColor: s.outlineColor,
          outlineOffset: s.outlineOffset,
        };
      });
      await ctx2.page.screenshot({ path: path.join(shotDir, 'state-focus-queue.png') });
      report.states.focus = { ctaFocus, tabFocus };
      await ctx2.context.close();
    }

    // 10. Reduced motion check
    {
      const { context, page } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Requester'] },
        reducedMotion: true,
      });
      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
      await page.locator('text=Yêu cầu gần đây').first().waitFor({ timeout: 10_000 });
      await waitStable(page);
      const motion = await page.evaluate(() => {
        const rootStyle = getComputedStyle(document.documentElement);
        const btn = document.querySelector('main .ant-btn');
        const btnStyle = btn ? getComputedStyle(btn) : null;
        return {
          motionFast: rootStyle.getPropertyValue('--motion-fast').trim(),
          motionBase: rootStyle.getPropertyValue('--motion-base').trim(),
          btnTransitionDuration: btnStyle?.transitionDuration ?? null,
          btnAnimationName: btnStyle?.animationName ?? null,
        };
      });
      report.states.reducedMotion = motion;
      await context.close();
    }

    // 11. Sanity check representative sample /agent-workspace/tickets/:id (excluded!)
    {
      const { context, page, consoleErrors, pageErrors } = await openContext(browser, {
        width: 1366,
        height: 768,
        colorScheme: 'light',
        opts: { roles: ['Agent'], ticketOverride: { ...sampleTickets[0], requesterId: '00000000-0000-0000-0000-000000000009', assignedToId: AGENT_ID } },
      });
      await page.goto(`${BASE}/agent-workspace/tickets/${TICKET_ID}`, { waitUntil: 'domcontentloaded' });
      await page.locator('.tk-workspace').first().waitFor({ timeout: 15_000 });
      await waitStable(page);
      await page.screenshot({ path: path.join(shotDir, 'sanity-excluded-workspace-1366-light.png'), fullPage: true });
      const metrics = await measurePage(page);
      report.states.excludedWorkspaceSanity = { ...metrics, consoleErrors, pageErrors };
      await context.close();
    }

    fs.writeFileSync(path.join(shotDir, 'measurements.json'), JSON.stringify(report, null, 2));

    const overflowFailures = report.checks.filter((c) => c.overflow);
    const contrastFailures = report.checks.filter((c) => c.contrastFailures.length > 0);
    const consoleFails = report.checks.filter((c) => c.consoleErrors.length > 0 || c.pageErrors.length > 0);
    console.log(JSON.stringify({
      mode,
      node: process.version,
      totalChecks: report.checks.length,
      overflowFailures: overflowFailures.map((c) => `${c.screen}:${c.viewport} (${c.scrollWidth}>${c.clientWidth})`),
      contrastFailureCount: contrastFailures.reduce((acc, c) => acc + c.contrastFailures.length, 0),
      contrastFailures: contrastFailures.map((c) => ({ screen: c.screen, viewport: c.viewport, fails: c.contrastFailures })),
      minLightRatio: Math.min(...report.checks.filter((c) => c.theme === 'light' && c.minRatio !== null).map((c) => c.minRatio)),
      minDarkRatio: Math.min(...report.checks.filter((c) => c.theme === 'dark' && c.minRatio !== null).map((c) => c.minRatio)),
      consoleFails: consoleFails.length,
      reducedMotion: report.states.reducedMotion,
      requesterBlockedQueue: report.states.requesterBlockedQueue,
      focus: report.states.focus,
      excludedWorkspaceSanity: {
        overflow: report.states.excludedWorkspaceSanity.overflow,
        minRatio: report.states.excludedWorkspaceSanity.minRatio,
        contrastFailures: report.states.excludedWorkspaceSanity.contrastFailures.length,
        consoleErrors: report.states.excludedWorkspaceSanity.consoleErrors.length,
      },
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
