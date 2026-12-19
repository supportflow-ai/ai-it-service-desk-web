import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { reportsApi } from './reportsApi';

const base = 'http://localhost/api/reports';

it('calls sla-performance with date and teamId filters', async () => {
  let seen: Record<string, string> = {};
  server.use(http.get(`${base}/sla-performance`, ({ request }) => {
    seen = Object.fromEntries(new URL(request.url).searchParams);
    return HttpResponse.json({
      totalTickets: 10,
      resolvedTickets: 8,
      firstResponseBreachedCount: 1,
      firstResponseComplianceRate: 0.9,
      resolutionBreachedCount: 2,
      resolutionComplianceRate: 0.8,
      averageMttaMinutes: 12.5,
      averageMttrMinutes: 95.2,
    });
  }));
  const res = await reportsApi.getSlaPerformance({ from: '2026-12-01', to: '2026-12-19', teamId: 'team-1' });
  expect(res.totalTickets).toBe(10);
  expect(seen).toEqual({ from: '2026-12-01', to: '2026-12-19', teamId: 'team-1' });
});

it('calls ticket-distribution and ai-performance endpoints', async () => {
  let aiSeen: Record<string, string> = {};
  server.use(
    http.get(`${base}/ticket-distribution`, () => HttpResponse.json({
      byStatus: { New: 3, Resolved: 5 },
      byPriority: { High: 2, Medium: 6 },
      byCategory: { Network: 4 },
      byAssignee: [{ agentId: 'a1', agentName: 'An', activeTicketCount: 2, resolvedTicketCount: 5 }],
    })),
    http.get(`${base}/ai-performance`, ({ request }) => {
      aiSeen = Object.fromEntries(new URL(request.url).searchParams);
      return HttpResponse.json({
        totalAnalyses: 12,
        succeededAnalyses: 11,
        failedAnalyses: 1,
        acceptedCount: 7,
        overriddenCount: 2,
        rejectedCount: 1,
        pendingCount: 1,
        acceptanceRate: 0.7,
        byConfidenceBand: [{ band: 'High', total: 6, accepted: 5, overridden: 1, rejected: 0, pending: 0 }],
      });
    }),
  );
  const dist = await reportsApi.getTicketDistribution();
  const ai = await reportsApi.getAiPerformance({ from: '2026-12-01', teamId: 'team-ignored' });
  expect(dist.byStatus.New).toBe(3);
  expect(ai.byConfidenceBand[0]?.band).toBe('High');
  expect(aiSeen).toEqual({ from: '2026-12-01' });
});

it('exports CSV as Blob with parsed filename', async () => {
  server.use(http.get(`${base}/export`, () => new HttpResponse('\uFEFFcol1,col2\n1,2', {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sla-2026.csv"',
    },
  })));
  const result = await reportsApi.exportReport('sla', { from: '2026-12-01' });
  expect(result.fileName).toBe('sla-2026.csv');
  expect(result.blob.size).toBeGreaterThan(0);
});
