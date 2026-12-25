import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const mode = process.argv[2] === 'before' ? 'before' : 'after';
const shotDir = path.join(__dirname, mode);
fs.mkdirSync(shotDir, { recursive: true });

const PORT = 4186;
const BASE = `http://127.0.0.1:${PORT}`;
const USER_ADMIN = '00000000-0000-0000-0000-000000000001';
const USER_AGENT = '00000000-0000-0000-0000-000000000005';
const USER_REQ = '00000000-0000-0000-0000-000000000009';
const TEAM_NET = '30000000-0000-0000-0000-000000000001';
const TEAM_SEC = '30000000-0000-0000-0000-000000000002';
const TEAM_TRIAGE = '30000000-0000-0000-0000-000000000003';
const DEPT_IT = '50000000-0000-0000-0000-000000000001';
const DEPT_FIN = '50000000-0000-0000-0000-000000000002';
const ART_PUB = '60000000-0000-0000-0000-000000000001';
const ART_DRAFT = '60000000-0000-0000-0000-000000000002';
const ART_ARCH = '60000000-0000-0000-0000-000000000003';

const fakeToken = `web-${'a'.repeat(32)}.${'A'.repeat(64)}`;
const storedSession = JSON.stringify({ v: 1, id: 'a'.repeat(32), token: fakeToken, refreshToken: null });

const supportTeams = [
  {
    id: TEAM_TRIAGE,
    code: 'TRIAGE',
    name: 'Hàng đợi phân loại',
    isTriageQueue: true,
    isActive: true,
    members: [{ userId: USER_ADMIN, displayName: 'Nguyễn Quản Trị', isLead: true }],
  },
  {
    id: TEAM_NET,
    code: 'NET',
    name: 'Mạng & Hạ tầng',
    isTriageQueue: false,
    isActive: true,
    members: [
      { userId: USER_AGENT, displayName: 'Trần Thị Bình', isLead: true },
      { userId: '00000000-0000-0000-0000-000000000006', displayName: 'Lê Hoàng Nam', isLead: false },
    ],
  },
  {
    id: TEAM_SEC,
    code: 'SEC',
    name: 'An toàn thông tin',
    isTriageQueue: false,
    isActive: true,
    members: [],
  },
];

const adminUsers = [
  {
    userId: USER_ADMIN,
    email: 'admin@supportflow.local',
    fullName: 'Nguyễn Quản Trị',
    roles: ['Admin'],
    isActive: true,
    isLockedOut: false,
    version: 'v1',
  },
  {
    userId: USER_AGENT,
    email: 'binh.tran@supportflow.local',
    fullName: 'Trần Thị Bình',
    roles: ['Agent'],
    isActive: true,
    isLockedOut: false,
    version: 'v3',
  },
  {
    userId: '00000000-0000-0000-0000-000000000006',
    email: 'nam.le@supportflow.local',
    fullName: 'Lê Hoàng Nam',
    roles: ['Agent', 'Requester'],
    isActive: true,
    isLockedOut: true,
    version: 'v2',
  },
  {
    userId: USER_REQ,
    email: 'anh.le@supportflow.local',
    fullName: 'Lê Minh Anh',
    roles: ['Requester'],
    isActive: false,
    isLockedOut: false,
    version: 'v4',
  },
];

const staffDirectory = [
  { userId: USER_ADMIN, fullName: 'Nguyễn Quản Trị' },
  { userId: USER_AGENT, fullName: 'Trần Thị Bình' },
  { userId: '00000000-0000-0000-0000-000000000006', fullName: 'Lê Hoàng Nam' },
  { userId: '00000000-0000-0000-0000-000000000007', fullName: 'Phạm Thu Hà' },
];

const departments = [
  { id: DEPT_IT, code: 'IT', name: 'Công nghệ thông tin', description: 'Vận hành hạ tầng, mạng và hỗ trợ người dùng nội bộ.' },
  { id: DEPT_FIN, code: 'FIN', name: 'Kế toán & Tài chính', description: 'Quản lý chứng từ, thanh toán và báo cáo tài chính.' },
  { id: '50000000-0000-0000-0000-000000000003', code: 'HR', name: 'Nhân sự', description: null },
];

