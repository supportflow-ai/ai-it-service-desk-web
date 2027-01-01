import { proof } from '../tests/proof';
import { buildTicket } from '../tests/builders/ticketBuilder';
import { test as base, expect } from '@playwright/test';
import { agentDirectory, articlePage, ownDraft, ticketA, user } from '../tests/fixtures';
import { allowedActionsFor } from '../tests/allowedActions';

type Article = typeof ownDraft;
type TicketRow = typeof ticketA;
const draftArticleId = (article: Article) => `${article.id}/draft`;

interface ApiFixture {
  roles: string[];
  meStatus: number;
  detailStatus: number;
  tickets: TicketRow[];
  /** Status changes in order: `METHOD path` + the JSON body (resume sends `expectedRevision` as a query parameter). */
  statusWrites: { key: string; body: unknown }[];
  requests: string[];
  createdPayload: unknown;
  presign: { uploadUrl: string; storageKey: string; expirySeconds: number; formData?: Record<string, string> | null; requiredHeaders?: Record<string, string> } | null;
  confirmedPayloads: unknown[];
  attachments: Record<string, unknown>[];
  articles: Article[];
  /** Bodies of knowledge writes, in order: `METHOD path` + the JSON sent. */
  articleWrites: { key: string; body: unknown }[];
  /** Teams `GET /api/support-teams` returns; a create appends to it. */
  supportTeams: Record<string, unknown>[];
  /** Bodies of support-team writes, in order: `METHOD path` + the JSON sent. */
  supportTeamWrites: { key: string; body: unknown }[];
  /** Triage state the agent workspace reads: the decision recorded so far and whether the analysis is out of date. */
  triage: { decisionStatus: string; isStale: boolean; analysisId: string };
  /** Status of `POST /triage/decision`; anything but 200 is returned as an error and records nothing. */
  triageDecisionStatus: number;
  /** Status of `POST /ai-analyze`; anything but 200 is returned as an error and keeps the current analysis. */
  triageAnalyzeStatus: number;
  /** Bodies of triage writes, in order: `METHOD path` + the JSON sent (none for ai-analyze). */
  triageWrites: { key: string; body: unknown }[];
}

