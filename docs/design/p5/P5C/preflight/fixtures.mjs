import { SYNTHETIC_IDS, isLoopbackHostname } from './config.mjs';

export function proof(digit = 'A', id = 'a') {
  return `web-${id.repeat(32)}.${digit.repeat(64)}`;
}

export function storedSession() {
  return JSON.stringify({ v: 1, id: 'a'.repeat(32), token: proof(), refreshToken: null });
}

export function allowedActionsFor(roles, userId, ticket) {
  const staff = roles.includes('Agent') || roles.includes('Admin');
  const assignedToMe = ticket.assignedToId === userId;
  const open = ticket.status !== 5 && ticket.status !== 6 && ticket.status !== 7;
  return {
    claim: staff && ticket.assignedToId === null && (ticket.status === 0 || ticket.status === 1),
    resolve: staff && assignedToMe && ticket.status === 2,
    pend: staff && assignedToMe && ticket.status === 2,
    resume: staff && assignedToMe && (ticket.status === 3 || ticket.status === 4),
    assign: staff && open,
    unassign: staff && ticket.assignedToId !== null && open,
    transfer: staff && open,
    update: open && (staff || ticket.requesterId === userId),
    reopen: ticket.status === 5,
    close: ticket.status === 5 && (staff || ticket.requesterId === userId),
    cancel: open && ticket.requesterId === userId,
  };
}

export function buildUser(overrides = {}) {
  return {
    userId: SYNTHETIC_IDS.USER_ID,
    fullName: 'Synthetic Tester',
    email: 'synthetic@example.invalid',
    roles: ['Requester'],
    ...overrides,
  };
}

export function buildTicket(overrides = {}) {
  return {
    id: SYNTHETIC_IDS.TICKET_A_ID,
    ticketNumber: 'IT-2026-0001',
    title: 'Ticket A',
    description: 'Mô tả sự cố A đầy đủ phục vụ kiểm thử P5C.',
    categoryId: 'NET',
    status: 1,
    createdAt: '2026-10-19T00:00:00Z',
    requesterDepartmentId: null,
    supportTeamId: SYNTHETIC_IDS.TRIAGE_TEAM_ID,
    requesterId: SYNTHETIC_IDS.OTHER_REQUESTER_ID,
    assignedToId: null,
    revision: 7,
    priority: 'P3',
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
    ...overrides,
  };
}

export function buildArticle(overrides = {}) {
  return {
    id: SYNTHETIC_IDS.OWN_DRAFT_ID,
    title: 'Kết nối VPN khi làm việc từ xa',
    content: '## Cài đặt\n\nTải ứng dụng VPN nội bộ và đăng nhập.\n\n## Khắc phục sự cố\n\nKiểm tra kết nối mạng.',
    tags: ['vpn', 'mang'],
    status: 0,
    version: 1,
    revision: 1,
    authorId: SYNTHETIC_IDS.USER_ID,
    createdAt: '2026-11-01T08:00:00Z',
    updatedAt: '2026-11-01T08:00:00Z',
    publishedAt: null,
    archivedAt: null,
    ...overrides,
  };
}