const articles = [
  {
    id: ART_PUB,
    title: 'Hướng dẫn kết nối VPN nội bộ khi làm việc từ xa',
    content: '## Triệu chứng\n\nKhông kết nối được Cisco AnyConnect, gặp mã lỗi **809**.\n\n## Cách xử lý\n\n1. Kiểm tra kết nối internet và đổi DNS sang mạng nội bộ.\n2. Khởi động lại dịch vụ VPN.\n3. Nếu vẫn lỗi, gửi kèm tệp log `anyconnect.txt`.\n\n> Lưu ý: Tài khoản cần được kích hoạt chứng chỉ CA mới.',
    tags: ['vpn', 'mang'],
    status: 1,
    version: 2,
    revision: 5,
    authorId: USER_AGENT,
    createdAt: '2026-10-01T08:00:00Z',
    updatedAt: '2026-10-18T10:30:00Z',
    publishedAt: '2026-10-18T10:30:00Z',
    archivedAt: null,
  },
  {
    id: ART_DRAFT,
    title: 'Quy trình đặt lại xác thực 2 bước (2FA) trên điện thoại mới',
    content: '## Điều kiện\n\nNhân viên đổi thiết bị di động cần xác minh với quản lý trực tiếp.\n\n## Các bước thực hiện\n\n- Mở cổng tự phục vụ tài khoản\n- Chọn mục Bảo mật\n- Quét mã QR mới',
    tags: ['2fa', 'bao-mat'],
    status: 0,
    version: 1,
    revision: 2,
    authorId: USER_AGENT,
    createdAt: '2026-10-15T09:00:00Z',
    updatedAt: '2026-10-19T07:45:00Z',
    publishedAt: null,
    archivedAt: null,
  },
  {
    id: ART_ARCH,
    title: 'Cấu hình máy in cũ tầng 2 (đã ngừng sử dụng)',
    content: '## Thông báo\n\nMáy in HP LaserJet cũ đã được thay thế bằng hệ thống in trung tâm.',
    tags: ['may-in'],
    status: 2,
    version: 1,
    revision: 3,
    authorId: USER_ADMIN,
    createdAt: '2026-08-10T08:00:00Z',
    updatedAt: '2026-09-20T14:15:00Z',
    publishedAt: '2026-08-11T08:00:00Z',
    archivedAt: '2026-09-20T14:15:00Z',
  },
];

const articleVersions = [
  {
    id: '70000000-0000-0000-0000-000000000002',
    articleId: ART_PUB,
    versionNumber: 2,
    title: 'Hướng dẫn kết nối VPN nội bộ khi làm việc từ xa',
    content: articles[0].content,
    tags: ['vpn', 'mang'],
    publishedById: USER_AGENT,
    publishedAt: '2026-10-18T10:30:00Z',
  },
  {
    id: '70000000-0000-0000-0000-000000000001',
    articleId: ART_PUB,
    versionNumber: 1,
    title: 'Hướng dẫn VPN cơ bản',
    content: '## Bước 1\n\nCài đặt ứng dụng Cisco AnyConnect.',
    tags: ['vpn'],
    publishedById: USER_AGENT,
    publishedAt: '2026-10-02T08:00:00Z',
  },
];

const slaReport = {
  totalTickets: 128,
  resolvedTickets: 104,
  firstResponseComplianceRate: 0.924,
  resolutionComplianceRate: 0.875,
  averageMttaMinutes: 18.6,
  averageMttrMinutes: 142.3,
  firstResponseBreachedCount: 6,
  resolutionBreachedCount: 9,
};

