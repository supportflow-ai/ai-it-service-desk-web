import { proof } from '../../../../tests/proof';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { ReportsPage } from './ReportsPage';

const base = 'http://localhost/api';

beforeEach(() => {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get(`${base}/auth/me`, () => HttpResponse.json({ ...user, roles: ['Admin'] })),
    http.get(`${base}/support-teams`, () => HttpResponse.json([{ id: 't1', name: 'Mạng & VPN' }])),
    http.get(`${base}/reports/sla-performance`, () => HttpResponse.json({
      totalTickets: 20,
      resolvedTickets: 16,
      firstResponseBreachedCount: 1,
      firstResponseComplianceRate: 0.95,
      resolutionBreachedCount: 2,
      resolutionComplianceRate: 0.875,
      averageMttaMinutes: 10.5,
      averageMttrMinutes: 120.2,
    })),
    http.get(`${base}/reports/ticket-distribution`, () => HttpResponse.json({
      byStatus: { New: 4, Resolved: 16 },
      byPriority: { High: 5, Medium: 15 },
      byCategory: { Network: 8, Hardware: 12 },
      byAssignee: [{ agentId: 'a1', agentName: 'KTV Minh', activeTicketCount: 3, resolvedTicketCount: 16 }],
    })),
    http.get(`${base}/reports/ai-performance`, () => HttpResponse.json({
      totalAnalyses: 18,
      succeededAnalyses: 17,
      failedAnalyses: 1,
      acceptedCount: 12,
      overriddenCount: 3,
      rejectedCount: 1,
      pendingCount: 1,
      acceptanceRate: 0.75,
      byConfidenceBand: [
        { band: 'High', total: 10, accepted: 9, overridden: 1, rejected: 0, pending: 0 },
      ],
    })),
  );
});

it('renders SLA, ticket distribution, and AI performance sections with export button', async () => {
  const { Wrapper } = createTestWrapper();
  render(<ReportsPage />, { wrapper: Wrapper });

  expect(await screen.findByText('Hiệu suất SLA')).toBeInTheDocument();
  expect(await screen.findByText('95.0%')).toBeInTheDocument();
  expect(await screen.findByText('KTV Minh')).toBeInTheDocument();
  expect(await screen.findByText('Cao (High)')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Xuất CSV/ })).toBeInTheDocument();
});
