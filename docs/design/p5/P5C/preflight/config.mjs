import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HARNESS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HARNESS_DIR, '../../../../..');

/**
 * Authoritative runtime constants verified against:
 * - src/app/providers/themeMode.ts (THEME_STORAGE_KEY = 'supportflow.theme')
 * - src/app/providers/ThemeModeProvider.tsx (THEME_COLORS: light '#216647', dark '#101311')
 * - src/features/auth/lib/sessionStore.ts (session key 'sd.session')
 *
 * NOTE: docs/design/s0-harness-recovery incorrectly used 'sd.themeMode' and '#101827'.
 */
export const THEME_STORAGE_KEY = 'supportflow.theme';
export const SESSION_STORAGE_KEY = 'sd.session';
export const THEME_COLORS = Object.freeze({
  light: '#216647',
  dark: '#101311',
});

export const DEFAULT_PORT = 4191;
export const DEFAULT_TIMEOUT_MS = 60_000;
export const DEFAULT_OUT_BASE = path.join(HARNESS_DIR, 'runs');
export const PROTECTED_EVIDENCE_SEGMENTS = Object.freeze([
  's0-harness-recovery',
  's0-final-acceptance',
  's0-final-astra',
  's0-final-luna',
  's0-final-recheck',
  's0-fix-evidence',
  's0-fix-round2-evidence',
  's0-independent-acceptance-evidence-2026-12-23',
  's0-live-recheck',
  's0-test01-extra',
  's1-design-tokens-evidence',
  's1-independent-review',
  's2-independent-review',
  's2-shared-components',
  's3-independent-review',
  's3-landing',
  's4-s6-independent-review',
  's4-shell-auth',
  's5-tickets-ai',
  's6-admin-knowledge-reports',
  's7-final-integration',
  'shared-mascot-contract-fix',
  'baseline-before-d89bcabc',
  'p0-p4-copilot-audit',
  'p0-p4-final-evidence',
  'p0-p4-final-evidence-round2',
  'p0-p4-fix-round1-evidence',
  'p2b-after-evidence',
]);

export const STANDARD_VIEWPORTS = Object.freeze([
  Object.freeze({ width: 360, height: 800, label: '360x800' }),
  Object.freeze({ width: 390, height: 844, label: '390x844' }),
  Object.freeze({ width: 768, height: 1024, label: '768x1024' }),
  Object.freeze({ width: 1024, height: 768, label: '1024x768' }),
  Object.freeze({ width: 1366, height: 768, label: '1366x768' }),
  Object.freeze({ width: 1440, height: 900, label: '1440x900' }),
  Object.freeze({ width: 1920, height: 1080, label: '1920x1080' }),
]);

export const VIEWPORT_PRESETS = Object.freeze({
  all: STANDARD_VIEWPORTS,
  mobile: STANDARD_VIEWPORTS.filter((v) => v.width <= 390),
  desktop: STANDARD_VIEWPORTS.filter((v) => v.width >= 1366 && v.width <= 1440),
  smoke: STANDARD_VIEWPORTS.filter((v) => [390, 1366, 1440].includes(v.width)),
});

export const ALL_THEMES = Object.freeze(['light', 'dark', 'system']);
export const BINARY_THEMES = Object.freeze(['light', 'dark']);
export const ALL_SUITES = Object.freeze(['matrix', 'routes', 'escape', 'sla-scroll', 'a11y']);

export const MATRIX_ROLES = Object.freeze([
  Object.freeze({ role: 'Requester', path: '/requester-dashboard/tickets', expectedHeading: 'Yêu cầu hỗ trợ của tôi' }),
  Object.freeze({ role: 'Agent', path: '/agent-workspace', expectedHeading: 'Hàng đợi xử lý' }),
  Object.freeze({ role: 'Admin', path: '/admin-panel', expectedHeading: 'Quản trị người dùng' }),
]);

export const SYNTHETIC_IDS = Object.freeze({
  USER_ID: '00000000-0000-0000-0000-000000000001',
  ADMIN_USER_TARGET_ID: '00000000-0000-0000-0000-000000000003',
  AGENT_ID: '00000000-0000-0000-0000-000000000005',
  AGENT_ID_2: '00000000-0000-0000-0000-000000000006',
  OTHER_REQUESTER_ID: '00000000-0000-0000-0000-000000000009',
  TICKET_A_ID: '10000000-0000-0000-0000-000000000001',
  TICKET_B_ID: '10000000-0000-0000-0000-000000000002',
  OWN_DRAFT_ID: '40000000-0000-0000-0000-000000000001',
  PUBLISHED_ARTICLE_ID: '40000000-0000-0000-0000-000000000002',
  VPN_ARTICLE_ID: '40000000-0000-0000-0000-000000000042',
  TRIAGE_TEAM_ID: '00000000-0000-0000-0000-000000000501',
  NET_TEAM_ID: '00000000-0000-0000-0000-000000000502',
  DEPT_IT_ID: '00000000-0000-0000-0000-000000000701',
  ANALYSIS_ID: '00000000-0000-0000-0000-0000000000c1',
});