const distReport = {
  byStatus: { 'Mới': 12, 'Đang xử lý': 31, 'Chờ phản hồi': 9, 'Đã giải quyết': 76 },
  byPriority: { P1: 8, P2: 27, P3: 64, P4: 29 },
  byCategory: { 'Mạng': 42, 'Phần mềm': 39, 'Phần cứng': 28, 'Tài khoản': 19 },
  byAssignee: [
    { agentId: USER_AGENT, agentName: 'Trần Thị Bình', activeTicketCount: 9, resolvedTicketCount: 41 },
    { agentId: '00000000-0000-0000-0000-000000000006', agentName: 'Lê Hoàng Nam', activeTicketCount: 11, resolvedTicketCount: 35 },
  ],
};

const aiReport = {
  totalAnalyses: 96,
  succeededAnalyses: 91,
  acceptedCount: 64,
  overriddenCount: 19,
  rejectedCount: 8,
  acceptanceRate: 0.703,
  byConfidenceBand: [
    { band: 'High', total: 52, accepted: 45, overridden: 5, rejected: 2, pending: 0 },
    { band: 'Medium', total: 28, accepted: 15, overridden: 9, rejected: 3, pending: 1 },
    { band: 'Low', total: 11, accepted: 4, overridden: 5, rejected: 3, pending: 0 },
  ],
};

function startPreview() {
  const viteBin = path.join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [viteBin, 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
    cwd: repoRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('vite preview timeout')), 20000);
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes(String(PORT))) {
        clearTimeout(timer);
        resolve(child);
      }
    });
    child.stderr.on('data', () => {});
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`vite preview exited ${code}`));
    });
  });
}

function buildRoleProfile(role) {
  if (role === 'Admin') return { userId: USER_ADMIN, email: 'admin@supportflow.local', fullName: 'Nguyễn Quản Trị', roles: ['Admin'], departmentId: DEPT_IT };
  if (role === 'Agent') return { userId: USER_AGENT, email: 'binh.tran@supportflow.local', fullName: 'Trần Thị Bình', roles: ['Agent'], departmentId: DEPT_IT };
  return { userId: USER_REQ, email: 'anh.le@supportflow.local', fullName: 'Lê Minh Anh', roles: ['Requester'], departmentId: DEPT_FIN };
}

async function setupRoutes(page, role) {
  const profile = buildRoleProfile(role);
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname.replace(/^\/api/, '');
    const method = route.request().method();
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

    if (p === '/auth/me') return json(profile);
    if (p === '/auth/refresh') return json({ token: fakeToken, refreshToken: null });
    if (p === '/support-teams' && method === 'GET') return json(supportTeams);
    if (p === '/departments' && method === 'GET') return json(departments);
    if (p === '/admin/users' && method === 'GET') {
      const pageNum = Number(url.searchParams.get('page') ?? '1');
      const roleFilter = url.searchParams.get('role');
      const q = (url.searchParams.get('query') ?? '').toLowerCase();
      const filtered = adminUsers.filter((u) => (!roleFilter || u.roles.includes(roleFilter)) && (!q || u.email.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q)));
      return json({ items: filtered, totalCount: filtered.length, page: pageNum, pageSize: 20 });
    }
    if (p === '/users' && method === 'GET') return json(staffDirectory);
    if (p === '/knowledge/articles/search' && method === 'GET') {
      const published = articles.filter((a) => a.status === 1);
      return json({ items: published, totalCount: published.length, page: 1, pageSize: 10, totalPages: 1 });
    }
    if (p === '/knowledge/articles' && method === 'GET') {
      const statusParam = url.searchParams.get('status');
      const visible = role === 'Admin'
        ? articles
        : articles.filter((a) => a.status === 1 || a.authorId === profile.userId);
      const filtered = statusParam === null ? visible : visible.filter((a) => String(a.status) === statusParam);
      return json({ items: filtered, totalCount: filtered.length, page: 1, pageSize: 10, totalPages: filtered.length > 0 ? 1 : 0 });
    }
    const verMatch = p.match(/^\/knowledge\/articles\/([^/]+)\/versions$/);
    if (verMatch && method === 'GET') return json(verMatch[1] === ART_PUB ? articleVersions : []);
    const artMatch = p.match(/^\/knowledge\/articles\/([^/]+)$/);
    if (artMatch && method === 'GET') {
      const found = articles.find((a) => a.id === artMatch[1]);
      return found ? json(found) : json({ message: 'Not found' }, 404);
    }
    if (p === '/reports/sla-performance') return json(slaReport);
    if (p === '/reports/ticket-distribution') return json(distReport);
    if (p === '/reports/ai-performance') return json(aiReport);
    if (p === '/tickets') return json({ items: [], totalCount: 0, page: 1, pageSize: 10 });
    return json({ message: 'Mock unhandled: ' + p }, 404);
  });
}

