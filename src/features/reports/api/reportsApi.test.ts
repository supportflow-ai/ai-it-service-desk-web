import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { localizeDistributionCsvBlob, localizeDistributionCsvText } from '../lib/localizeDistributionCsv';
import { reportsApi } from './reportsApi';

const base = 'http://localhost/api/reports';
const utf8Encoder = new TextEncoder();
const utf8WithBom = new TextDecoder('utf-8', { ignoreBOM: true });

function withBomBytes(text: string): Uint8Array {
  const payload = utf8Encoder.encode(text);
  const out = new Uint8Array(3 + payload.length);
  out.set([0xef, 0xbb, 0xbf], 0);
  out.set(payload, 3);
  return out;
}

async function readBlobText(blob: Blob): Promise<string> {
  return utf8WithBom.decode(await blob.arrayBuffer());
}

it('calls sla-performance with date and teamId filters', async () => {
  let seen: Record<string, string> = {};
  server.use(http.get(`${base}/sla-performance`, ({ request }) => {
    seen = Object.fromEntries(new URL(request.url).searchParams);
    return HttpResponse.json({
      totalTickets: 10,
      resolvedTickets: 8,
      firstResponseBreachedCount: 1,
      firstResponseComplianceRate: 90,
      resolutionBreachedCount: 2,
      resolutionComplianceRate: 80,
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
        acceptanceRate: 70,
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
  expect(await result.blob.text()).toBe('col1,col2\n1,2');
});

it('localizes Status keys in distribution CSV via exportReport while keeping CRLF, quotes, and other dimensions', async () => {
  const csv = [
    'Dimension,Key,Count',
    'Status,Submitted,3',
    'Status,"InProgress",1',
    'Status,CustomStatus,2',
    'Priority,P2,4',
    'Category,"VPN, Mạng",5',
    'Category,"Line1\nLine2",1',
  ].join('\r\n') + '\r\n';
  server.use(http.get(`${base}/export`, () => new HttpResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ticket-distribution.csv"',
    },
  })));
  const result = await reportsApi.exportReport('distribution', { from: '2026-12-01' });
  expect(result.fileName).toBe('ticket-distribution.csv');
  expect(await readBlobText(result.blob)).toBe([
    'Dimension,Key,Count',
    'Status,Đã gửi,3',
    'Status,Đang xử lý,1',
    'Status,CustomStatus,2',
    'Priority,P2,4',
    'Category,"VPN, Mạng",5',
    'Category,"Line1\nLine2",1',
  ].join('\r\n') + '\r\n');
});

it('preserves UTF-8 BOM bytes (EF BB BF) when localizing distribution CSV Blob', async () => {
  const input = new Blob([withBomBytes('Dimension,Key,Count\r\nStatus,Submitted,3\r\nPriority,P2,4\r\n')], {
    type: 'text/csv; charset=utf-8',
  });
  const localized = await localizeDistributionCsvBlob(input);
  const bytes = new Uint8Array(await localized.arrayBuffer());
  expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  expect(await readBlobText(localized)).toBe('\uFEFFDimension,Key,Count\r\nStatus,Đã gửi,3\r\nPriority,P2,4\r\n');
});

it('leaves distribution CSV untouched for unknown headers, empty bodies, or malformed quotes', async () => {
  const samples = [
    '',
    '\uFEFFMetric,Value\nTotalTickets,4\n',
    'Dimension,Key,Count\nStatus,"Submitted,3\n',
  ];
  for (const sample of samples) {
    expect(localizeDistributionCsvText(sample)).toBe(sample);
    const rawBlob = new Blob([sample], { type: 'text/csv; charset=utf-8' });
    expect(await localizeDistributionCsvBlob(rawBlob)).toBe(rawBlob);
  }
});

it('preserves LF endings and trailing row without newline in distribution CSV', async () => {
  const csv = 'Dimension,Key,Count\nStatus,Submitted,3\nPriority,P1,1';
  server.use(http.get(`${base}/export`, () => new HttpResponse(csv, {
    status: 200,
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  })));
  const result = await reportsApi.exportReport('distribution');
  expect(await readBlobText(result.blob)).toBe('Dimension,Key,Count\nStatus,Đã gửi,3\nPriority,P1,1');
});
