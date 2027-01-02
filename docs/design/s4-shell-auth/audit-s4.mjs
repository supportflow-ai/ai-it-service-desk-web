import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const mode = process.argv[2] === 'after' ? 'after' : 'before';
const outDir = path.join(__dirname, mode);
fs.mkdirSync(outDir, { recursive: true });

const PORT = 4184;
const BASE = `http://127.0.0.1:${PORT}`;
const fakeToken = `web-${'a'.repeat(32)}.${'A'.repeat(64)}`;
const storedSession = JSON.stringify({ v: 1, id: 'a'.repeat(32), token: fakeToken, refreshToken: null });
const USER_ID = '00000000-0000-0000-0000-000000000001';
const TICKET_ID = '10000000-0000-0000-0000-000000000001';

const sampleTicket = {
  id: TICKET_ID,
  ticketNumber: 'IT-2026-0001',
  title: 'Không kết nối được VPN nội bộ',
  description: 'Báo lỗi xác thực 809 khi đăng nhập từ xa.',
  categoryId: 'NET',
  status: 2,
  createdAt: '2026-10-19T08:00:00Z',
  requesterDepartmentId: null,
  supportTeamId: null,
  requesterId: USER_ID,
  assignedToId: null,
  revision: 3,
  priority: 'P2',
  sla: {
    isApplicable: true,
    evaluatedAt: '2026-10-19T09:00:00Z',
    overallStatus: 'OnTrack',
    firstResponse: { targetMinutes: 60, elapsedMinutes: 15, remainingMinutes: 45, deadline: '2026-10-19T09:00:00Z', isBreached: false, state: 'CompletedAchieved' },
    resolution: { targetMinutes: 240, elapsedMinutes: 60, remainingMinutes: 180, deadline: '2026-10-19T12:00:00Z', isBreached: false, state: 'RunningOnTrack' },
  },
  allowedActions: { claim: false, resolve: false, pend: false, resume: false, assign: false, unassign: false, transfer: false, update: false, reopen: false, close: false, cancel: false },
};

function startPreview() {
  const viteBin = path.join(repoRoot, 'node_modules/vite/bin/vite.js');
  const child = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: repoRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return child;
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

async function setupApi(page, { roles = ['Requester'], meStatus = 200 } = {}) {
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
      return route.abort();
    }
    if (!url.pathname.startsWith('/api/')) return route.continue();

    if (url.pathname === '/api/auth/me') {
      if (meStatus !== 200) return route.fulfill({ status: meStatus, json: { message: 'Lỗi máy chủ.' } });
      return route.fulfill({
        status: 200,
        json: { userId: USER_ID, email: 'demo@example.invalid', fullName: 'Nguyễn Văn An', roles },
      });
    }
    if (url.pathname === '/api/auth/forgot-password') {
      return route.fulfill({ status: 200, json: { message: 'Mã OTP đã được gửi.' } });
    }
    if (url.pathname === '/api/tickets/me' || url.pathname === '/api/tickets/queue') {
      return route.fulfill({
        status: 200,
        json: { items: [sampleTicket], totalCount: 1, page: 1, pageSize: 10 },
      });
    }
    if (url.pathname === '/api/users') {
      return route.fulfill({
        status: 200,
        json: { items: [{ id: USER_ID, email: 'demo@example.invalid', fullName: 'Nguyễn Văn An', roles, isActive: true, isLockedOut: false, departmentId: null, createdAt: '2026-10-01T00:00:00Z' }], totalCount: 1, page: 1, pageSize: 10 },
      });
    }
    if (url.pathname === '/api/knowledge/articles' || url.pathname === '/api/knowledge/published') {
      return route.fulfill({ status: 200, json: { items: [], totalCount: 0, page: 1, pageSize: 10 } });
    }
    if (url.pathname === '/api/departments' || url.pathname === '/api/support-teams') {
      return route.fulfill({ status: 200, json: [] });
    }
    return route.fulfill({ status: 200, json: { items: [], totalCount: 0, page: 1, pageSize: 10 } });
  });
}