async function auditPage(page) {
  return page.evaluate(() => {
    const parseColor = (str) => {
      if (!str || str === 'transparent') return null;
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    };
    const blend = (top, bottom) => {
      const a = top.a + bottom.a * (1 - top.a);
      if (a === 0) return { r: 255, g: 255, b: 255, a: 1 };
      return {
        r: Math.round((top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / a),
        g: Math.round((top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / a),
        b: Math.round((top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / a),
        a,
      };
    };
    const lum = ({ r, g, b }) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const contrast = (c1, c2) => {
      const l1 = lum(c1);
      const l2 = lum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const effectiveBg = (el) => {
      const stack = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const bg = parseColor(getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0) stack.push(bg);
        cur = cur.parentElement;
      }
      let out = { r: 255, g: 254, b: 250, a: 1 };
      for (let i = stack.length - 1; i >= 0; i--) out = blend(stack[i], out);
      return out;
    };

    const failures = [];
    let minRatio = 99;
    let samples = 0;
    const walker = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent || !node.textContent.trim()) continue;
      const el = node.parentElement;
      if (!el || seen.has(el)) continue;
      seen.add(el);
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.2 || el.closest('[aria-disabled="true"], .ant-btn[disabled], input[disabled]')) continue;
      const fg = parseColor(cs.color);
      if (!fg) continue;
      const bg = effectiveBg(el);
      const ratio = contrast(blend(fg, bg), bg);
      samples++;
      if (ratio < minRatio) minRatio = ratio;
      const fontSize = parseFloat(cs.fontSize);
      const weight = Number(cs.fontWeight);
      const threshold = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700) ? 3 : 4.5;
      if (ratio < threshold) {
        failures.push({ text: node.textContent.trim().slice(0, 40), ratio: Number(ratio.toFixed(2)), threshold, color: cs.color, bg: `rgb(${bg.r},${bg.g},${bg.b})` });
      }
    }

    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    const cardRadii = [...document.querySelectorAll('main .ant-card')].map((c) => getComputedStyle(c).borderRadius);
    const rootTheme = document.documentElement.getAttribute('data-theme');
    return {
      overflow,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      rootTheme,
      samples,
      minRatio: samples ? Number(minRatio.toFixed(2)) : null,
      contrastFails: failures.length,
      failures: failures.slice(0, 5),
      cardRadii: [...new Set(cardRadii)],
    };
  });
}

async function runScenario(browser, { name, role, route, width, height, theme = 'light', shot = true, interact }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('response', (res) => { if (res.status() >= 400) consoleErrors.push(`HTTP ${res.status()} ${res.url()}`); });
  await page.addInitScript(({ record, t }) => {
    localStorage.setItem('sd.session', record);
    localStorage.setItem('supportflow.theme', t);
  }, { record: storedSession, t: theme });
  await setupRoutes(page, role);
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  let extra = {};
  if (interact) extra = (await interact(page)) || {};
  const metrics = await auditPage(page);
  if (shot) await page.screenshot({ path: path.join(shotDir, `${name}.png`), fullPage: true });
  await ctx.close();
  return { name, route, role, viewport: `${width}x${height}`, theme, consoleErrors, pageErrors, ...metrics, ...extra };
}

const server = await startPreview();
const browser = await chromium.launch();
const results = [];