export function createDefaultFixtureData() {
  const user = buildUser();
  const namedAgent = { userId: SYNTHETIC_IDS.AGENT_ID, fullName: 'Trần Thị Bình' };
  const agentDirectory = [namedAgent, { userId: SYNTHETIC_IDS.AGENT_ID_2, fullName: null }];
  const ticketA = buildTicket({
    status: 2,
    assignedToId: user.userId,
    supportTeamId: SYNTHETIC_IDS.TRIAGE_TEAM_ID,
  });
  const ticketB = buildTicket({
    id: SYNTHETIC_IDS.TICKET_B_ID,
    ticketNumber: 'IT-2026-0002',
    title: 'Không mở được cổng báo cáo nội bộ sau khi cập nhật trình duyệt',
    description: 'Kiểm tra cuộn ngang có chủ đích trên bảng hàng đợi SLA tại 1366 px.',
    status: 1,
    priority: 'P1',
    assignedToId: null,
    supportTeamId: SYNTHETIC_IDS.NET_TEAM_ID,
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
  });
  const ownDraft = buildArticle();
  const othersPublished = buildArticle({
    id: SYNTHETIC_IDS.PUBLISHED_ARTICLE_ID,
    title: 'Đổi mật khẩu email',
    status: 1,
    authorId: namedAgent.userId,
    tags: ['mail', 'password'],
    publishedAt: '2026-11-03T08:00:00Z',
  });
  const vpnArticle = buildArticle({
    id: SYNTHETIC_IDS.VPN_ARTICLE_ID,
    title: 'Hướng dẫn cài đặt VPN nội bộ',
    status: 1,
    authorId: namedAgent.userId,
    tags: ['vpn', 'mạng'],
    publishedAt: '2026-11-05T08:00:00Z',
  });
  const supportTeams = [
    {
      id: SYNTHETIC_IDS.TRIAGE_TEAM_ID,
      code: 'TRIAGE',
      name: 'Hàng đợi phân loại chung (Triage)',
      isTriageQueue: true,
      isActive: true,
      members: [],
    },
    {
      id: SYNTHETIC_IDS.NET_TEAM_ID,
      code: 'NET',
      name: 'Mạng & Hạ tầng',
      isTriageQueue: false,
      isActive: true,
      members: [{ userId: namedAgent.userId, displayName: namedAgent.fullName, isLead: true }],
    },
  ];
  const adminUsers = [
    {
      userId: SYNTHETIC_IDS.ADMIN_USER_TARGET_ID,
      fullName: 'Agent One',
      email: 'agent.one@example.invalid',
      roles: ['Requester', 'Agent'],
      isActive: true,
      isLockedOut: false,
      version: 'v1',
    },
  ];
  const departments = [
    { id: SYNTHETIC_IDS.DEPT_IT_ID, code: 'IT', name: 'Công nghệ thông tin', description: 'Vận hành hệ thống nội bộ' },
  ];
  const reports = {
    sla: {
      totalTickets: 12,
      resolvedTickets: 9,
      firstResponseComplianceRate: 0.85,
      resolutionComplianceRate: 0.78,
      averageMttaMinutes: 14.5,
      averageMttrMinutes: 120.2,
      firstResponseBreachedCount: 2,
      resolutionBreachedCount: 1,
    },
    distribution: {
      byStatus: { Submitted: 3, InProgress: 4, Resolved: 5 },
      byPriority: { P1: 1, P2: 3, P3: 6, P4: 2 },
      byCategory: { NET: 5, VPN: 4, MAIL: 3 },
      byAssignee: [
        { agentId: namedAgent.userId, agentName: namedAgent.fullName, activeTicketCount: 3, resolvedTicketCount: 6 },
      ],
    },
    ai: {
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
  };
  const triage = {
    decisionStatus: 'Pending',
    isStale: false,
    analysisId: SYNTHETIC_IDS.ANALYSIS_ID,
  };

  return {
    user,
    namedAgent,
    agentDirectory,
    tickets: [ticketA, ticketB],
    articles: [ownDraft, othersPublished, vpnArticle],
    supportTeams,
    adminUsers,
    departments,
    reports,
    triage,
  };
}

export function articlePage(items, page = 1, pageSize = 10, totalCount = items.length) {
  return {
    items,
    page,
    pageSize,
    totalCount,
    totalPages: Math.ceil(totalCount / pageSize),
  };
}

export function verifyFixtureManifest(data = createDefaultFixtureData()) {
  const missing = [];
  if (!data?.user?.userId) missing.push('user.userId');
  if (!Array.isArray(data?.tickets) || data.tickets.length === 0) missing.push('tickets[]');
  if (!Array.isArray(data?.articles) || data.articles.length < 2) missing.push('articles[draft,published]');
  if (!Array.isArray(data?.supportTeams) || data.supportTeams.length < 2) missing.push('supportTeams[TRIAGE,NET]');
  if (!Array.isArray(data?.adminUsers) || data.adminUsers.length === 0) missing.push('adminUsers[]');
  if (!Array.isArray(data?.departments) || data.departments.length === 0) missing.push('departments[]');
  if (!data?.reports?.sla || !data?.reports?.distribution || !data?.reports?.ai) missing.push('reports.{sla,distribution,ai}');
  if (!data?.triage?.analysisId) missing.push('triage.analysisId');

  if (missing.length > 0) {
    throw new Error(`Fixture manifest incomplete. Missing required entries: ${missing.join(', ')}`);
  }
  return {
    ok: true,
    dbWrites: 0,
    fixtureOnly: true,
    counts: {
      tickets: data.tickets.length,
      articles: data.articles.length,
      supportTeams: data.supportTeams.length,
      adminUsers: data.adminUsers.length,
      departments: data.departments.length,
      agentDirectory: data.agentDirectory.length,
    },
  };
}

/**
 * Installs strict loopback-only route interception mirroring e2e/fixtures.ts + S4-S6/S0 mocks.
 * - Non-loopback requests are aborted.
 * - Unhandled /api/** routes return 501 AND are recorded in state.unexpectedRequests so runs fail loudly.
 * - Zero real network/DB writes (dbWrites is always 0).
 */
export async function installLoopbackFixtures(page, initialOverrides = {}) {
  const defaults = createDefaultFixtureData();
  verifyFixtureManifest(defaults);

  const state = {
    roles: ['Requester'],
    meStatus: 200,
    detailStatus: 200,
    ticketsStatus: 200,
    queueStatus: 200,
    allowExpectedHttpErrors: false,
    user: defaults.user,
    agentDirectory: defaults.agentDirectory,
    tickets: defaults.tickets,
    articles: defaults.articles,
    supportTeams: defaults.supportTeams,
    adminUsers: defaults.adminUsers,
    departments: defaults.departments,
    reports: defaults.reports,
    triage: { ...defaults.triage },
    adminUsersHandler: null,
    rolePutHandler: null,
    statusPutHandler: null,
    unlockPostHandler: null,
    departmentsHandler: null,
    requests: [],
    unexpectedRequests: [],
    blockedExternalRequests: [],
    writes: [],
    dbWrites: 0,
    ...initialOverrides,
  };

  await page.route('**/*', async (route) => {
    const req = route.request();
    let url;
    try {
      url = new URL(req.url());
    } catch {
      return route.abort();
    }

    if (url.protocol === 'data:' || url.protocol === 'blob:') {
      return route.continue();
    }
    if (!isLoopbackHostname(url.hostname)) {
      state.blockedExternalRequests.push(`${req.method()} ${url.origin}${url.pathname}`);
      return route.abort();
    }
    if (!url.pathname.startsWith('/api/')) {
      return route.continue();
    }

    const method = req.method();
    const pathname = url.pathname;
    const key = `${method} ${pathname}`;
    state.requests.push(`${key}${url.search}`);
    const currentUser = { ...state.user, roles: state.roles };
    const fulfillJson = (json, status = 200) => route.fulfill({ status, json });

    if (key === 'POST /api/auth/login' || key === 'POST /api/auth/register') {
      return fulfillJson({ token: proof(), user: currentUser }, key.endsWith('register') ? 201 : 200);
    }
    if (key === 'POST /api/auth/forgot-password') {
      return fulfillJson({ message: 'Mã OTP đã được gửi.' });
    }
    if (!req.headers().authorization) {
      return route.fulfill({ status: 401, json: { error: 'Unauthorized' } });
    }
    if (key === 'GET /api/auth/me') {
      return state.meStatus === 200 ? fulfillJson(currentUser) : fulfillJson({ error: 'me-error' }, state.meStatus);
    }
    if (key === 'GET /api/admin/users') {
      if (state.adminUsersHandler) return state.adminUsersHandler(route, url, req);
      if (!state.roles.includes('Admin')) return fulfillJson({ error: 'Forbidden' }, 403);
      return fulfillJson({ items: state.adminUsers, page: 1, pageSize: 20, totalCount: state.adminUsers.length });
    }
    if (key === 'GET /api/users') {
      const role = url.searchParams.get('role');
      if (role === 'Agent') return fulfillJson(state.agentDirectory);
      if (role === 'Admin' || role === 'Requester') return fulfillJson([]);
      return fulfillJson(state.agentDirectory);
    }
    if (/^PUT \/api\/users\/[^/]+\/roles$/.test(key)) {
      state.writes.push({ key, body: req.postDataJSON() });
      if (state.rolePutHandler) return state.rolePutHandler(route, url, req);
      return fulfillJson({ message: 'Cập nhật vai trò thành công.' });
    }
    if (/^PUT \/api\/users\/[^/]+\/status$/.test(key)) {
      state.writes.push({ key, body: req.postDataJSON() });
      if (state.statusPutHandler) return state.statusPutHandler(route, url, req);
      return fulfillJson({ message: 'Cập nhật trạng thái thành công.' });
    }
    if (/^POST \/api\/users\/[^/]+\/unlock$/.test(key)) {
      state.writes.push({ key, body: null });
      if (state.unlockPostHandler) return state.unlockPostHandler(route, url, req);
      return fulfillJson({ message: 'Mở khóa tài khoản thành công.' });
    }
    if (pathname === '/api/departments' || pathname.startsWith('/api/departments/')) {
      if (state.departmentsHandler) return state.departmentsHandler(route, url, req);
      if (method === 'GET' && pathname === '/api/departments') return fulfillJson(state.departments);
      if (method === 'POST' && pathname === '/api/departments') {
        const body = req.postDataJSON();
        state.writes.push({ key, body });
        if (!state.roles.includes('Admin')) return fulfillJson({ error: 'Forbidden' }, 403);
        const created = { id: `00000000-0000-0000-0000-${String(state.departments.length + 700).padStart(12, '0')}`, ...body };
        state.departments.push(created);
        return fulfillJson(created, 201);
      }
      if (method === 'PUT' && pathname.startsWith('/api/departments/')) {
        const body = req.postDataJSON();
        state.writes.push({ key, body });
        const id = pathname.split('/').pop();
        const found = state.departments.find((d) => d.id === id);
        if (!found) return fulfillJson({ error: 'Not found' }, 404);
        Object.assign(found, body);
        return fulfillJson(found, 200);
      }
    }
    if (key === 'GET /api/support-teams') return fulfillJson(state.supportTeams);
    if (key === 'POST /api/support-teams') {
      const body = req.postDataJSON();
      state.writes.push({ key, body });
      if (!state.roles.includes('Admin')) return fulfillJson({ error: 'Forbidden' }, 403);
      if (state.supportTeams.some((t) => t.code === body.code)) return fulfillJson({ error: 'duplicate' }, 409);
      const created = {
        id: `00000000-0000-0000-0000-${String(state.supportTeams.length + 520).padStart(12, '0')}`,
        ...body,
        isTriageQueue: false,
        isActive: true,
        members: [],
      };
      state.supportTeams.push(created);
      return fulfillJson(created, 201);
    }
    if (key === 'GET /api/tickets/me') {
      if (state.ticketsStatus !== 200) return fulfillJson({ error: 'tickets-error' }, state.ticketsStatus);
      const pageNum = Number(url.searchParams.get('page') || 1);
      const pageSize = Number(url.searchParams.get('pageSize') || 10);
      return fulfillJson({
        items: state.tickets.slice((pageNum - 1) * pageSize, pageNum * pageSize),
        page: pageNum,
        pageSize,
        totalCount: state.tickets.length,
      });
    }
    if (key === 'GET /api/tickets/queue') {
      if (state.queueStatus !== 200) return fulfillJson({ error: 'queue-error' }, state.queueStatus);
      const pageNum = Number(url.searchParams.get('page') || 1);
      const pageSize = Number(url.searchParams.get('pageSize') || 20);
      const slaStatus = url.searchParams.get('slaStatus');
      const matching = slaStatus ? state.tickets.filter((t) => t.sla?.overallStatus === slaStatus) : state.tickets;
      return fulfillJson({
        items: matching.slice((pageNum - 1) * pageSize, pageNum * pageSize),
        page: pageNum,
        pageSize,
        totalCount: matching.length,
      });
    }
    if (key === 'GET /api/knowledge/articles/search') {
      const q = (url.searchParams.get('query') ?? '').trim().toLowerCase();
      const tag = (url.searchParams.get('tag') ?? '').trim().toLowerCase();
      const pageNum = Number(url.searchParams.get('page') || 1);
      const pageSize = Number(url.searchParams.get('pageSize') || 10);
      const found = state.articles
        .filter((a) => a.status === 1)
        .filter((a) => !tag || a.tags.includes(tag))
        .filter((a) => !q || `${a.title}\n${a.content}`.toLowerCase().includes(q));
      return fulfillJson(articlePage(found.slice((pageNum - 1) * pageSize, pageNum * pageSize), pageNum, pageSize, found.length));
    }
    if (key === 'GET /api/knowledge/articles') {
      const status = url.searchParams.get('status');
      const pageNum = Number(url.searchParams.get('page') || 1);
      const pageSize = Number(url.searchParams.get('pageSize') || 10);
      const filtered = status === null ? state.articles : state.articles.filter((a) => String(a.status) === status);
      return fulfillJson(articlePage(filtered.slice((pageNum - 1) * pageSize, pageNum * pageSize), pageNum, pageSize, filtered.length));
    }
    const verMatch = /^GET \/api\/knowledge\/articles\/([^/]+)\/versions$/.exec(key);
    if (verMatch) {
      return fulfillJson([]);
    }
    const artMatch = /^GET \/api\/knowledge\/articles\/([^/]+)$/.exec(key);
    if (artMatch) {
      const found = state.articles.find((a) => a.id === artMatch[1]);
      if (!found) return fulfillJson({ error: 'Không tìm thấy bài viết.' }, 404);
      const readable = state.roles.includes('Admin')
        || found.status === 1
        || (state.roles.includes('Agent') && found.authorId === currentUser.userId);
      return readable ? fulfillJson(found) : fulfillJson({ error: 'Không tìm thấy bài viết.' }, 404);
    }
    if (key === 'GET /api/reports/sla-performance') return fulfillJson(state.reports.sla);
    if (key === 'GET /api/reports/ticket-distribution') return fulfillJson(state.reports.distribution);
    if (key === 'GET /api/reports/ai-performance') return fulfillJson(state.reports.ai);
    if (key === 'POST /api/ai/classify-draft') return fulfillJson({ error: 'AI disabled in fixture' }, 501);

    const ticketById = state.tickets.find((t) => key === `GET /api/tickets/${t.id}`);
    if (ticketById) {
      return state.detailStatus === 200
        ? fulfillJson({ ...ticketById, allowedActions: allowedActionsFor(state.roles, state.user.userId, ticketById) })
        : fulfillJson({ error: 'detail-error' }, state.detailStatus);
    }
    const triageTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/triage`);
    if (triageTicket) {
      return fulfillJson({
        outcome: 0,
        suggestedCategory: 1,
        suggestedImpact: 0,
        suggestedUrgency: 1,
        categoryScore: 0.9,
        impactScore: 0.7,
        urgencyScore: 0.8,
        categoryConfidence: 2,
        impactConfidence: 1,
        urgencyConfidence: 2,
        requiresManualTriage: false,
        failureReason: null,
        validationErrors: [],
        analysisId: state.triage.analysisId,
        analyzedTicketRevision: triageTicket.revision,
        isStale: state.triage.isStale,
        decisionStatus: state.triage.decisionStatus,
      });
    }
    // Backend origin/dev (28a4e4b) enforces RequireAgent and returns NoEvidence when pgvector RAG is disabled or lacks evidence.
    const ragTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/rag-suggestions`);
    if (ragTicket) {
      if (!state.roles.includes('Agent') && !state.roles.includes('Admin')) {
        return fulfillJson({ error: 'Forbidden' }, 403);
      }
      return fulfillJson({
        outcome: 'NoEvidence',
        answer: null,
        citations: [],
        model: null,
        confidence: null,
        score: null,
        generatedAt: '2026-12-24T01:00:00Z',
      });
    }
    const timelineTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/timeline`);
    if (timelineTicket) return fulfillJson([]);
    const attachTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/attachments`);
    if (attachTicket) return fulfillJson([]);

    // Fail-closed: any unmocked or unexpected API endpoint fails the harness loudly.
    state.unexpectedRequests.push(`${key}${url.search}`);
    return fulfillJson({ error: `Unmocked fixture route: ${key}` }, 501);
  });

  return state;
}
