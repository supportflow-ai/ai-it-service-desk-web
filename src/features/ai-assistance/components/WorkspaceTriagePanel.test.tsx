import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import { analysisId, triageWire } from '../../../../tests/aiTriage';
import { WorkspaceTriagePanel } from './WorkspaceTriagePanel';

const ticketId = '10000000-0000-0000-0000-000000000001';

function renderPanel(props: Partial<Parameters<typeof WorkspaceTriagePanel>[0]> = {}) {
  const { Wrapper, queryClient } = createTestWrapper();
  const onTicketChanged = vi.fn();
  const view = render(<WorkspaceTriagePanel ticketId={ticketId} onTicketChanged={onTicketChanged}
    ticketRevision={7} sessionVersion={1} enabled {...props} />, { wrapper: Wrapper });
  return { ...view, queryClient, onTicketChanged };
}

it('keeps AI disabled by default without calling an endpoint', () => {
  const { Wrapper } = createTestWrapper();
  render(<WorkspaceTriagePanel ticketId={ticketId} onTicketChanged={() => {}} />, { wrapper: Wrapper });
  expect(screen.getByText('Gợi ý AI chưa được bật cho ticket này.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Chấp nhận/ })).not.toBeInTheDocument();
});

it('accepts one whole analysis using the currently displayed ticket revision', async () => {
  let body: unknown;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post(`http://localhost/api/tickets/${ticketId}/triage/decision`, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ ticketId, decision: 1, appliedToTicket: true, message: 'ok' });
    }),
  );
  const { onTicketChanged } = renderPanel();
  expect(await screen.findByText('Mạng & Wi-Fi')).toBeInTheDocument();
  await userEvent.click(await screen.findByRole('button', { name: 'Chấp nhận tất cả' }));
  await waitFor(() => expect(body).toEqual({ decision: 1, analysisId, expectedRevision: 7 }));
  await waitFor(() => expect(onTicketChanged).toHaveBeenCalledOnce());
});

it('requires a reason before rejecting the whole analysis', async () => {
  let body: unknown;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post(`http://localhost/api/tickets/${ticketId}/triage/decision`, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ ticketId, decision: 3, appliedToTicket: false, message: 'ok' });
    }),
  );
  renderPanel();
  await userEvent.click(await screen.findByRole('button', { name: 'Từ chối tất cả' }));
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận từ chối' }));
  expect(await screen.findByText('Nhập lý do quyết định.')).toBeInTheDocument();
  expect(body).toBeUndefined();
  fireEvent.change(screen.getByLabelText('Lý do quyết định'), { target: { value: ' Không khớp sự cố ' } });
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận từ chối' }));
  await waitFor(() => expect(body).toEqual({ decision: 3, analysisId, expectedRevision: 7, reason: 'Không khớp sự cố' }));
});

it('requires both impact and urgency when overriding the whole analysis', async () => {
  let body: unknown;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post(`http://localhost/api/tickets/${ticketId}/triage/decision`, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ ticketId, decision: 2, appliedToTicket: true, message: 'ok' });
    }),
  );
  renderPanel();
  fireEvent.click(await screen.findByRole('button', { name: 'Ghi đè phân loại' }));
  fireEvent.change(screen.getByLabelText('Lý do quyết định'), { target: { value: 'Kiểm tra thực tế' } });
  const apply = screen.getByRole('button', { name: 'Áp dụng phân loại' });
  await userEvent.click(apply);
  expect(await screen.findByText('Chọn mức ảnh hưởng.')).toBeInTheDocument();
  expect(screen.getByText('Chọn mức khẩn cấp.')).toBeInTheDocument();
  expect(body).toBeUndefined();
  fireEvent.mouseDown(screen.getByLabelText('Mức ảnh hưởng'));
  fireEvent.click(await screen.findByTitle('Cao'));
  fireEvent.mouseDown(screen.getByLabelText('Mức khẩn cấp'));
  fireEvent.click(within(await screen.findByRole('listbox')).getByTitle('Trung bình'));
  await userEvent.click(apply);
  await waitFor(() => expect(body).toEqual({ decision: 2, analysisId, expectedRevision: 7, impact: 2, urgency: 1, reason: 'Kiểm tra thực tế' }));
});

