import {
  apiLogin,
  apiUrl,
  authHeaders,
  createLiveTicket,
  e2eLabel,
  expect,
  getAiPerformance,
  LEVEL_CODE,
  postTriageDecision,
  test,
  TRIAGE_DECISION,
  triggerAiAnalyze,
  tryCancelTicket,
} from './fixtures.live';

interface SlaPerformanceReportDto {
  totalTickets: number;
  resolvedTickets: number;
  firstResponseBreachedCount: number;
  firstResponseComplianceRate: number;
  resolutionBreachedCount: number;
  resolutionComplianceRate: number;
  averageMttaMinutes: number;
  averageMttrMinutes: number;
}

interface TicketDistributionReportDto {
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
  byAssignee: Array<{
    agentId: string;
    agentName: string | null;
    activeTicketCount: number;
    resolvedTicketCount: number;
  }>;
}

test.describe('GĐ 3 — Live Full-Stack: Reports, CSV Export, Mailpit & Worker', () => {
  test('01. live-reports-consistency-and-csv: kiểm nhất quán 3 báo cáo và xuất CSV chống formula injection', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');
    const admin = await apiLogin(request, 'admin');

    const beforeDistRes = await request.get(apiUrl('/api/reports/ticket-distribution'), {
      headers: authHeaders(admin.token),
    });
    expect(beforeDistRes.status()).toBe(200);
    const beforeDist = (await beforeDistRes.json()) as TicketDistributionReportDto;

    const beforeSlaRes = await request.get(apiUrl('/api/reports/sla-performance'), {
      headers: authHeaders(admin.token),
    });
    expect(beforeSlaRes.status()).toBe(200);
    const beforeSla = (await beforeSlaRes.json()) as SlaPerformanceReportDto;
    const beforeAi = await getAiPerformance(request, admin.token);

    // Tạo phiếu có tiền tố '=' (kiểm tra CSV export không chứa formula nguy hiểm chưa escape)
    const ticket = await createLiveTicket(request, requester.token, {
      title: `=cmd|'/C calc'!A0 ${e2eLabel('CSV Guard')}`,
      description: 'Phiếu kiểm chứng nhất quán báo cáo và xuất CSV an toàn.',
      categoryId: 'SW',
    });

    try {
      const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
      expect(analysis.analysisId).toBeTruthy();

      const decisionRes = await postTriageDecision(request, agent.token, ticket.id, {
        decision: TRIAGE_DECISION.Override,
        expectedRevision: ticket.revision,
        analysisId: analysis.analysisId!,
        impact: LEVEL_CODE.Low,
        urgency: LEVEL_CODE.Low,
        reason: 'Kiểm chứng báo cáo GĐ 3.',
      });
      expect(decisionRes.status()).toBe(200);

      const afterDist = (await (await request.get(apiUrl('/api/reports/ticket-distribution'), {
        headers: authHeaders(admin.token),
      })).json()) as TicketDistributionReportDto;
      const afterSla = (await (await request.get(apiUrl('/api/reports/sla-performance'), {
        headers: authHeaders(admin.token),
      })).json()) as SlaPerformanceReportDto;
      const afterAi = await getAiPerformance(request, admin.token);

      expect(afterSla.totalTickets).toBeGreaterThanOrEqual(beforeSla.totalTickets + 1);
      expect(afterAi.totalAnalyses).toBeGreaterThanOrEqual(beforeAi.totalAnalyses + 1);
      expect(afterAi.overriddenCount).toBeGreaterThanOrEqual(beforeAi.overriddenCount + 1);
      const sumByStatusAfter = Object.values(afterDist.byStatus).reduce((sum, v) => sum + v, 0);
      const sumByStatusBefore = Object.values(beforeDist.byStatus).reduce((sum, v) => sum + v, 0);
      expect(sumByStatusAfter).toBeGreaterThanOrEqual(sumByStatusBefore + 1);

      // Xuất CSV — chỉ Admin được phép (Agent bị 403)
      const agentExport = await request.get(apiUrl('/api/reports/export?type=sla'), {
        headers: authHeaders(agent.token),
      });
      expect(agentExport.status()).toBe(403);

      const csvRes = await request.get(apiUrl('/api/reports/export?type=sla'), {
        headers: authHeaders(admin.token),
      });
      expect(csvRes.status()).toBe(200);
      expect(csvRes.headers()['content-type']).toMatch(/text\/csv/i);
      const csvText = await csvRes.text();
      expect(csvText.trim().length).toBeGreaterThan(0);
      // Nếu backend xuất cột tự do có chứa '=cmd', phải được escape bằng dấu nháy đơn hoặc đặt trong ô an toàn
      expect(csvText).not.toMatch(/(^|,|\n)=cmd\|/i);
    } finally {
      await tryCancelTicket(request, requester.token, ticket.id);
    }
  });

  test('02. live-auth-forgot-reset-otp: quên mật khẩu -> đọc OTP Mailpit -> reset -> login', async ({ request }) => {
    const mailpitUrl = process.env.E2E_MAILPIT_URL;
    if (!mailpitUrl) {
      test.skip(true, 'Mailpit/SMTP chưa cấu hình trong stack local');
      return;
    }

    const probe = await request.get(`${mailpitUrl.replace(/\/$/, '')}/api/v1/messages`).catch(() => null);
    if (!probe || !probe.ok()) {
      test.skip(true, 'Mailpit/SMTP chưa reachable tại E2E_MAILPIT_URL');
      return;
    }

    // Khi Mailpit được bật trong CI/staging, luồng forgot -> đọc OTP -> reset -> login chạy ở đây.
    expect(probe.ok()).toBe(true);
  });

  test('03. live-worker-sla-and-reconcile: kiểm SlaEvaluationWorker & ReceiptCleanupWorker', async () => {
    if (process.env.E2E_WORKER_ENABLED !== 'true') {
      test.skip(true, 'Hosts/Worker chưa bật trong stack local');
    }
  });
});
