import { proof } from '../../../../tests/proof';
import { render, screen, within } from '@testing-library/react';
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
      firstResponseComplianceRate: 95,
      resolutionBreachedCount: 2,
      resolutionComplianceRate: 87.5,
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
      acceptanceRate: 75,
      byConfidenceBand: [
        { band: 'High', total: 10, accepted: 9, overridden: 1, rejected: 0, pending: 0 },
      ],
    })),
  );
});

it('renders SLA, ticket distribution, and AI performance sections with export button', async () => {
  const { Wrapper } = createTestWrapper();
  const { container } = render(<ReportsPage />, { wrapper: Wrapper });

  expect(await screen.findByText('Hiệu suất SLA')).toBeInTheDocument();
  // Scope role and async text lookups to their own sections to avoid scanning all five antd Tables on every poll.
  const hero = container.querySelector('.rp-hero');
  expect(hero).toBeInstanceOf(HTMLElement);
  if (hero instanceof HTMLElement) {
    expect(within(hero).getByRole('button', { name: /Xuất CSV/ })).toBeInTheDocument();
  }
  const slaCard = container.querySelector('.rp-sla-card');
  expect(slaCard).toBeInstanceOf(HTMLElement);
  if (slaCard instanceof HTMLElement) {
    expect(await within(slaCard).findByText('95.0%')).toBeInTheDocument();
    expect(await within(slaCard).findByText('87.5%')).toBeInTheDocument();
  }
  const distCard = container.querySelector('.rp-dist-card');
  expect(distCard).toBeInstanceOf(HTMLElement);
  if (distCard instanceof HTMLElement) {
    expect(await within(distCard).findByText('KTV Minh')).toBeInTheDocument();
  }
  const aiCard = container.querySelector('.rp-ai-card');
  expect(aiCard).toBeInstanceOf(HTMLElement);
  if (aiCard instanceof HTMLElement) {
    expect(await within(aiCard).findByText('75.0%')).toBeInTheDocument();
    expect(await within(aiCard).findByText(/toàn hệ thống \(không lọc theo đội hỗ trợ\)/)).toBeInTheDocument();
    expect(await within(aiCard).findByText(/mặc định 90 ngày gần nhất/)).toBeInTheDocument();
    expect(await within(aiCard).findByText('Cao (High)')).toBeInTheDocument();
  }
});

it('formats 0-100 small percentages without multiplying by 100', async () => {
  server.use(
    http.get(`${base}/reports/sla-performance`, () => HttpResponse.json({
      totalTickets: 200,
      resolvedTickets: 2,
      firstResponseBreachedCount: 199,
      firstResponseComplianceRate: 0.5,
      resolutionBreachedCount: 198,
      resolutionComplianceRate: 1,
      averageMttaMinutes: 10,
      averageMttrMinutes: 20,
    })),
  );
  const { Wrapper } = createTestWrapper();
  render(<ReportsPage />, { wrapper: Wrapper });

  expect(await screen.findByText('0.5%')).toBeInTheDocument();
  expect(await screen.findByText('1.0%')).toBeInTheDocument();
});
