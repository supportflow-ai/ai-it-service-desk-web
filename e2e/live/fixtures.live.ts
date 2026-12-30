import {
  test as base,
  expect,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';

export const LIVE_BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';

export type DemoRole = 'requester' | 'agent' | 'admin';

export interface DemoAccount {
  email: string;
  password: string;
}

const DEFAULT_DEMO_PASSWORD = process.env.E2E_DEMO_PASSWORD || 'Test@1234';

export const DEMO_ACCOUNTS: Record<DemoRole, DemoAccount> = {
  requester: {
    email: process.env.E2E_REQUESTER_EMAIL || 'requester@test.com',
    password: process.env.E2E_REQUESTER_PASSWORD || DEFAULT_DEMO_PASSWORD,
  },
  agent: {
    email: process.env.E2E_AGENT_EMAIL || 'agent@test.com',
    password: process.env.E2E_AGENT_PASSWORD || DEFAULT_DEMO_PASSWORD,
  },
  admin: {
    email: process.env.E2E_ADMIN_EMAIL || 'admin@test.com',
    password: process.env.E2E_ADMIN_PASSWORD || DEFAULT_DEMO_PASSWORD,
  },
};

export const RUN_ID =
  process.env.E2E_RUN_ID || `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function e2eLabel(suffix: string): string {
  return `[${RUN_ID}] ${suffix}`;
}

export interface LiveUser {
  userId: string;
  email: string;
  fullName: string;
  roles: string[];
  departmentId?: string | null;
}

export interface LiveSession {
  token: string;
  refreshToken?: string | null;
  user: LiveUser;
}

interface RegisterResponse extends Omit<LiveSession, 'token'> {
  token: string | null;
  requiresEmailVerification?: boolean;
}

interface MailpitMessageSummary {
  ID?: string;
  Subject?: string;
  Snippet?: string;
  To?: Array<{ Address?: string }>;
}

interface MailpitMessageDetail {
  Text?: string;
  HTML?: string;
}

export interface LiveTicket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  categoryId: string;
  status: number;
  revision: number;
  priority: string | null;
  impact: string | null;
  urgency: string | null;
  requesterId: string;
  assignedToId: string | null;
  supportTeamId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface LivePagedTickets {
  items: LiveTicket[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface LiveRequesterTriageView {
  outcome: number;
  suggestedCategory: number | null;
  categoryConfidence: number | null;
  requiresManualTriage: boolean;
  failureReason: string | null;
}

export interface LiveAgentTriageView {
  outcome: number;
  suggestedCategory: number | null;
  suggestedImpact: number | null;
  suggestedUrgency: number | null;
  categoryScore: number | null;
  impactScore: number | null;
  urgencyScore: number | null;
  categoryConfidence: number | null;
  impactConfidence: number | null;
  urgencyConfidence: number | null;
  requiresManualTriage: boolean;
  failureReason: string | null;
  validationErrors: string[];
  analysisId: string | null;
  analyzedTicketRevision: number | null;
  isStale: boolean;
  decisionStatus: string | null;
}

export interface LiveTriageDecisionResult {
  ticketId: string;
  decision: number;
  appliedToTicket: boolean;
  message: string | null;
}

export interface LiveAiPerformanceReport {
  totalAnalyses: number;
  succeededAnalyses: number;
  failedAnalyses: number;
  acceptedCount: number;
  overriddenCount: number;
  rejectedCount: number;
  pendingCount: number;
  acceptanceRate: number;
  byConfidenceBand: Array<{
    band: string;
    total: number;
    accepted: number;
    overridden: number;
    rejected: number;
    pending: number;
  }>;
}

/** Mã enum TriageDecisionType trên wire Backend. */
export const TRIAGE_DECISION = {
  Accept: 1,
  Override: 2,
  Reject: 3,
} as const;

/** Mã enum Impact / Urgency trên wire Backend. */
export const LEVEL_CODE = {
  Low: 0,
  Medium: 1,
  High: 2,
} as const;

/** Mã enum TriageOutcome trên wire Backend. */
export const TRIAGE_OUTCOME = {
  Success: 0,
  Unavailable: 1,
  Timeout: 2,
  InvalidResponse: 3,
  ValidationFailed: 4,
} as const;

const sessionCache = new Map<DemoRole, LiveSession>();
type StoredState = Awaited<ReturnType<BrowserContext['storageState']>>;
const browserStateCache = new Map<DemoRole, StoredState>();

export function setBrowserState(role: DemoRole, state: StoredState): void {
  browserStateCache.set(role, state);
}

/**
 * Tạo `BrowserContext` đã đăng nhập sẵn cho `role` (chỉ login UI thật đúng 1 lần mỗi vai trò
 * trong cả lượt chạy để tránh chạm `EmailPermitLimit = 10 / 900s` của Backend).
 * Không ghi cookie/session xuống đĩa.
 */
export async function openAuthenticatedPage(
  browser: Browser,
  role: DemoRole,
  targetPath: string,
  expectedUrlPattern: RegExp,
): Promise<{ context: BrowserContext; page: Page }> {
  let state = browserStateCache.get(role);
  if (!state) {
    const loginContext = await browser.newContext({ baseURL: LIVE_BASE_URL });
    const loginPage = await loginContext.newPage();
    try {
      await loginViaUi(loginPage, role, expectedUrlPattern, targetPath);
      state = await loginContext.storageState();
      browserStateCache.set(role, state);
      return { context: loginContext, page: loginPage };
    } catch (error) {
      await loginContext.close();
      throw error;
    }
  }

  const context = await browser.newContext({ baseURL: LIVE_BASE_URL, storageState: state });
  const page = await context.newPage();
  await page.goto(targetPath);
  await expect(page).toHaveURL(expectedUrlPattern);
  return { context, page };
}

export function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export function apiUrl(path: string): string {
  return `${LIVE_BASE_URL}${path}`;
}

export async function apiLoginRaw(
  request: APIRequestContext,
  account: DemoAccount,
) {
  return request.post(apiUrl('/api/auth/login'), {
    data: { email: account.email, password: account.password },
  });
}

export async function apiLogin(
  request: APIRequestContext,
  role: DemoRole,
  options?: { forceRefresh?: boolean },
): Promise<LiveSession> {
  const cached = sessionCache.get(role);
  if (cached && !options?.forceRefresh) return cached;

  const account = DEMO_ACCOUNTS[role];
  const response = await apiLoginRaw(request, account);
  expect(
    response.ok(),
    `Đăng nhập API thất bại cho vai trò "${role}" (HTTP ${response.status()})`,
  ).toBe(true);
  const body = (await response.json()) as LiveSession;
  expect(typeof body.token).toBe('string');
  expect(body.token.length).toBeGreaterThan(10);
  sessionCache.set(role, body);
  return body;
}

export interface CreateTicketInput {
  title: string;
  description: string;
  categoryId: string;
  idempotencyKey?: string;
}

export async function createLiveTicket(
  request: APIRequestContext,
  token: string,
  input: CreateTicketInput,
): Promise<LiveTicket> {
  const headers: Record<string, string> = authHeaders(token);
  if (input.idempotencyKey) headers['Idempotency-Key'] = input.idempotencyKey;

  const response = await request.post(apiUrl('/api/tickets'), {
    headers,
    data: {
      title: input.title,
      description: input.description,
      categoryId: input.categoryId,
    },
  });
  expect(response.status(), `POST /api/tickets thất bại (HTTP ${response.status()})`).toBe(201);
  return (await response.json()) as LiveTicket;
}

export async function getLiveTicket(
  request: APIRequestContext,
  token: string,
  ticketId: string,
): Promise<LiveTicket> {
  const response = await request.get(apiUrl(`/api/tickets/${ticketId}`), {
    headers: authHeaders(token),
  });
  expect(response.status(), `GET /api/tickets/${ticketId} thất bại`).toBe(200);
  return (await response.json()) as LiveTicket;
}

export async function updateLiveTicket(
  request: APIRequestContext,
  token: string,
  ticketId: string,
  body: { title: string; description: string; categoryId: string; expectedRevision: number },
): Promise<LiveTicket> {
  const response = await request.post(apiUrl(`/api/tickets/${ticketId}/update`), {
    headers: authHeaders(token),
    data: body,
  });
  expect(response.status(), `POST /api/tickets/${ticketId}/update thất bại`).toBe(200);
  return (await response.json()) as LiveTicket;
}

export async function triggerAiAnalyze(
  request: APIRequestContext,
  token: string,
  ticketId: string,
): Promise<LiveAgentTriageView> {
  const response = await request.post(apiUrl(`/api/tickets/${ticketId}/ai-analyze`), {
    headers: authHeaders(token),
  });
  expect(
    response.status(),
    `POST /api/tickets/${ticketId}/ai-analyze thất bại (HTTP ${response.status()})`,
  ).toBe(200);
  return (await response.json()) as LiveAgentTriageView;
}

export async function getTicketTriage(
  request: APIRequestContext,
  token: string,
  ticketId: string,
): Promise<LiveAgentTriageView> {
  const response = await request.get(apiUrl(`/api/tickets/${ticketId}/triage`), {
    headers: authHeaders(token),
  });
  expect(response.status(), `GET /api/tickets/${ticketId}/triage thất bại`).toBe(200);
  return (await response.json()) as LiveAgentTriageView;
}

export interface DecisionRequestPayload {
  decision: number;
  expectedRevision?: number;
  analysisId?: string;
  impact?: number;
  urgency?: number;
  categoryId?: string;
  reason?: string;
}

export async function postTriageDecision(
  request: APIRequestContext,
  token: string,
  ticketId: string,
  payload: DecisionRequestPayload,
) {
  return request.post(apiUrl(`/api/tickets/${ticketId}/triage/decision`), {
    headers: authHeaders(token),
    data: payload,
  });
}

export async function getAiPerformance(
  request: APIRequestContext,
  token: string,
): Promise<LiveAiPerformanceReport> {
  const response = await request.get(apiUrl('/api/reports/ai-performance'), {
    headers: authHeaders(token),
  });
  expect(response.status(), `GET /api/reports/ai-performance thất bại`).toBe(200);
  return (await response.json()) as LiveAiPerformanceReport;
}

export async function tryCancelTicket(
  request: APIRequestContext,
  token: string,
  ticketId: string,
  expectedRevision?: number,
): Promise<void> {
  const query = expectedRevision ? `?expectedRevision=${expectedRevision}` : '';
  await request.post(apiUrl(`/api/tickets/${ticketId}/cancel${query}`), {
    headers: authHeaders(token),
  }).catch(() => undefined);
}

/**
 * Đăng ký một tài khoản tạm thời mới gắn prefix `e2e-<runId>` để test
 * register/change-password/refresh-revoke/assign-roles/lock-unlock mà không
 * bao giờ làm khóa hoặc đổi quyền 3 tài khoản demo.
 */
export async function registerTempUser(
  request: APIRequestContext,
  tag: string,
  options?: { password?: string; fullName?: string; roleHint?: string },
): Promise<{ session: LiveSession; email: string; password: string }> {
  const suffix = Math.random().toString(36).slice(2, 6);
  const email = `${RUN_ID}-${tag}-${suffix}@example.test`.toLowerCase();
  const password = options?.password ?? 'TempPass@1234!';
  const fullName = options?.fullName ?? e2eLabel(`User ${tag}`);

  const res = await request.post(apiUrl('/api/auth/register'), {
    data: {
      email,
      password,
      fullName,
      ...(options?.roleHint ? { role: options.roleHint } : {}),
    },
  });
  expect(res.status(), `POST /api/auth/register thất bại cho "${tag}" (HTTP ${res.status()})`).toBe(201);
  const regBody = (await res.json()) as RegisterResponse;
  if (typeof regBody.token === 'string') {
    return { session: { ...regBody, token: regBody.token }, email, password };
  }

  expect(regBody.requiresEmailVerification).toBe(true);
  const mailpitUrl = (process.env.E2E_MAILPIT_URL ?? 'http://127.0.0.1:8025').replace(/\/$/, '');
  const deadline = Date.now() + 20_000;
  let verificationMessage: MailpitMessageSummary | undefined;
  let mailpitError = '';

  while (Date.now() < deadline && !verificationMessage) {
    try {
      const messagesResponse = await request.get(`${mailpitUrl}/api/v1/messages`, { timeout: 2_000 });
      if (!messagesResponse.ok()) {
        mailpitError = `Mailpit returned HTTP ${messagesResponse.status()}`;
      } else {
        mailpitError = '';
        const messages = (await messagesResponse.json()) as { messages?: MailpitMessageSummary[] };
        verificationMessage = messages.messages?.find((message) => {
          const recipientMatches = message.To?.some((recipient) => recipient.Address?.toLowerCase() === email);
          const verificationContent = message.Subject || message.Snippet || '';
          return recipientMatches && /verif|xác thực|xac thuc/i.test(verificationContent);
        });
      }
    } catch (error) {
      mailpitError = error instanceof Error ? error.message : String(error);
    }

    if (!verificationMessage) await new Promise((resolve) => setTimeout(resolve, 500));
  }

  if (!verificationMessage?.ID) {
    throw new Error(
      `No email verification message arrived for ${email} within 20 seconds. Check E2E_MAILPIT_URL and that ServiceDesk.Worker is running.${mailpitError ? ` Last Mailpit error: ${mailpitError}` : ''}`,
    );
  }

  const detailResponse = await request.get(`${mailpitUrl}/api/v1/message/${verificationMessage.ID}`);
  expect(detailResponse.status(), 'Mailpit message detail request failed').toBe(200);
  const detail = (await detailResponse.json()) as MailpitMessageDetail;
  const code = detail.Text?.match(/\b\d{6}\b/)?.[0] ?? detail.HTML?.match(/\b\d{6}\b/)?.[0];
  expect(code, `No six-digit verification code found in the Mailpit message for ${email}`).toBeTruthy();

  const verifyResponse = await request.post(apiUrl('/api/auth/verify-email'), {
    data: { email, code },
  });
  expect(verifyResponse.status(), 'POST /api/auth/verify-email failed').toBe(200);

  const loginResponse = await request.post(apiUrl('/api/auth/login'), {
    data: { email, password },
  });
  expect(loginResponse.status(), 'POST /api/auth/login failed after email verification').toBe(200);
  const loginSession = (await loginResponse.json()) as LiveSession;
  expect(typeof loginSession.token).toBe('string');
  return { session: loginSession, email, password };
}

/** Sinh mã ngắn viết hoa duy nhất cho Department / SupportTeam. */
export function uniqueCode(prefix: string): string {
  const stamp = Date.now().toString(36).slice(-5).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}_${stamp}${rand}`;
}

/**
 * Điều hướng tới `targetPath` (nếu chưa đăng nhập sẽ về `/login`), đăng nhập qua UI,
 * chờ phản hồi `POST /api/auth/login` và xác nhận quay về đúng trang đích.
 * Không dùng `waitForTimeout` cố định.
 */
export async function loginViaUi(
  page: Page,
  role: DemoRole,
  expectedUrlPattern: RegExp,
  targetPath?: string,
): Promise<void> {
  const account = DEMO_ACCOUNTS[role];
  await page.goto(targetPath ?? '/login');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email', { exact: true }).fill(account.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(account.password);
  const loginResponse = page.waitForResponse(
    (res) => res.url().endsWith('/api/auth/login') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  const res = await loginResponse;
  expect(res.status(), `UI login thất bại cho vai trò "${role}" (HTTP ${res.status()})`).toBe(200);
  await expect(page).toHaveURL(expectedUrlPattern);
}

export const test = base;
export { expect };