async function measureContrast(page) {
  return page.evaluate(() => {
    const parseRgb = (s) => {
      const m = s && s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    };
    const lum = ({ r, g, b }) => {
      const f = (v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (c1, c2) => {
      const l1 = lum(c1);
      const l2 = lum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const getBg = (el) => {
      let cur = el;
      while (cur && cur !== document.documentElement) {
        const cs = getComputedStyle(cur);
        if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.includes('gradient')) return null;
        const c = parseRgb(cs.backgroundColor);
        if (c && c.a >= 0.95) return c;
        cur = cur.parentElement;
      }
      return parseRgb(getComputedStyle(document.body).backgroundColor);
    };
    const els = Array.from(document.querySelectorAll('h1,h2,h3,p,a,button,label,li,span,.app-shell-brand-subtitle,.app-shell-sider-user-name,.app-shell-sider-user-roles'));
    let checked = 0;
    const fails = [];
    let minRatio = Infinity;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (el.closest('[aria-hidden="true"]') || el.matches(':disabled') || el.closest(':disabled') || el.classList.contains('ant-btn-disabled')) continue;
      const text = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ');
      if (!text) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.8) continue;
      const fg = parseRgb(cs.color);
      const bg = getBg(el);
      if (!fg || !bg || fg.a < 0.95) continue;
      const cr = ratio(fg, bg);
      const fsPx = parseFloat(cs.fontSize);
      const bold = Number(cs.fontWeight) >= 700;
      const minNeed = (fsPx >= 24 || (bold && fsPx >= 18.66)) ? 3.0 : 4.5;
      checked++;
      if (cr < minRatio) minRatio = cr;
      if (cr < minNeed) {
        fails.push({ tag: el.tagName, text: text.slice(0, 40), ratio: Number(cr.toFixed(2)), need: minNeed, fg: cs.color, bg: `rgb(${bg.r},${bg.g},${bg.b})` });
      }
    }
    return { checked, minRatio: minRatio === Infinity ? null : Number(minRatio.toFixed(2)), fails };
  });
}