it.each([403, 404])('clears private analysis data when refetch returns %i', async (status) => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)));
  const { queryClient } = renderPanel();
  await screen.findByText('Mạng & Wi-Fi');
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status })));
  await act(async () => { await queryClient.invalidateQueries({ queryKey: ['ai-assistance'] }); });
  await waitFor(() => expect(screen.queryByText('Mạng & Wi-Fi')).not.toBeInTheDocument());
  expect(screen.queryByRole('button', { name: 'Chấp nhận tất cả' })).not.toBeInTheDocument();
  expect(queryClient.getQueriesData({ queryKey: ['ai-assistance'] }).every(([, data]) => data === null)).toBe(true);
});

it.each([409, 503])('keeps input and requires a manual reload after HTTP %i without retry', async (status) => {
  let attempts = 0;
  let reads = 0;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => { reads++; return HttpResponse.json(triageWire); }),
    http.post(`http://localhost/api/tickets/${ticketId}/triage/decision`, () => { attempts++; return new HttpResponse(null, { status }); }),
  );
  renderPanel();
  await userEvent.click(await screen.findByRole('button', { name: 'Từ chối tất cả' }));
  fireEvent.change(screen.getByLabelText('Lý do quyết định'), { target: { value: 'Lý do được giữ' } });
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận từ chối' }));
  await screen.findByRole('button', { name: 'Tải lại' });
  expect(attempts).toBe(1);
  expect(screen.getByLabelText('Lý do quyết định')).toHaveValue('Lý do được giữ');
  expect(screen.getByRole('button', { name: 'Xác nhận từ chối' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  await waitFor(() => expect(reads).toBe(2));
  expect(attempts).toBe(1);
});

it('uses ai-analyze for stale analysis and disables decisions until a fresh result arrives', async () => {
  let triggered = 0;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({ ...triageWire, isStale: true })),
    http.post('http://localhost/api/tickets/:id/ai-analyze', () => { triggered++; return HttpResponse.json(triageWire); }),
  );
  renderPanel();
  expect(await screen.findByRole('button', { name: 'Chấp nhận tất cả' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích lại' }));
  await waitFor(() => expect(triggered).toBe(1));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Chấp nhận tất cả' })).toBeEnabled());
});

it.each([403, 404])('clears private analysis data after a forbidden decision returns %i', async (status) => {
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post(`http://localhost/api/tickets/${ticketId}/triage/decision`, () => new HttpResponse(null, { status })),
  );
  const { queryClient } = renderPanel();
  await userEvent.click(await screen.findByRole('button', { name: 'Chấp nhận tất cả' }));
  await screen.findByRole('button', { name: 'Tải lại' });
  expect(screen.queryByText('Mạng & Wi-Fi')).not.toBeInTheDocument();
  expect(queryClient.getQueriesData({ queryKey: ['ai-assistance'] }).every(([, data]) => data === null)).toBe(true);
});

it.each([
  { analysisId: null },
  { decisionStatus: 'Accepted' },
  { requiresManualTriage: true },
  { suggestedImpact: null },
  { suggestedUrgency: null },
])('does not accept an ineligible analysis: %j', async (change) => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({ ...triageWire, ...change })));
  renderPanel();
  expect(await screen.findByRole('button', { name: 'Chấp nhận tất cả' })).toBeDisabled();
});

it('cannot write without the current ticket revision', async () => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)));
  renderPanel({ ticketRevision: null });
  expect(await screen.findByRole('button', { name: 'Chấp nhận tất cả' })).toBeDisabled();
});

it('drops a late decision response when the session scope changes', async () => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let writes = 0;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post(`http://localhost/api/tickets/${ticketId}/triage/decision`, async () => {
      writes++;
      await gate;
      return HttpResponse.json({ ticketId, decision: 1, appliedToTicket: true, message: 'ok' });
    }),
  );
  const { rerender, onTicketChanged, queryClient } = renderPanel();
  await userEvent.click(await screen.findByRole('button', { name: 'Chấp nhận tất cả' }));
  await waitFor(() => expect(writes).toBe(1));
  const previousMutation = queryClient.getMutationCache().getAll().find((mutation) => mutation.state.status === 'pending');
  expect(previousMutation).toBeDefined();
  queryClient.clear();
  rerender(<WorkspaceTriagePanel ticketId={ticketId} ticketRevision={9} sessionVersion={2} enabled onTicketChanged={onTicketChanged} />);
  await screen.findByRole('button', { name: 'Chấp nhận tất cả' });
  await act(async () => { release(); await gate; });
  await waitFor(() => expect(previousMutation?.state.status).toBe('success'));
  expect(onTicketChanged).not.toHaveBeenCalled();
  expect(queryClient.getQueriesData({ queryKey: ['ai-assistance'] })).toHaveLength(1);
});

