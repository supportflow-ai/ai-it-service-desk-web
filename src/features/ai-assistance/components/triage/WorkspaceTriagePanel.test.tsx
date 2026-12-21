import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { server } from '../../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../../tests/render';
import { WorkspaceTriagePanel } from './WorkspaceTriagePanel';

const TICKET = '10000000-0000-0000-0000-000000000001';
const ANALYSIS_ID = '00000000-0000-0000-0000-0000000000c1';

/** What the backend sends: every enum is a number. */
const wireAnalysis = {
  outcome: 0, suggestedCategory: 1, suggestedImpact: 0, suggestedUrgency: 1,
  categoryScore: 0.9, impactScore: 0.7, urgencyScore: 0.8,
  categoryConfidence: 2, impactConfidence: 1, urgencyConfidence: 2,
  requiresManualTriage: false, failureReason: null, validationErrors: [],
  analysisId: ANALYSIS_ID, analyzedTicketRevision: 5, isStale: false, decisionStatus: 'Pending',
};

it('shows the not-enabled state without calling any AI endpoint', () => {
  // The test server fails on any unhandled request, so rendering proves no HTTP is sent.
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} onTicketChanged={() => {}} />, { wrapper: Wrapper });
  expect(screen.getByText('Gợi ý AI chưa được bật cho ticket này.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Chấp nhận|Accept/ })).not.toBeInTheDocument();
});

it('fetches and renders the analysis when enabled', async () => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(wireAnalysis)));
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  const matches = await screen.findAllByText('Mạng & Wi-Fi');
  expect(matches.length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
});

it('submits one decision for the analysis and refetches the ticket', async () => {
  let submittedBody: unknown;
  const onTicketChanged = vi.fn();
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(wireAnalysis)),
    http.post('http://localhost/api/tickets/:id/triage/decision', async ({ request }) => {
      submittedBody = await request.json();
      return HttpResponse.json({ ticketId: TICKET, decision: 1, appliedToTicket: true, message: null });
    }),
  );
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={onTicketChanged} enabled />, { wrapper: Wrapper });
  await userEvent.click(await screen.findByRole('button', { name: 'Chấp nhận' }));
  await waitFor(() => {
    expect(submittedBody).toEqual({ decision: 1, expectedRevision: 5, analysisId: ANALYSIS_ID });
    expect(onTicketChanged).toHaveBeenCalled();
  });
});

it('blocks the decision when the ticket revision is unknown', async () => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(wireAnalysis)));
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  expect(await screen.findByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
  expect(screen.getByText(/Chưa có revision/)).toBeInTheDocument();
});

it('shows the stale warning and lets the agent run a new analysis', async () => {
  let reanalyzed = false;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({ ...wireAnalysis, isStale: true })),
    http.post('http://localhost/api/tickets/:id/ai-analyze', () => {
      reanalyzed = true;
      return HttpResponse.json(wireAnalysis);
    }),
  );
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  const reanalyzeBtn = await screen.findByRole('button', { name: 'Phân tích lại' });
  expect(screen.getByText('Gợi ý cũ')).toBeInTheDocument();
  await userEvent.click(reanalyzeBtn);
  await waitFor(() => expect(reanalyzed).toBe(true));
  await waitFor(() => expect(screen.queryByText('Gợi ý cũ')).not.toBeInTheDocument());
});

it('offers a first analysis instead of the not-enabled state when the AI service answers 503', async () => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status: 503 })));
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  expect(await screen.findByText('Chưa có gợi ý AI cho ticket này.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Phân tích bằng AI' })).toBeEnabled();
});