async function run() {
  const server = startPreview();
  const results = { mode, timestamp: new Date().toISOString(), scenarios: [], checks: {} };
  let browser;
  try {
    await waitForServer(BASE);
    browser = await chromium.launch();

    const scenarios = [
      // Auth pages
      { name: 'login-1440-light', url: '/login', width: 1440, height: 900, theme: 'light', auth: false },
      { name: 'login-1440-dark', url: '/login', width: 1440, height: 900, theme: 'dark', auth: false },
      { name: 'login-1366-light', url: '/login', width: 1366, height: 768, theme: 'light', auth: false },
      { name: 'login-1366-dark', url: '/login', width: 1366, height: 768, theme: 'dark', auth: false },
      { name: 'login-768-light', url: '/login', width: 768, height: 1024, theme: 'light', auth: false },
      { name: 'login-390-light', url: '/login', width: 390, height: 844, theme: 'light', auth: false },
      { name: 'login-390-dark', url: '/login', width: 390, height: 844, theme: 'dark', auth: false },
      { name: 'login-360-light', url: '/login', width: 360, height: 800, theme: 'light', auth: false },
      { name: 'register-1366-light', url: '/register', width: 1366, height: 768, theme: 'light', auth: false },
      { name: 'register-1366-dark', url: '/register', width: 1366, height: 768, theme: 'dark', auth: false },
      { name: 'register-390-light', url: '/register', width: 390, height: 844, theme: 'light', auth: false },
      { name: 'forgot-step1-1366-light', url: '/forgot-password', width: 1366, height: 768, theme: 'light', auth: false },
      { name: 'forgot-step1-1366-dark', url: '/forgot-password', width: 1366, height: 768, theme: 'dark', auth: false },
      { name: 'forgot-step1-390-light', url: '/forgot-password', width: 390, height: 844, theme: 'light', auth: false },
      // Status screens
      { name: 'status-403-1366-light', url: '/403', width: 1366, height: 768, theme: 'light', auth: false },
      { name: 'status-403-1366-dark', url: '/403', width: 1366, height: 768, theme: 'dark', auth: false },
      { name: 'status-404-1366-light', url: '/does-not-exist', width: 1366, height: 768, theme: 'light', auth: false },
      { name: 'status-404-390-dark', url: '/does-not-exist', width: 390, height: 844, theme: 'dark', auth: false },
      { name: 'status-unavailable-1366-light', url: '/requester-dashboard/tickets', width: 1366, height: 768, theme: 'light', auth: true, roles: ['Requester'], meStatus: 500 },
      // App Shell roles
      { name: 'shell-requester-1366-light', url: '/', width: 1366, height: 768, theme: 'light', auth: true, roles: ['Requester'], checkLogout: true },
      { name: 'shell-requester-1366-dark', url: '/', width: 1366, height: 768, theme: 'dark', auth: true, roles: ['Requester'], checkLogout: true },
      { name: 'shell-requester-390-light', url: '/', width: 390, height: 844, theme: 'light', auth: true, roles: ['Requester'], checkLogout: true },
      { name: 'shell-requester-360-dark', url: '/', width: 360, height: 800, theme: 'dark', auth: true, roles: ['Requester'], checkLogout: true },
      { name: 'shell-agent-1366-light', url: '/agent-workspace', width: 1366, height: 768, theme: 'light', auth: true, roles: ['Agent'], checkLogout: true },
      { name: 'shell-agent-1366-dark', url: '/agent-workspace', width: 1366, height: 768, theme: 'dark', auth: true, roles: ['Agent'], checkLogout: true },
      { name: 'shell-agent-768-light', url: '/agent-workspace', width: 768, height: 1024, theme: 'light', auth: true, roles: ['Agent'], checkLogout: true },
      { name: 'shell-admin-1366-light', url: '/admin-panel', width: 1366, height: 768, theme: 'light', auth: true, roles: ['Admin'], checkLogout: true },
      { name: 'shell-admin-1366-dark', url: '/admin-panel', width: 1366, height: 768, theme: 'dark', auth: true, roles: ['Admin'], checkLogout: true },
      { name: 'shell-admin-390-dark', url: '/admin-panel', width: 390, height: 844, theme: 'dark', auth: true, roles: ['Admin'], checkLogout: true },
    ];

    for (const s of scenarios) {
      const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, colorScheme: s.theme });
      const page = await ctx.newPage();
      const consoleErrors = [];
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
      page.on('response', (res) => { if (res.status() === 404) consoleErrors.push(`404: ${res.url()}`); });
      page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
      await setupApi(page, { roles: s.roles, meStatus: s.meStatus ?? 200 });
      await page.addInitScript(({ theme, session, auth }) => {
        if (theme === 'light' || theme === 'dark') localStorage.setItem('supportflow.theme', theme);
        if (auth) localStorage.setItem('sd.session', session);
      }, { theme: s.theme, session: storedSession, auth: s.auth });

      await page.goto(`${BASE}${s.url}`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(180);

      const dims = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        dataTheme: document.documentElement.dataset.theme,
      }));
      let logoutVisible = null;
      if (s.checkLogout) {
        const box = await page.getByRole('button', { name: 'Đăng xuất' }).boundingBox();
        logoutVisible = Boolean(box && box.x >= 0 && box.x + box.width <= s.width + 0.5);
      }
      const contrast = await measureContrast(page);
      await page.screenshot({ path: path.join(outDir, `${s.name}.png`), fullPage: false });
      results.scenarios.push({
        name: s.name,
        overflow: dims.scrollWidth > dims.clientWidth,
        scrollWidth: dims.scrollWidth,
        clientWidth: dims.clientWidth,
        dataTheme: dims.dataTheme,
        logoutVisible,
        contrastChecked: contrast.checked,
        minRatio: contrast.minRatio,
        contrastFails: contrast.fails,
        consoleErrors: s.meStatus === 500 ? consoleErrors.filter((e) => !e.includes('500')) : consoleErrors,
      });
      await ctx.close();
    }

    // Forgot password step 2
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
      const page = await ctx.newPage();
      await setupApi(page);
      await page.goto(`${BASE}/forgot-password`);
      await page.getByLabel('Email').fill('demo@example.invalid');
      await page.getByRole('button', { name: 'Gửi mã OTP' }).click();
      await page.getByLabel('Mã OTP').waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(outDir, 'forgot-step2-1366-light.png') });
      results.checks.forgotStep2 = { ok: true };
      await ctx.close();
    }

    // ChangePasswordModal open + Escape focus restoration + screenshot
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
      const page = await ctx.newPage();
      await setupApi(page, { roles: ['Agent'] });
      await page.addInitScript((s) => {
        localStorage.setItem('supportflow.theme', 'light');
        localStorage.setItem('sd.session', s);
      }, storedSession);
      await page.goto(`${BASE}/agent-workspace`);
      await page.waitForLoadState('networkidle');
      const trigger = page.getByRole('button', { name: 'Đổi mật khẩu' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Đổi mật khẩu' });
      await dialog.waitFor({ state: 'visible' });
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(outDir, 'modal-password-1366-light.png') });
      await dialog.locator('input').first().focus();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForTimeout(150);
      const restored = await trigger.evaluate((el) => document.activeElement === el);
      results.checks.passwordModal = { opened: true, escaped: true, focusRestored: restored };
      await ctx.close();
    }

    // Theme system switch dark -> light
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'dark' });
      const page = await ctx.newPage();
      await setupApi(page, { roles: ['Requester'] });
      await page.addInitScript((s) => {
        localStorage.removeItem('supportflow.theme');
        localStorage.setItem('sd.session', s);
      }, storedSession);
      await page.goto(`${BASE}/`);
      await page.waitForLoadState('networkidle');
      const first = await page.evaluate(() => document.documentElement.dataset.theme);
      await page.emulateMedia({ colorScheme: 'light' });
      await page.waitForTimeout(150);
      const second = await page.evaluate(() => document.documentElement.dataset.theme);
      results.checks.systemThemeSwitch = { first, second, ok: first === 'dark' && second === 'light' };
      await ctx.close();
    }

    // Keyboard focus check on /login and mobile shell
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
      const page = await ctx.newPage();
      await setupApi(page);
      await page.goto(`${BASE}/login`);
      await page.waitForLoadState('networkidle');
      await page.getByLabel('Email').focus();
      await page.keyboard.press('Tab');
      const focusStyle = await page.evaluate(() => {
        const el = document.activeElement;
        const wrap = el?.closest('.ant-input-affix-wrapper');
        const target = wrap ?? el;
        const cs = target ? getComputedStyle(target) : null;
        return { tag: el?.tagName, measured: target?.className || target?.tagName, outlineWidth: cs?.outlineWidth, outlineColor: cs?.outlineColor, outlineOffset: cs?.outlineOffset };
      });
      await page.screenshot({ path: path.join(outDir, 'login-focus-1366-light.png') });
      results.checks.loginFocus = focusStyle;
      await ctx.close();
    }

    // Reduced motion check
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light', reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await setupApi(page, { roles: ['Agent'] });
      await page.addInitScript((s) => {
        localStorage.setItem('supportflow.theme', 'light');
        localStorage.setItem('sd.session', s);
      }, storedSession);
      await page.goto(`${BASE}/agent-workspace`);
      await page.waitForLoadState('networkidle');
      const motion = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const btn = document.querySelector('.app-header-action-btn');
        const link = document.querySelector('.app-shell-brand-link');
        return {
          motionFast: root.getPropertyValue('--motion-fast').trim(),
          motionBase: root.getPropertyValue('--motion-base').trim(),
          btnTransition: btn ? getComputedStyle(btn).transitionDuration : null,
          linkTransition: link ? getComputedStyle(link).transitionDuration : null,
          btnAnimation: btn ? getComputedStyle(btn).animationName : null,
        };
      });
      results.checks.reducedMotion = motion;
      await ctx.close();
    }

    fs.writeFileSync(path.join(outDir, 'measurements.json'), JSON.stringify(results, null, 2));
    const overflows = results.scenarios.filter((s) => s.overflow).map((s) => s.name);
    const logoutFails = results.scenarios.filter((s) => s.logoutVisible === false).map((s) => s.name);
    const contrastFails = results.scenarios.filter((s) => s.contrastFails.length > 0).map((s) => ({ name: s.name, fails: s.contrastFails }));
    const errScenarios = results.scenarios.filter((s) => s.consoleErrors.length > 0).map((s) => ({ name: s.name, errs: s.consoleErrors }));
    console.log(JSON.stringify({ mode, total: results.scenarios.length, overflows, logoutFails, contrastFails, errScenarios, checks: results.checks }, null, 2));
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