it('clears staff data when a successful refetch downgrades to the requester projection', async () => {
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)));
  const { queryClient } = renderPanel();
  await screen.findByText('Mạng & Wi-Fi');
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({
    outcome: 0, suggestedCategory: 1, categoryConfidence: 2, requiresManualTriage: false, failureReason: null,
  })));
  await act(async () => { await queryClient.invalidateQueries({ queryKey: ['ai-assistance'] }); });
  await waitFor(() => expect(screen.queryByText('Mạng & Wi-Fi')).not.toBeInTheDocument());
  expect(queryClient.getQueriesData({ queryKey: ['ai-assistance'] }).every(([, data]) => data === null)).toBe(true);
});

it('cancels an older background read before applying the newly requested analysis', async () => {
  let reads = 0;
  let releaseRead = () => {};
  let releasePost = () => {};
  const readGate = new Promise<void>((resolve) => { releaseRead = resolve; });
  const postGate = new Promise<void>((resolve) => { releasePost = resolve; });
  let posts = 0;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', async () => {
      if (++reads > 1) await readGate;
      return HttpResponse.json(triageWire);
    }),
    http.post('http://localhost/api/tickets/:id/ai-analyze', async () => {
      posts++;
      await postGate;
      return HttpResponse.json({ ...triageWire, suggestedCategory: 2 });
    }),
  );
  const { queryClient } = renderPanel();
  await screen.findByText('Mạng & Wi-Fi');
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích lại' }));
  await waitFor(() => expect(posts).toBe(1));
  let pendingRead: Promise<void>;
  act(() => { pendingRead = queryClient.refetchQueries({ queryKey: ['ai-assistance'] }); });
  await waitFor(() => expect(reads).toBe(2));
  await act(async () => { releasePost(); await postGate; });
  await screen.findByText('VPN');
  try {
    await waitFor(() => expect(queryClient.isFetching({ queryKey: ['ai-assistance'] })).toBe(0));
  } finally {
    await act(async () => { releaseRead(); await readGate; await pendingRead; });
  }
  expect(screen.getByText('VPN')).toBeInTheDocument();
});

it('does not restore old private data after the session ends before the host can remount', async () => {
  let current = true;
  let release = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let posts = 0;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post('http://localhost/api/tickets/:id/ai-analyze', async () => {
      posts++;
      await gate;
      return HttpResponse.json(triageWire);
    }),
  );
  const { queryClient } = renderPanel({ isCurrentSession: () => current });
  await screen.findByText('Mạng & Wi-Fi');
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích lại' }));
  await waitFor(() => expect(posts).toBe(1));
  const previousMutation = queryClient.getMutationCache().getAll().find((mutation) => mutation.state.status === 'pending');
  current = false;
  queryClient.clear();
  await act(async () => { release(); await gate; });
  await waitFor(() => expect(previousMutation?.state.status).toBe('success'));
  expect(queryClient.getQueriesData({ queryKey: ['ai-assistance'] }).every(([, data]) => data === undefined || data === null)).toBe(true);
});

it.each([403, 404, 'requester'] as const)('does not restore staff data from an analysis response after a restricted read: %s', async (restriction) => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let posts = 0;
  server.use(
    http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)),
    http.post('http://localhost/api/tickets/:id/ai-analyze', async () => {
      posts++;
      await gate;
      return HttpResponse.json(triageWire);
    }),
  );
  const { queryClient } = renderPanel();
  await screen.findByText('Mạng & Wi-Fi');
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích lại' }));
  await waitFor(() => expect(posts).toBe(1));
  const previousMutation = queryClient.getMutationCache().getAll().find((mutation) => mutation.state.status === 'pending');
  server.use(http.get('http://localhost/api/tickets/:id/triage', () => typeof restriction === 'number'
    ? new HttpResponse(null, { status: restriction })
    : HttpResponse.json({ outcome: 0, requiresManualTriage: false, suggestedCategory: 1, categoryConfidence: 2, failureReason: null })));
  await act(async () => { await queryClient.refetchQueries({ queryKey: ['ai-assistance'] }); });
  await waitFor(() => expect(screen.queryByText('Mạng & Wi-Fi')).not.toBeInTheDocument());
  await act(async () => { release(); await gate; });
  await waitFor(() => expect(previousMutation?.state.status).toBe('success'));
  expect(screen.queryByText('Mạng & Wi-Fi')).not.toBeInTheDocument();
  expect(queryClient.getQueriesData({ queryKey: ['ai-assistance'] }).every(([, data]) => data === null)).toBe(true);
});