/**
 * 17 core routes (x2 themes = 34 checks) aligned with src/app/router/routeConfig.ts
 * and docs/design/s0-harness-recovery/routes-34.spec.ts.
 */
export const CORE_ROUTES = Object.freeze([
  Object.freeze({ role: 'Guest', route: '/', expectedPath: '/', label: 'Landing', expectedHeading: 'Gửi yêu cầu IT' }),
  Object.freeze({ role: 'Guest', route: '/login', expectedPath: '/login', label: 'Login', expectedHeading: 'Đăng nhập' }),
  Object.freeze({ role: 'Guest', route: '/register', expectedPath: '/register', label: 'Register', expectedHeading: 'Đăng ký' }),
  Object.freeze({ role: 'Guest', route: '/forgot-password', expectedPath: '/forgot-password', label: 'ForgotPassword', expectedHeading: 'Quên mật khẩu' }),
  Object.freeze({ role: 'Requester', route: '/tickets/new', expectedPath: '/tickets/new', label: 'CreateTicket', expectedHeading: 'Tạo yêu cầu' }),
  Object.freeze({ role: 'Requester', route: '/requester-dashboard/tickets', expectedPath: '/requester-dashboard/tickets', label: 'RequesterTickets', expectedHeading: 'Yêu cầu hỗ trợ của tôi' }),
  Object.freeze({ role: 'Requester', route: `/requester-dashboard/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, expectedPath: `/requester-dashboard/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, label: 'RequesterTicketDetail', expectedHeading: 'Ticket A' }),
  Object.freeze({ role: 'Agent', route: '/agent-workspace', expectedPath: '/agent-workspace', label: 'AgentQueue', expectedHeading: 'Hàng đợi xử lý' }),
  Object.freeze({ role: 'Agent', route: `/agent-workspace/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, expectedPath: `/agent-workspace/tickets/${SYNTHETIC_IDS.TICKET_A_ID}`, label: 'AgentTicketWorkspace', expectedHeading: 'Ticket A' }),
  Object.freeze({ role: 'Agent', route: '/knowledge', expectedPath: '/knowledge', label: 'KnowledgeSearch', expectedHeading: 'Kho tri thức' }),
  Object.freeze({ role: 'Agent', route: `/knowledge/${SYNTHETIC_IDS.PUBLISHED_ARTICLE_ID}`, expectedPath: `/knowledge/${SYNTHETIC_IDS.PUBLISHED_ARTICLE_ID}`, label: 'PublishedArticle', expectedHeading: 'Đổi mật khẩu email' }),
  Object.freeze({ role: 'Agent', route: '/knowledge/manage', expectedPath: '/knowledge/manage', label: 'KnowledgeAdmin', expectedHeading: 'Kho tri thức' }),
  Object.freeze({ role: 'Agent', route: '/knowledge/manage/new', expectedPath: '/knowledge/manage/new', label: 'NewArticle', expectedHeading: 'Viết bài mới' }),
  Object.freeze({ role: 'Admin', route: '/admin-panel', expectedPath: '/admin-panel', label: 'AdminUsers', expectedHeading: 'Quản trị người dùng' }),
  Object.freeze({ role: 'Admin', route: '/departments', expectedPath: '/departments', label: 'Departments', expectedHeading: 'Quản lý phòng ban' }),
  Object.freeze({ role: 'Admin', route: '/support-teams', expectedPath: '/support-teams', label: 'SupportTeams', expectedHeading: 'Quản lý đội hỗ trợ' }),
  Object.freeze({ role: 'Admin', route: '/reports', expectedPath: '/reports', label: 'Reports', expectedHeading: 'Báo cáo' }),
]);

/**
 * 5 extra routes (x2 themes = 10 checks) reported separately from the 34-route baseline.
 */
export const EXTRA_ROUTES = Object.freeze([
  Object.freeze({ role: 'Requester', route: '/', expectedPath: '/', label: 'RequesterHome', expectedHeading: 'Xin chào' }),
  Object.freeze({ role: 'Agent', route: `/knowledge/manage/${SYNTHETIC_IDS.OWN_DRAFT_ID}`, expectedPath: `/knowledge/manage/${SYNTHETIC_IDS.OWN_DRAFT_ID}`, label: 'ArticleDetailManage', expectedHeading: 'Kết nối VPN' }),
  Object.freeze({ role: 'Agent', route: `/knowledge/manage/${SYNTHETIC_IDS.OWN_DRAFT_ID}/edit`, expectedPath: `/knowledge/manage/${SYNTHETIC_IDS.OWN_DRAFT_ID}/edit`, label: 'EditArticleManage', expectedHeading: 'Sửa bản nháp' }),
  Object.freeze({ role: 'Guest', route: '/403', expectedPath: '/403', label: 'Forbidden', expectedHeading: 'Không có quyền truy cập' }),
  Object.freeze({ role: 'Guest', route: '/does-not-exist-p5c', expectedPath: '/does-not-exist-p5c', label: 'NotFound', expectedHeading: 'Không tìm thấy trang' }),
]);

export function isLoopbackHostname(hostname) {
  const normalized = String(hostname || '').toLowerCase();
  return normalized === '127.0.0.1' || normalized === 'localhost' || normalized === '::1' || normalized === '[::1]';
}

export function validateLoopbackBaseUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid --base-url: "${rawUrl}" is not a valid URL.`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Invalid --base-url protocol "${parsed.protocol}": only http/https loopback URLs are allowed.`);
  }
  if (!isLoopbackHostname(parsed.hostname)) {
    throw new Error(`Refusing non-loopback URL "${rawUrl}" (hostname "${parsed.hostname}"). P5C fixture harness only allows 127.0.0.1, localhost, or [::1].`);
  }
  return parsed.origin;
}

export function parsePort(rawPort) {
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`Invalid --port "${rawPort}": must be an integer between 1024 and 65535.`);
  }
  return port;
}

export function parseThemes(rawTheme) {
  const value = String(rawTheme || 'all').trim().toLowerCase();
  if (value === 'all') return [...ALL_THEMES];
  const parts = value.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) throw new Error('Invalid --theme: empty list.');
  for (const part of parts) {
    if (!ALL_THEMES.includes(part)) {
      throw new Error(`Invalid --theme "${part}": expected light, dark, system, or all.`);
    }
  }
  return [...new Set(parts)];
}

export function parseViewports(rawViewports) {
  const value = String(rawViewports || 'all').trim().toLowerCase();
  if (value in VIEWPORT_PRESETS) return [...VIEWPORT_PRESETS[value]];
  const parts = value.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) throw new Error('Invalid --viewports: empty list.');
  return parts.map((item) => {
    const m = /^(\d{3,4})x(\d{3,4})$/.exec(item);
    if (!m) {
      throw new Error(`Invalid viewport "${item}": use preset (all|mobile|desktop|smoke) or WxH (e.g. 1366x768).`);
    }
    const width = Number(m[1]);
    const height = Number(m[2]);
    if (width < 320 || width > 3840 || height < 480 || height > 2160) {
      throw new Error(`Viewport "${item}" out of supported bounds (320-3840 x 480-2160).`);
    }
    return { width, height, label: `${width}x${height}` };
  });
}

export function parseSuites(rawSuites) {
  const value = String(rawSuites || 'all').trim().toLowerCase();
  if (value === 'all') return [...ALL_SUITES];
  const parts = value.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) throw new Error('Invalid --suites: empty list.');
  for (const part of parts) {
    if (!ALL_SUITES.includes(part)) {
      throw new Error(`Invalid --suites entry "${part}": expected one of ${ALL_SUITES.join(', ')}, or all.`);
    }
  }
  return [...new Set(parts)];
}

export function validateOutDir(rawOutDir) {
  const resolved = path.resolve(rawOutDir);
  const normalized = resolved.replace(/\\/g, '/').toLowerCase();
  const designRoot = path.join(REPO_ROOT, 'docs/design').replace(/\\/g, '/').toLowerCase();
  for (const segment of PROTECTED_EVIDENCE_SEGMENTS) {
    const protectedPath = `${designRoot}/${segment.toLowerCase()}`;
    if (normalized === protectedPath || normalized.startsWith(`${protectedPath}/`)) {
      throw new Error(`Refusing to write into protected historical evidence directory: "${resolved}".`);
    }
  }
  return resolved;
}

export function formatRunTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

export function sanitizeSlug(input) {
  return String(input || 'root')
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'root';
}

export function buildScreenshotName({ suite, role, routeLabel, route, width, height, theme, state }) {
  const parts = [
    sanitizeSlug(suite),
    sanitizeSlug(role || 'guest'),
    sanitizeSlug(routeLabel || route || 'root'),
    `${width}x${height}`,
    sanitizeSlug(theme || 'light'),
  ];
  if (state) parts.push(sanitizeSlug(state));
  return `${parts.join('__')}.png`;
}

export function printHelp() {
  return `SupportFlow P5C Reusable UI Harness (loopback fixture-only)

Usage:
  node docs/design/p5/P5C/preflight/run-p5c-harness.mjs [options]

Options:
  --base-url <url>      Loopback origin only (e.g. http://127.0.0.1:4191). Implies --no-server if specified.
  --port <num>          Preview server loopback port (default: ${DEFAULT_PORT}, env: P5C_PORT).
  --out-dir <path>      Output directory for JSON/PNG (default: runs/<UTC-timestamp>, env: P5C_OUT_DIR).
                        Refuses historical evidence directories (s0..s7, baseline, p0-p4).
  --theme <spec>        light | dark | system | all | comma list (default: all, env: P5C_THEME).
  --viewports <spec>    all | mobile | desktop | smoke | WxH,... (default: all, env: P5C_VIEWPORTS).
  --suites <spec>       all | comma list of: ${ALL_SUITES.join(', ')} (default: all, env: P5C_SUITES).
  --dist-dir <path>     Built dist directory served by vite preview (default: dist).
  --no-server           Do not spawn vite preview; connect to --base-url / http://127.0.0.1:<port>.
  --reuse-server        Allow reusing an already running loopback preview server.
  --no-screenshots      Skip PNG capture (JSON probes only).
  --timeout-ms <num>    Per-navigation / server timeout in ms (default: ${DEFAULT_TIMEOUT_MS}).
  --expect-node <ver>   Warn or fail if process.version differs (e.g. v22.24.0).
  --strict-node         Exit non-zero if --expect-node does not match.
  --dry-run             Validate options, loopback policy, route catalog, and fixture manifest without launching browser.
  --help, -h            Show this help.
`;
}

export function parseCliArgs(argv = process.argv.slice(2), env = process.env) {
  const opts = {
    baseUrl: env.P5C_BASE_URL ?? null,
    port: env.P5C_PORT ?? String(DEFAULT_PORT),
    outDir: env.P5C_OUT_DIR ?? null,
    theme: env.P5C_THEME ?? 'all',
    viewports: env.P5C_VIEWPORTS ?? 'all',
    suites: env.P5C_SUITES ?? 'all',
    distDir: env.P5C_DIST_DIR ?? 'dist',
    noServer: false,
    reuseServer: false,
    screenshots: true,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    expectNode: env.P5C_EXPECT_NODE ?? 'v22.24.0',
    strictNode: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const nextValue = (flag) => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${flag}.`);
      i++;
      return argv[i];
    };
    const [flag, inlineVal] = arg.includes('=') ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)] : [arg, undefined];
    const val = () => (inlineVal !== undefined ? inlineVal : nextValue(flag));

    switch (flag) {
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--base-url':
        opts.baseUrl = val();
        break;
      case '--port':
        opts.port = val();
        break;
      case '--out-dir':
        opts.outDir = val();
        break;
      case '--theme':
        opts.theme = val();
        break;
      case '--viewports':
        opts.viewports = val();
        break;
      case '--suites':
        opts.suites = val();
        break;
      case '--dist-dir':
        opts.distDir = val();
        break;
      case '--no-server':
        opts.noServer = true;
        break;
      case '--reuse-server':
        opts.reuseServer = true;
        break;
      case '--no-screenshots':
        opts.screenshots = false;
        break;
      case '--timeout-ms':
        opts.timeoutMs = Number(val());
        break;
      case '--expect-node':
        opts.expectNode = val();
        break;
      case '--strict-node':
        opts.strictNode = true;
        break;
      case '--dry-run':
        opts.dryRun = true;
        break;
      default:
        throw new Error(`Unknown argument "${arg}". Run with --help for usage.`);
    }
  }

  if (opts.help) return { help: true };

  const port = parsePort(opts.port);
  const explicitBaseUrl = Boolean(opts.baseUrl);
  const baseUrl = validateLoopbackBaseUrl(opts.baseUrl ?? `http://127.0.0.1:${port}`);
  const parsedUrl = new URL(baseUrl);
  const effectivePort = parsedUrl.port ? parsePort(parsedUrl.port) : port;
  const themes = parseThemes(opts.theme);
  const viewports = parseViewports(opts.viewports);
  const suites = parseSuites(opts.suites);
  const outDir = validateOutDir(opts.outDir ?? path.join(DEFAULT_OUT_BASE, formatRunTimestamp()));
  const distDir = path.resolve(REPO_ROOT, opts.distDir);

  if (!Number.isFinite(opts.timeoutMs) || opts.timeoutMs < 1_000 || opts.timeoutMs > 300_000) {
    throw new Error(`Invalid --timeout-ms "${opts.timeoutMs}": must be between 1000 and 300000.`);
  }

  return {
    help: false,
    baseUrl,
    port: effectivePort,
    spawnServer: !opts.noServer && !explicitBaseUrl,
    reuseServer: opts.reuseServer,
    outDir,
    shotsDir: path.join(outDir, 'screenshots'),
    distDir,
    themes,
    viewports,
    suites,
    screenshots: opts.screenshots,
    timeoutMs: opts.timeoutMs,
    expectNode: opts.expectNode,
    strictNode: opts.strictNode,
    dryRun: opts.dryRun,
  };
}