export const test = base.extend<{ api: ApiFixture }>({
  api: async ({ page }, provide) => {
    const api: ApiFixture = {
      roles: ['Requester'], meStatus: 200, detailStatus: 200, tickets: [buildTicket()], statusWrites: [], requests: [], createdPayload: null, presign: null,
      confirmedPayloads: [], attachments: [], articles: [], articleWrites: [], supportTeams: [], supportTeamWrites: [],
      triage: { decisionStatus: 'Pending', isStale: false, analysisId: '00000000-0000-0000-0000-0000000000c1' },
      triageDecisionStatus: 200, triageAnalyzeStatus: 200, triageWrites: [],
    };
    const unexpected: string[] = [];
    await page.route('**/api/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const key = `${request.method()} ${url.pathname}`;
      api.requests.push(`${key}${url.search}`);
      const currentUser = { ...user, roles: api.roles };
      if (key === 'POST /api/auth/login' || key === 'POST /api/auth/register') {
        expect(request.headers().authorization).toBeUndefined();
        return route.fulfill({ json: { token: proof(), user: currentUser }, status: key.endsWith('register') ? 201 : 200 });
      }
      if (!request.headers().authorization) return route.fulfill({ status: 401 });
      if (key === 'GET /api/auth/me') return route.fulfill({ status: api.meStatus, ...(api.meStatus === 200 ? { json: currentUser } : {}) });
      if (key === 'GET /api/admin/users') {
        if (!api.roles.includes('Admin')) return route.fulfill({ status: 403 });
        return route.fulfill({ json: { items: [{ userId: '00000000-0000-0000-0000-000000000003',
          fullName: 'Agent One', roles: ['Requester', 'Agent'], version: 'v1' }], page: 1, pageSize: 20, totalCount: 1 } });
      }
      if (key === 'GET /api/tickets/me') {
        const pageNumber = Number(url.searchParams.get('page'));
        const pageSize = Number(url.searchParams.get('pageSize'));
        return route.fulfill({ json: { items: api.tickets.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), page: pageNumber, pageSize, totalCount: api.tickets.length } });
      }
      if (key === 'GET /api/users' && url.searchParams.get('role') === 'Agent') return route.fulfill({ json: agentDirectory });
      if (key === 'GET /api/users' && url.searchParams.get('role') === 'Admin') return route.fulfill({ json: [] });
      // The admin panel lists the Requester, Agent and Admin directories.
      if (key === 'GET /api/users' && url.searchParams.get('role') === 'Requester') return route.fulfill({ json: [] });
      if (key === 'GET /api/departments') return route.fulfill({ json: [] });
      if (key === 'GET /api/support-teams') return route.fulfill({ json: api.supportTeams });
      // Like backend CreateSupportTeamUseCase: Admin only, a code already in use is a 409.
      if (key === 'POST /api/support-teams') {
        const body = request.postDataJSON() as { code: string; name: string };
        api.supportTeamWrites.push({ key, body });
        if (!api.roles.includes('Admin')) return route.fulfill({ status: 403, json: { error: 'Chỉ quản trị viên mới có quyền tạo nhóm hỗ trợ.' } });
        if (api.supportTeams.some((team) => team.code === body.code)) return route.fulfill({ status: 409, json: { error: 'duplicate' } });
        const created = { id: `00000000-0000-0000-0000-${String(api.supportTeams.length + 200).padStart(12, '0')}`, ...body, isTriageQueue: false, isActive: true, members: [] };
        api.supportTeams.push(created);
        return route.fulfill({ status: 201, json: created });
      }
      if (request.method() === 'PUT' && url.pathname.startsWith('/api/users/') && url.pathname.endsWith('/roles')) {
        return route.fulfill({ json: { message: 'Cập nhật vai trò thành công.' } });
      }
      // Like SearchPublishedAsync at backend dev ced117c: Published only, ILIKE on title or content,
      // the tag lower-cased, newest published first. (Staff here ask with status=1 for the same set.)
      if (key === 'GET /api/knowledge/tags') return route.fulfill({ json: [] });
      if (key === 'GET /api/sla-policies') {
        if (!api.roles.includes('Agent') && !api.roles.includes('Admin')) return route.fulfill({ status: 403 });
        return route.fulfill({ json: [] });
      }
      if (key === 'GET /api/knowledge/articles/search') {
        const query = url.searchParams.get('query')?.trim().toLowerCase() ?? '';
        const tag = url.searchParams.get('tag')?.trim().toLowerCase() ?? '';
        const pageNumber = Number(url.searchParams.get('page'));
        const pageSize = Number(url.searchParams.get('pageSize'));
        const found = api.articles
          .filter((article) => article.status === 1)
          .filter((article) => !tag || article.tags.includes(tag))
          .filter((article) => !query || `${article.title}\n${article.content}`.toLowerCase().includes(query))
          .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
        return route.fulfill({ json: { ...articlePage(found.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), found.length), page: pageNumber, pageSize } });
      }
      if (key === 'GET /api/knowledge/articles') {
        const status = url.searchParams.get('status');
        return route.fulfill({ json: articlePage(status === null ? api.articles : api.articles.filter((article) => String(article.status) === status)) });
      }
      // Publish (Draft → Published) and archive (Published → Archived) need the current revision.
      const lifecycle = /^POST \/api\/knowledge\/articles\/([0-9a-f-]{36})\/(publish|archive)$/.exec(key);
      const lifecycleArticle = lifecycle && api.articles.find((article) => article.id === lifecycle[1]);
      if (lifecycle && lifecycleArticle) {
        const body = request.postDataJSON() as { expectedRevision: number };
        api.articleWrites.push({ key, body });
        // Required since backend dev ced117c: missing or 0 is a 400.
        if (!body.expectedRevision) return route.fulfill({ status: 400, json: { error: 'Expected revision is required.' } });
        if (body.expectedRevision !== lifecycleArticle.revision) return route.fulfill({ status: 409, json: { error: 'stale' } });
        const publish = lifecycle[2] === 'publish';
        if (lifecycleArticle.status !== (publish ? 0 : 1)) return route.fulfill({ status: 422, json: { error: 'state' } });
        const now = new Date().toISOString();
        Object.assign(lifecycleArticle, publish ? { status: 1, publishedAt: now } : { status: 2, archivedAt: now }, { revision: lifecycleArticle.revision + 1, updatedAt: now });
        return route.fulfill({ json: lifecycleArticle });
      }
      // Like backend dev ced117c: a create is a Draft by the caller; a draft update needs the current revision.
      if (key === 'POST /api/knowledge/articles') {
        const body = request.postDataJSON() as Pick<Article, 'title' | 'content' | 'tags'>;
        api.articleWrites.push({ key, body });
        const now = new Date().toISOString();
        const created: Article = {
          ...ownDraft, ...body, id: `40000000-0000-0000-0000-${String(api.articles.length + 100).padStart(12, '0')}`,
          status: 0, authorId: currentUser.userId, version: 1, revision: 1, createdAt: now, updatedAt: now, publishedAt: null, archivedAt: null,
        };
        api.articles.unshift(created);
        return route.fulfill({ status: 201, json: created });
      }
      const readArticle = api.articles.find((article) => key === `GET /api/knowledge/articles/${article.id}`);
      if (readArticle) {
        // GetByIdAsync's read scope: Admin any, Agent Published or their own, anyone else Published only.
        const readable = api.roles.includes('Admin') || readArticle.status === 1
          || (api.roles.includes('Agent') && readArticle.authorId === currentUser.userId);
        return readable ? route.fulfill({ json: readArticle }) : route.fulfill({ status: 404, json: { error: 'Không tìm thấy bài viết.' } });
      }
      const draftArticle = api.articles.find((article) => key === `PUT /api/knowledge/articles/${draftArticleId(article)}`);
      if (draftArticle) {
        const body = request.postDataJSON() as Pick<Article, 'title' | 'content' | 'tags'> & { expectedRevision: number };
        api.articleWrites.push({ key, body });
        if (!body.expectedRevision) return route.fulfill({ status: 400, json: { error: 'Expected revision is required.' } });
        if (body.expectedRevision !== draftArticle.revision) return route.fulfill({ status: 409, json: { error: 'stale' } });
        Object.assign(draftArticle, { title: body.title, content: body.content, tags: body.tags, revision: draftArticle.revision + 1, updatedAt: new Date().toISOString() });
        return route.fulfill({ json: draftArticle });
      }
      if (key === 'GET /api/tickets/queue') {
        const pageNumber = Number(url.searchParams.get('page'));
        const pageSize = Number(url.searchParams.get('pageSize'));
        // Like the backend queue: slaStatus keeps only the tickets whose overall SLA status matches.
        const slaStatus = url.searchParams.get('slaStatus');
        const matching = slaStatus ? api.tickets.filter((ticket) => ticket.sla?.overallStatus === slaStatus) : api.tickets;
        return route.fulfill({ json: { items: matching.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), page: pageNumber, pageSize, totalCount: matching.length } });
      }
      // AI triage is not enabled in the browser smoke run: 501 makes aiApi.classifyDraft return null ("AI chưa bật").
      if (key === 'POST /api/ai/classify-draft') return route.fulfill({ status: 501 });
      // The agent workspace reads the latest triage of the ticket; enums are numbers on the wire, like the backend.
      const triageView = (revision: number) => ({
        outcome: 0, suggestedCategory: 1, suggestedImpact: 0, suggestedUrgency: 1,
        categoryScore: 0.9, impactScore: 0.7, urgencyScore: 0.8,
        categoryConfidence: 2, impactConfidence: 1, urgencyConfidence: 2,
        requiresManualTriage: false, failureReason: null, validationErrors: [],
        analysisId: api.triage.analysisId, analyzedTicketRevision: revision, isStale: api.triage.isStale, decisionStatus: api.triage.decisionStatus,
      });
      const triageTicket = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}/triage`);
      if (triageTicket) return route.fulfill({ json: triageView(triageTicket.revision) });
      // Backend origin/dev (28a4e4b) enforces RequireAgent and returns NoEvidence when pgvector RAG is disabled or lacks evidence.
      const ragTicket = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}/rag-suggestions`);
      if (ragTicket) {
        if (!api.roles.includes('Agent') && !api.roles.includes('Admin')) return route.fulfill({ status: 403 });
        return route.fulfill({
          status: 200,
          json: {
            outcome: 'NoEvidence',
            answer: null,
            citations: [],
            model: null,
            confidence: null,
            score: null,
            generatedAt: '2026-12-24T01:00:00Z',
          },
        });
      }
      // A new analysis replaces the old one: fresh id, no decision yet, not stale.
      const analyzeTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/ai-analyze`);
      if (analyzeTicket) {
        api.triageWrites.push({ key, body: null });
        if (api.triageAnalyzeStatus !== 200) return route.fulfill({ status: api.triageAnalyzeStatus, json: { error: 'analysis unavailable' } });
        api.triage = { decisionStatus: 'Pending', isStale: false, analysisId: '00000000-0000-0000-0000-0000000000c2' };
        return route.fulfill({ json: triageView(analyzeTicket.revision) });
      }
      // Enums on the wire are numbers: decision Accept = 1, Override = 2, Reject = 3 (TriageDecisionType).
      const decisionTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/triage/decision`);
      if (decisionTicket) {
        const body = request.postDataJSON() as { decision: number };
        api.triageWrites.push({ key, body });
        if (api.triageDecisionStatus !== 200) return route.fulfill({ status: api.triageDecisionStatus, json: { error: 'triage decision refused' } });
        api.triage.decisionStatus = ({ 1: 'Accepted', 2: 'Overridden', 3: 'Rejected' } as Record<number, string>)[body.decision] ?? 'Pending';
        const appliedToTicket = body.decision !== 3;
        if (appliedToTicket) decisionTicket.revision += 1;
        return route.fulfill({ json: { ticketId: decisionTicket.id, decision: body.decision, appliedToTicket, message: null } });
      }
      if (key === 'POST /api/tickets') {
        api.createdPayload = request.postDataJSON();
        return route.fulfill({ status: 201, json: ticketA });
      }
      const detail = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}`);
      if (detail) return route.fulfill({ status: api.detailStatus, ...(api.detailStatus === 200 ? { json: { ...detail, allowedActions: allowedActionsFor(api.roles, user.userId, detail) } } : {}) });
      const similarTicket = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}/similar`);
      if (similarTicket) {
        if (!api.roles.includes('Agent') && !api.roles.includes('Admin')) return route.fulfill({ status: 403 });
        return route.fulfill({ status: 200, json: [] });
      }
      const timelineTicket = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}/timeline`);
      if (timelineTicket) return route.fulfill({ status: 200, json: [] });
      const commentTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/comments`);
      if (commentTicket) {
        const body = request.postDataJSON() as { content: string };
        return route.fulfill({
          status: 201,
          json: {
            id: '20000000-0000-0000-0000-000000000001',
            ticketId: commentTicket.id,
            authorId: user.userId,
            authorName: 'User',
            authorRole: api.roles[0] ?? 'Requester',
            content: body.content,
            isInternal: false,
            createdAt: new Date().toISOString(),
          },
        });
      }
      const noteTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/internal-notes`);
      if (noteTicket) {
        const body = request.postDataJSON() as { content: string };
        return route.fulfill({
          status: 201,
          json: {
            id: '20000000-0000-0000-0000-000000000002',
            ticketId: noteTicket.id,
            authorId: user.userId,
            authorName: 'Agent User',
            authorRole: api.roles[0] ?? 'Agent',
            content: body.content,
            isInternal: true,
            createdAt: new Date().toISOString(),
          },
        });
      }
      const attachmentsTicket = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}/attachments`);
      if (attachmentsTicket) return route.fulfill({ status: 200, json: api.attachments });
      const uploadTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/attachments/upload-url`);
      if (uploadTicket && api.presign) return route.fulfill({ status: 200, json: api.presign });
      const confirmTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/attachments/confirm`);
      if (confirmTicket && api.presign) {
        const body = request.postDataJSON() as { fileName: string; fileSizeBytes: number; contentType: string };
        api.confirmedPayloads.push(body);
        // Like the backend, the confirmed file moves from the pending key to a ticket-owned key.
        const attachment = {
          id: `30000000-0000-0000-0000-${String(api.attachments.length + 1).padStart(12, '0')}`,
          ticketId: confirmTicket.id, fileName: body.fileName, fileSizeBytes: body.fileSizeBytes, contentType: body.contentType,
          storageKey: `tickets/${confirmTicket.id}/attachments/${api.attachments.length + 1}`, uploadedBy: user.userId,
          createdAt: new Date().toISOString(),
        };
        api.attachments.unshift(attachment);
        return route.fulfill({ status: 201, json: attachment });
      }
      const downloadTicket = api.tickets.find((ticket) => key === `GET /api/tickets/${ticket.id}/attachments/download-url`);
      if (downloadTicket && api.presign) {
        const storageKey = url.searchParams.get('storageKey') ?? '';
        return route.fulfill({ status: 200, json: { downloadUrl: `${new URL(api.presign.uploadUrl).origin}/servicedesk/${storageKey}?signed=1` } });
      }
      // Like PendTicket/ResumeTicket: a stale revision is a 409, otherwise the status flips and the revision moves on.
      const statusTicket = api.tickets.find((ticket) => key === `POST /api/tickets/${ticket.id}/pending` || key === `POST /api/tickets/${ticket.id}/resume`);
      if (statusTicket) {
        const pending = key.endsWith('/pending');
        const body = pending ? request.postDataJSON() as { status: number; expectedRevision: number } : { expectedRevision: Number(url.searchParams.get('expectedRevision')) };
        api.statusWrites.push({ key, body });
        if (body.expectedRevision !== statusTicket.revision) return route.fulfill({ status: 409, json: { error: 'stale' } });
        statusTicket.status = pending ? (body as { status: number }).status : 2;
        statusTicket.revision += 1;
        return route.fulfill({ json: { ...statusTicket, allowedActions: allowedActionsFor(api.roles, user.userId, statusTicket) } });
      }
      if (key === 'GET /api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
      unexpected.push(key);
      return route.fulfill({ status: 501 });
    });
    await provide(api);
    expect(unexpected, 'Unexpected API requests must fail the browser smoke test').toEqual([]);
  },
});
export { expect } from '@playwright/test';
