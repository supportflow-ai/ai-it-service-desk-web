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

it('localizes ticket status enum keys to Vietnamese and keeps a safe fallback for unknown keys', async () => {
  server.use(
    http.get(`${base}/reports/ticket-distribution`, () => HttpResponse.json({
      byStatus: { Submitted: 3, InProgress: 1, PendingUser: 2, Resolved: 5, CustomStatus: 1 },
      byPriority: { P2: 4 },
      byCategory: { VPN: 4 },
      byAssignee: [],
    })),
  );
  const { Wrapper } = createTestWrapper();
  const { container } = render(<ReportsPage />, { wrapper: Wrapper });

  const distCard = container.querySelector('.rp-dist-card');
  expect(distCard).toBeInstanceOf(HTMLElement);
  if (distCard instanceof HTMLElement) {
    const statusTable = (await within(distCard).findByText('Theo trạng thái')).closest<HTMLElement>('.rp-subtable');
    expect(statusTable).toBeInstanceOf(HTMLElement);
    if (statusTable instanceof HTMLElement) {
      expect(within(statusTable).getByText('Đã gửi')).toBeInTheDocument();
      expect(within(statusTable).getByText('Đang xử lý')).toBeInTheDocument();
      expect(within(statusTable).getByText('Chờ phản hồi')).toBeInTheDocument();
      expect(within(statusTable).getByText('Đã giải quyết')).toBeInTheDocument();
      expect(within(statusTable).getByText('CustomStatus')).toBeInTheDocument();
      expect(within(statusTable).queryByText('Submitted')).not.toBeInTheDocument();
      expect(within(statusTable).queryByText('InProgress')).not.toBeInTheDocument();
    }
  }
});

it('shows clear Vietnamese fallback instead of raw UUID or generic label when agentName is missing', async () => {
  const idNull = '11111111-aaaa-bbbb-cccc-000000000001';
  const idEmpty = '22222222-aaaa-bbbb-cccc-000000000002';
  const idGeneric = '33333333-aaaa-bbbb-cccc-000000000003';
  const idSelf = '44444444-aaaa-bbbb-cccc-000000000004';
  server.use(
    http.get(`${base}/reports/ticket-distribution`, () => HttpResponse.json({
      byStatus: {},
      byPriority: {},
      byCategory: {},
      byAssignee: [
        { agentId: idNull, agentName: null, activeTicketCount: 2, resolvedTicketCount: 1 },
        { agentId: idEmpty, agentName: '   ', activeTicketCount: 1, resolvedTicketCount: 0 },
        { agentId: idGeneric, agentName: 'Người dùng', activeTicketCount: 1, resolvedTicketCount: 2 },
        { agentId: idSelf, agentName: idSelf, activeTicketCount: 0, resolvedTicketCount: 1 },
        { agentId: '55555555-aaaa-bbbb-cccc-000000000005', agentName: 'Trần Thị Bình', activeTicketCount: 3, resolvedTicketCount: 4 },
      ],
    })),
  );
  const { Wrapper } = createTestWrapper();
  const { container } = render(<ReportsPage />, { wrapper: Wrapper });

  const distCard = container.querySelector('.rp-dist-card');
  expect(distCard).toBeInstanceOf(HTMLElement);
  if (distCard instanceof HTMLElement) {
    expect(await within(distCard).findByText('Trần Thị Bình')).toBeInTheDocument();
    expect(within(distCard).getByText('Kỹ thuật viên chưa có tên (11111111)')).toBeInTheDocument();
    expect(within(distCard).getByText('Kỹ thuật viên chưa có tên (22222222)')).toBeInTheDocument();
    expect(within(distCard).getByText('Kỹ thuật viên chưa có tên (33333333)')).toBeInTheDocument();
    expect(within(distCard).getByText('Kỹ thuật viên chưa có tên (44444444)')).toBeInTheDocument();
    expect(within(distCard).queryByText(idNull)).not.toBeInTheDocument();
    expect(within(distCard).queryByText(idSelf)).not.toBeInTheDocument();
    expect(within(distCard).queryByText('Người dùng')).not.toBeInTheDocument();
  }
});

it('falls back safely when AI confidence band names collide with Object.prototype keys', async () => {
  server.use(
    http.get(`${base}/reports/ai-performance`, () => HttpResponse.json({
      totalAnalyses: 3,
      succeededAnalyses: 3,
      failedAnalyses: 0,
      acceptedCount: 1,
      overriddenCount: 1,
      rejectedCount: 1,
      pendingCount: 0,
      acceptanceRate: 33.3,
      byConfidenceBand: [
        { band: 'constructor', total: 1, accepted: 1, overridden: 0, rejected: 0, pending: 0 },
        { band: 'toString', total: 1, accepted: 0, overridden: 1, rejected: 0, pending: 0 },
        { band: '__proto__', total: 1, accepted: 0, overridden: 0, rejected: 1, pending: 0 },
      ],
    })),
  );
  const { Wrapper } = createTestWrapper();
  const { container } = render(<ReportsPage />, { wrapper: Wrapper });

  const aiCard = container.querySelector('.rp-ai-card');
  expect(aiCard).toBeInstanceOf(HTMLElement);
  if (aiCard instanceof HTMLElement) {
    expect(await within(aiCard).findByText('constructor')).toBeInTheDocument();
    expect(within(aiCard).getByText('toString')).toBeInTheDocument();
    expect(within(aiCard).getByText('__proto__')).toBeInTheDocument();
  }
});