it('shows a first-analysis prompt when the ticket has never been analyzed, and runs one on request', async () => {
  let analyzed = false;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({
      outcome: 1, suggestedCategory: null, suggestedImpact: null, suggestedUrgency: null,
      categoryScore: null, impactScore: null, urgencyScore: null,
      categoryConfidence: null, impactConfidence: null, urgencyConfidence: null,
      requiresManualTriage: false, failureReason: null, validationErrors: [],
      analysisId: null, analyzedTicketRevision: null, isStale: false, decisionStatus: 'Pending',
    })),
    http.post('http://localhost/api/tickets/:id/ai-analyze', () => {
      analyzed = true;
      return HttpResponse.json(wireAnalysis);
    }),
  );
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  const analyzeBtn = await screen.findByRole('button', { name: 'Phân tích bằng AI' });
  expect(screen.getByText('Chưa có gợi ý AI cho ticket này.')).toBeInTheDocument();
  expect(screen.queryByText('Dịch vụ AI tạm thời không khả dụng.')).not.toBeInTheDocument();
  await userEvent.click(analyzeBtn);
  await waitFor(() => expect(analyzed).toBe(true));
  const matches = await screen.findAllByText('Mạng & Wi-Fi');
  expect(matches.length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
});

it('disables the first-analysis button while running, and keeps it usable to retry after a failure', async () => {
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status: 503 })),
    http.post('http://localhost/api/tickets/:id/ai-analyze', () => new HttpResponse(null, { status: 503 })),
  );
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  const analyzeBtn = await screen.findByRole('button', { name: 'Phân tích bằng AI' });
  await userEvent.click(analyzeBtn);
  expect(await screen.findByText('Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Phân tích bằng AI' })).toBeEnabled();
});

it('reloads the analysis and the ticket when a decision is refused with 409, and says why', async () => {
  let analysisReads = 0;
  const onTicketChanged = vi.fn();
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => {
      analysisReads += 1;
      return HttpResponse.json(wireAnalysis);
    }),
    http.post('http://localhost/api/tickets/:id/triage/decision', () => HttpResponse.json({ error: 'stale' }, { status: 409 })),
  );
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={onTicketChanged} enabled />, { wrapper: Wrapper });
  await userEvent.click(await screen.findByRole('button', { name: 'Chấp nhận' }));
  expect(await screen.findByText(/Ticket vừa thay đổi nên gợi ý đã được tải lại/)).toBeInTheDocument();
  await waitFor(() => {
    expect(onTicketChanged).toHaveBeenCalledTimes(1);
    expect(analysisReads).toBe(2);
  });
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
});

it.each([
  ['a decision', 'triage/decision'],
  ['a new analysis', 'ai-analyze'],
])('says the AI service is unavailable when %s gets 503, and keeps the action to try again', async (_label, path) => {
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({ ...wireAnalysis, isStale: path === 'ai-analyze' })),
    http.post(`http://localhost/api/tickets/:id/${path}`, () => new HttpResponse(null, { status: 503 })),
  );
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={TICKET} ticketRevision={5} onTicketChanged={() => {}} enabled />, { wrapper: Wrapper });
  const action = path === 'ai-analyze' ? 'Phân tích lại' : 'Chấp nhận';
  await userEvent.click(await screen.findByRole('button', { name: action }));
  expect(await screen.findByText('Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: action })).toBeEnabled();
});

it('reads the analysis again when an edit advances the ticket revision', async () => {
  const { Wrapper, queryClient } = createTestWrapper();
  queryClient.setDefaultOptions({ queries: { staleTime: Infinity } });
  let reads = 0;
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => {
    reads++;
    return HttpResponse.json({ ...wireAnalysis, isStale: reads > 1 });
  }));
  const panel = (revision: number) => <WorkspaceTriagePanel ticketId={TICKET} ticketRevision={revision}
    onTicketChanged={() => {}} sessionVersion={1} enabled />;
  const view = render(panel(5), { wrapper: Wrapper });
  await screen.findAllByText('Mạng & Wi-Fi');
  view.rerender(panel(6));
  await waitFor(() => expect(reads).toBe(2));
  expect(await screen.findByText('Gợi ý cũ')).toBeInTheDocument();
});