try {
  const scenarios = [
    // Support Teams
    { name: 'support-teams-1440-light', role: 'Admin', route: '/support-teams', width: 1440, height: 900, theme: 'light' },
    { name: 'support-teams-1366-dark', role: 'Admin', route: '/support-teams', width: 1366, height: 768, theme: 'dark' },
    { name: 'support-teams-768-light', role: 'Admin', route: '/support-teams', width: 768, height: 1024, theme: 'light' },
    { name: 'support-teams-390-light', role: 'Admin', route: '/support-teams', width: 390, height: 844, theme: 'light' },
    { name: 'support-teams-360-dark', role: 'Admin', route: '/support-teams', width: 360, height: 740, theme: 'dark' },
    // Admin Users
    { name: 'admin-users-1440-light', role: 'Admin', route: '/admin-panel', width: 1440, height: 900, theme: 'light' },
    { name: 'admin-users-1366-dark', role: 'Admin', route: '/admin-panel', width: 1366, height: 768, theme: 'dark' },
    { name: 'admin-users-390-light', role: 'Admin', route: '/admin-panel', width: 390, height: 844, theme: 'light' },
    // Departments
    { name: 'departments-1440-light', role: 'Admin', route: '/departments', width: 1440, height: 900, theme: 'light' },
    { name: 'departments-1366-dark', role: 'Admin', route: '/departments', width: 1366, height: 768, theme: 'dark' },
    { name: 'departments-390-light', role: 'Admin', route: '/departments', width: 390, height: 844, theme: 'light' },
    // Knowledge Admin & Editor & Detail
    { name: 'kb-manage-1440-light', role: 'Admin', route: '/knowledge/manage', width: 1440, height: 900, theme: 'light' },
    { name: 'kb-manage-1366-dark', role: 'Admin', route: '/knowledge/manage', width: 1366, height: 768, theme: 'dark' },
    { name: 'kb-manage-390-light', role: 'Agent', route: '/knowledge/manage', width: 390, height: 844, theme: 'light' },
    { name: 'kb-detail-1440-light', role: 'Admin', route: `/knowledge/manage/${ART_PUB}`, width: 1440, height: 900, theme: 'light' },
    { name: 'kb-detail-1366-dark', role: 'Admin', route: `/knowledge/manage/${ART_PUB}`, width: 1366, height: 768, theme: 'dark' },
    {
      name: 'kb-detail-versions-1366-light',
      role: 'Admin',
      route: `/knowledge/manage/${ART_PUB}`,
      width: 1366,
      height: 768,
      theme: 'light',
      interact: async (page) => {
        await page.getByRole('tab', { name: /Lịch sử phiên bản/ }).click();
        await page.waitForTimeout(200);
      },
    },
    { name: 'kb-new-1440-light', role: 'Agent', route: '/knowledge/manage/new', width: 1440, height: 900, theme: 'light' },
    { name: 'kb-edit-1366-dark', role: 'Agent', route: `/knowledge/manage/${ART_DRAFT}/edit`, width: 1366, height: 768, theme: 'dark' },
    // Knowledge Reader (Requester)
    { name: 'kb-search-1440-light', role: 'Requester', route: '/knowledge', width: 1440, height: 900, theme: 'light' },
    { name: 'kb-search-1366-dark', role: 'Requester', route: '/knowledge', width: 1366, height: 768, theme: 'dark' },
    { name: 'kb-search-390-light', role: 'Requester', route: '/knowledge', width: 390, height: 844, theme: 'light' },
    { name: 'kb-published-1440-light', role: 'Requester', route: `/knowledge/${ART_PUB}`, width: 1440, height: 900, theme: 'light' },
    { name: 'kb-published-390-dark', role: 'Requester', route: `/knowledge/${ART_PUB}`, width: 390, height: 844, theme: 'dark' },
    // Reports
    { name: 'reports-1440-light', role: 'Admin', route: '/reports', width: 1440, height: 900, theme: 'light' },
    { name: 'reports-1366-dark', role: 'Admin', route: '/reports', width: 1366, height: 768, theme: 'dark' },
    { name: 'reports-1920-light', role: 'Admin', route: '/reports', width: 1920, height: 1080, theme: 'light' },
    { name: 'reports-1024-light', role: 'Admin', route: '/reports', width: 1024, height: 768, theme: 'light' },
    { name: 'reports-768-light', role: 'Admin', route: '/reports', width: 768, height: 1024, theme: 'light' },
    { name: 'reports-390-light', role: 'Admin', route: '/reports', width: 390, height: 844, theme: 'light' },
    { name: 'reports-360-dark', role: 'Admin', route: '/reports', width: 360, height: 740, theme: 'dark' },
    // Role guard check: Requester blocked from /support-teams, /reports, /knowledge/manage
    {
      name: 'role-guard-requester-reports',
      role: 'Requester',
      route: '/reports',
      width: 1366,
      height: 768,
      theme: 'light',
      shot: false,
      interact: async (page) => ({ landedPath: new URL(page.url()).pathname }),
    },
    {
      name: 'role-guard-agent-admin-panel',
      role: 'Agent',
      route: '/admin-panel',
      width: 1366,
      height: 768,
      theme: 'light',
      shot: false,
      interact: async (page) => ({ landedPath: new URL(page.url()).pathname }),
    },
  ];

  for (const s of scenarios) {
    results.push(await runScenario(browser, s));
  }

  // Modal + keyboard Escape + focus-visible ring check
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.addInitScript(({ record }) => {
      localStorage.setItem('sd.session', record);
      localStorage.setItem('supportflow.theme', 'light');
    }, { record: storedSession });
    await setupRoutes(page, 'Admin');
    await page.goto(`${BASE}/support-teams`, { waitUntil: 'networkidle' });
    const createBtn = page.getByRole('button', { name: /Tạo đội/ });
    await createBtn.focus();
    const focusStyles = await page.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, outline: cs.outline, outlineOffset: cs.outlineOffset, text: el.textContent?.trim() };
    });
    await createBtn.click();
    await page.waitForSelector('[role="dialog"]');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(shotDir, 'modal-create-team-1366-light.png') });
    await page.keyboard.press('Escape');
    const modalClosed = await page.locator('[role="dialog"]').waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
    results.push({ name: 'keyboard-focus-modal-support-teams', focusStyles, modalClosed });
    await ctx.close();
  }

  // Reduced motion check
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'dark', reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.addInitScript(({ record }) => {
      localStorage.setItem('sd.session', record);
      localStorage.setItem('supportflow.theme', 'dark');
    }, { record: storedSession });
    await setupRoutes(page, 'Admin');
    await page.goto(`${BASE}/reports`, { waitUntil: 'networkidle' });
    const motion = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const card = document.querySelector('main .ant-card');
      const cardCs = card ? getComputedStyle(card) : null;
      return {
        motionFast: root.getPropertyValue('--motion-fast').trim(),
        motionBase: root.getPropertyValue('--motion-base').trim(),
        cardTransition: cardCs?.transitionDuration,
        cardAnimation: cardCs?.animationName,
      };
    });
    results.push({ name: 'reduced-motion-reports-dark', motion });
    await ctx.close();
  }

  const outFile = path.join(__dirname, `measurements-${mode}.json`);
  fs.writeFileSync(outFile, JSON.stringify({ mode, generatedAt: new Date().toISOString(), count: results.length, results }, null, 2));
  const overflows = results.filter((r) => r.overflow === true).length;
  const contrastFails = results.reduce((sum, r) => sum + (r.contrastFails ?? 0), 0);
  const consoleErrs = results.reduce((sum, r) => sum + (r.consoleErrors?.length ?? 0) + (r.pageErrors?.length ?? 0), 0);
  console.log(JSON.stringify({ mode, count: results.length, overflows, contrastFails, consoleErrs, outFile }, null, 2));
  if (contrastFails > 0) {
    console.log('CONTRAST FAILURES:', JSON.stringify(results.filter((r) => (r.contrastFails ?? 0) > 0).map((r) => ({ name: r.name, failures: r.failures })), null, 2));
  }
} finally {
  await browser.close();
  server.kill();
}
