import { proof } from '../../../../tests/proof';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { agentDirectory, namedAgent, ticketA, ticketB, user, timelineItemA } from '../../../../tests/fixtures';
import { allowedActionsFor } from '../../../../tests/allowedActions';
import { sessionStore } from '@/features/auth';
import { TicketStatus } from '../model/ticket.types';
import { TicketWorkspacePage } from './TicketWorkspacePage';

let requests: string[] = [];

function renderAt(ticketId: string) {
  const { Wrapper, queryClient } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[`/agent-workspace/tickets/${ticketId}`]}>
      <Routes><Route path="/agent-workspace/tickets/:id" element={<TicketWorkspacePage />} /></Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
  return queryClient;
}

/** The ticket as the backend sends it to an Agent; `lead` makes that agent the lead of the ticket's team. */
function withActions<T extends { status: number; requesterId: string; assignedToId: string | null }>(ticket: T, lead = false) {
  return { ...ticket, allowedActions: allowedActionsFor(['Agent'], user.userId, ticket, { lead }) };
}

function renderWorkspace(ticket: typeof ticketA = ticketA) {
  server.use(
    http.get(`http://localhost/api/tickets/${ticket.id}`, ({ request }) => {
      requests.push(new URL(request.url).pathname);
      return HttpResponse.json(withActions(ticket));
    }),
    http.get(`http://localhost/api/tickets/${ticket.id}/timeline`, ({ request }) => {
      requests.push(new URL(request.url).pathname);
      return HttpResponse.json([timelineItemA]);
    }),
  );
  renderAt(ticket.id);
}

function sidebarField(label: string) {
  const card = screen.getByText('Thông tin ticket').closest<HTMLElement>('.ant-card');
  if (!card) throw new Error('Ticket info card is missing');
  const term = within(card).getByText(label, { selector: 'dt' });
  const value = term.nextElementSibling;
  if (!(value instanceof HTMLElement)) throw new Error(`No value for ${label}`);
  return value;
}

beforeEach(() => {
  requests = [];
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Agent'] })),
    http.get(`http://localhost/api/tickets/${ticketA.id}/attachments`, () => HttpResponse.json([])),
    http.get('http://localhost/api/users', () => HttpResponse.json(agentDirectory)),
  );
});

it('renders workspace with real ticket data and dynamic timeline', async () => {
  renderWorkspace();
  expect(await screen.findByRole('heading', { name: ticketA.title })).toBeInTheDocument();
  expect(await screen.findByText(timelineItemA.content)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Nhận xử lý/i })).toBeEnabled();
  expect(screen.getByRole('button', { name: /Gửi bình luận/i })).toBeDisabled();
  expect(requests).toEqual([`/api/tickets/${ticketA.id}`, `/api/tickets/${ticketA.id}/timeline`]);
});

it('lays out only metadata the backend returns, without invented values', async () => {
  renderWorkspace();
  await screen.findByRole('heading', { name: ticketA.title });
  expect(within(sidebarField('Mã ticket')).getByText(ticketA.ticketNumber)).toBeInTheDocument();
  expect(sidebarField('Danh mục')).toHaveTextContent('Mạng & Wi-Fi');
  expect(sidebarField('Người yêu cầu')).toHaveTextContent('Chưa có thông tin');
  expect(sidebarField('Phụ trách')).toHaveTextContent('Chưa phân công');
  expect(sidebarField('Ưu tiên')).toHaveTextContent('P3 · Trung bình');
});

it('says so when the backend has set no priority', async () => {
  renderWorkspace({ ...ticketA, priority: null });
  await screen.findByRole('heading', { name: ticketA.title });
  expect(sidebarField('Ưu tiên')).toHaveTextContent('Chưa có');
});

it('names the assignee from the agent directory, whatever the status', async () => {
  renderWorkspace({ ...ticketA, status: TicketStatus.InProgress, assignedToId: namedAgent.userId });
  await screen.findByRole('heading', { name: ticketA.title });
  await waitFor(() => expect(sidebarField('Phụ trách')).toHaveTextContent('Trần Thị Bình'));
});

it('still says the ticket is assigned when the assignee is not in the directory', async () => {
  renderWorkspace({ ...ticketA, status: TicketStatus.InProgress, assignedToId: '00000000-0000-0000-0000-000000000099' });
  await screen.findByRole('heading', { name: ticketA.title });
  expect(sidebarField('Phụ trách')).toHaveTextContent('Đã phân công');
});

it('says "Bạn" when the signed-in agent holds the ticket', async () => {
  renderWorkspace({ ...ticketA, status: TicketStatus.InProgress, assignedToId: user.userId });
  await screen.findByRole('heading', { name: ticketA.title });
  expect(sidebarField('Phụ trách')).toHaveTextContent('Bạn');
});

it('runs the whole agent flow on one screen: self-assign, claim, comment, resolve', async () => {
  const actor = userEvent.setup({ delay: null });
  let status = TicketStatus.Submitted;
  let assignedToId: string | null = null;
  const timeline: (typeof timelineItemA)[] = [];
  // Only a team lead may assign, so the agent in this flow leads the team.
  const current = () => HttpResponse.json(withActions({ ...ticketA, status, assignedToId }, true));
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, current),
    http.get(`http://localhost/api/tickets/${ticketA.id}/timeline`, () => HttpResponse.json(timeline)),
    // Like the backend: assign stores the chosen agent, claim stores the caller.
    http.post(`http://localhost/api/tickets/${ticketA.id}/assign`, () => { status = TicketStatus.Assigned; assignedToId = user.userId; return current(); }),
    http.post(`http://localhost/api/tickets/${ticketA.id}/claim`, () => { status = TicketStatus.InProgress; assignedToId = user.userId; return current(); }),
    http.post(`http://localhost/api/tickets/${ticketA.id}/resolve`, () => { status = TicketStatus.Resolved; return current(); }),
    http.post(`http://localhost/api/tickets/${ticketA.id}/comments`, async ({ request }) => {
      const body = await request.json();
      const content = typeof body === 'object' && body !== null && 'content' in body ? String(body.content) : '';
      const item = { ...timelineItemA, id: `20000000-0000-0000-0000-00000000000${timeline.length + 2}`, content };
      timeline.push(item);
      return HttpResponse.json(item, { status: 201 });
    }),
  );
  const cardByTitle = (title: string) => {
    const card = screen.getByText(title).closest<HTMLElement>('.ant-card');
    if (!card) throw new Error(`${title} card is missing`);
    return card;
  };
  renderAt(ticketA.id);

  const sidebarCard = await screen.findByText('Thông tin ticket').then((heading) => {
    const card = heading.closest<HTMLElement>('.ant-card');
    if (!card) throw new Error('Ticket info card is missing');
    return card;
  });
  const sidebarValue = (label: string) => {
    const term = within(sidebarCard).getByText(label, { selector: 'dt' });
    const value = term.nextElementSibling;
    if (!(value instanceof HTMLElement)) throw new Error(`No value for ${label}`);
    return value;
  };
  const assignCard = cardByTitle('Phân công');
  const commandCard = cardByTitle('Thao tác xử lý');
  const composerCard = cardByTitle('Soạn phản hồi');
  const assignQueries = within(assignCard);
  const commandQueries = within(commandCard);
  const composerQueries = within(composerCard);

  await assignQueries.findByText('Nhận về tôi');
  await actor.click(assignQueries.getByRole('button', { name: /Nhận về tôi/ }));
  await waitFor(() => expect(sidebarValue('Phụ trách')).toHaveTextContent('Bạn'));

  await actor.click(commandQueries.getByRole('button', { name: /Nhận xử lý/ }));
  await commandQueries.findByText('Giải quyết');
  const resolveButton = commandQueries.getByRole('button', { name: /Giải quyết/ });
  expect(resolveButton).toBeInTheDocument();
  expect(assignQueries.queryByRole('button', { name: /Nhận về tôi/ })).not.toBeInTheDocument();

  fireEvent.change(composerQueries.getByRole('textbox', { name: 'Nội dung bình luận' }), { target: { value: 'Đã kiểm tra cấu hình VPN' } });
  await actor.click(composerQueries.getByRole('button', { name: 'Gửi bình luận' }));
  expect(await screen.findByText('Đã kiểm tra cấu hình VPN')).toBeInTheDocument();

  await actor.click(resolveButton);
  const confirmResolveText = await screen.findByText('Xác nhận giải quyết');
  const resolveDialog = confirmResolveText.closest<HTMLElement>('[role="dialog"]');
  if (!resolveDialog) throw new Error('Resolve dialog is missing');
  await actor.click(within(resolveDialog).getByRole('button', { name: 'Xác nhận giải quyết' }));
  await waitFor(() => expect(sidebarValue('Trạng thái')).toHaveTextContent('Đã giải quyết'));
  expect(commandQueries.getByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  // Four writes, each re-rendering the whole workspace in jsdom: 15–20 s, above the 15 s default.
}, 30_000);

it('shows a not-found page with a way back when the ticket does not exist', async () => {
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => new HttpResponse(null, { status: 404 })));
  renderAt(ticketA.id);
  expect(await screen.findByText('Không tìm thấy ticket')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Quay lại hàng đợi/ })).toHaveAttribute('href', '/agent-workspace');
});

it('shows the same not-found page and keeps the session when the ticket is out of scope (UX-04)', async () => {
  server.use(http.get(`http://localhost/api/tickets/${ticketA.id}`, () => new HttpResponse(null, { status: 403 })));
  renderAt(ticketA.id);
  expect(await screen.findByText('Không tìm thấy ticket')).toBeInTheDocument();
  expect(sessionStore.getSnapshot().token).toBe(proof('C'));
});

it('reloads the ticket when a write finds it gone, and hides the stale copy', async () => {
  let gone = false;
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, () => (gone ? new HttpResponse(null, { status: 404 }) : HttpResponse.json(withActions(ticketA)))),
    http.get(`http://localhost/api/tickets/${ticketA.id}/timeline`, () => HttpResponse.json([])),
    http.post(`http://localhost/api/tickets/${ticketA.id}/claim`, () => { gone = true; return new HttpResponse(null, { status: 404 }); }),
  );
  renderAt(ticketA.id);
  await userEvent.click(await screen.findByRole('button', { name: /Nhận xử lý/ }));
  expect(await screen.findByText('Không tìm thấy ticket')).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: ticketA.title })).not.toBeInTheDocument();
});

it('blocks every other status or assignment action while one is in flight', async () => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let status = TicketStatus.Submitted;
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json(withActions({ ...ticketA, status, assignedToId: status === TicketStatus.InProgress ? user.userId : null }, true))),
    http.get(`http://localhost/api/tickets/${ticketA.id}/timeline`, () => HttpResponse.json([])),
    http.post(`http://localhost/api/tickets/${ticketA.id}/claim`, async () => {
      await gate;
      status = TicketStatus.InProgress;
      return HttpResponse.json({ ...ticketA, status });
    }),
  );
  renderAt(ticketA.id);
  const selfAssign = await screen.findByRole('button', { name: /Nhận về tôi/ });
  await userEvent.click(screen.getByRole('button', { name: /Nhận xử lý/ }));
  await waitFor(() => expect(selfAssign).toBeDisabled());
  release();
  await waitFor(() => expect(sidebarField('Trạng thái')).toHaveTextContent('Đang xử lý'));
  await waitFor(() => expect(screen.queryByRole('button', { name: /Nhận về tôi/ })).not.toBeInTheDocument(), { timeout: 5000 });
});

it('says a closed ticket has no further actions', async () => {
  renderWorkspace({ ...ticketA, status: TicketStatus.Closed });
  expect(await screen.findByText(/Ticket đã kết thúc: không còn chuyển trạng thái/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Nhận xử lý|Giải quyết|Đóng vé|Mở lại vé|Hủy vé|Nhận về tôi|Hủy phân công|Giao việc/ }))
    .not.toBeInTheDocument();
});

it('takes only internal notes on a closed ticket: no public reply, no new file', async () => {
  renderWorkspace({ ...ticketA, status: TicketStatus.Cancelled });
  await screen.findByRole('heading', { name: ticketA.title });
  expect(screen.getByRole('button', { name: 'Phản hồi công khai' })).toBeDisabled();
  expect(screen.getByRole('textbox', { name: 'Nội dung ghi chú nội bộ' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'Gửi bình luận' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lưu ghi chú nội bộ' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Đính kèm tệp/ })).not.toBeInTheDocument();
});

it('hosts the injected AI panel for the loaded ticket and shows no invented AI data', async () => {
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json(ticketA)),
    http.get(`http://localhost/api/tickets/${ticketA.id}/timeline`, () => HttpResponse.json([])),
  );
  const { Wrapper } = createTestWrapper();
  render(
    <MemoryRouter initialEntries={[`/agent-workspace/tickets/${ticketA.id}`]}>
      <Routes>
        <Route path="/agent-workspace/tickets/:id" element={<TicketWorkspacePage aiPanel={({ ticket }) => <p>AI slot for {ticket.ticketNumber}</p>} />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
  expect(await screen.findByText(`AI slot for ${ticketA.ticketNumber}`)).toBeInTheDocument();
  expect(screen.queryByText(/92%|Bài viết tri thức/)).not.toBeInTheDocument();
});

it('preserves the operation key on network failure and renews it on edits and success', async () => {
  const actor = userEvent.setup({ delay: null });
  const keys: (string | null)[] = [];
  server.use(http.post('http://localhost/api/tickets/:id/comments', ({ request }) => {
    keys.push(request.headers.get('Idempotency-Key'));
    return keys.length <= 2 ? HttpResponse.error() : HttpResponse.json(timelineItemA, { status: 201 });
  }));
  renderWorkspace();
  const composerHeading = await screen.findByText('Soạn phản hồi');
  const composerCard = composerHeading.closest<HTMLElement>('.ant-card');
  if (!composerCard) throw new Error('Composer card is missing');
  const composerQueries = within(composerCard);
  const input = composerQueries.getByRole('textbox', { name: 'Nội dung bình luận' });
  const send = composerQueries.getByRole('button', { name: 'Gửi bình luận' });
  fireEvent.change(input, { target: { value: 'abc' } });
  for (let i = 1; i <= 2; i++) {
    await actor.click(send);
    await waitFor(() => expect(keys).toHaveLength(i));
    await waitFor(() => expect(input).toBeEnabled());
  }
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(keys[1]).toBe(keys[0]);
  fireEvent.change(input, { target: { value: 'abcd' } });
  await actor.click(send);
  await waitFor(() => expect(input).toHaveValue(''));
  fireEvent.change(input, { target: { value: 'abcd' } });
  await actor.click(send);
  await waitFor(() => expect(input).toHaveValue(''));
  expect(keys).toHaveLength(4);
  expect(new Set(keys).size).toBe(3);
});

it('displays similar tickets with links and hides them if access is later denied', async () => {
  let denied = false;
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json(withActions(ticketA))),
    http.get(`http://localhost/api/tickets/${ticketA.id}/timeline`, () => HttpResponse.json([])),
    http.get(`http://localhost/api/tickets/${ticketA.id}/similar`, () => (
      denied ? new HttpResponse(null, { status: 403 }) : HttpResponse.json([{ ...ticketB, priority: 'P2' }])
    )),
  );
  const queryClient = renderAt(ticketA.id);
  expect(await screen.findByText(ticketB.title)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: ticketB.ticketNumber })).toHaveAttribute('href', `/agent-workspace/tickets/${ticketB.id}`);

  denied = true;
  await queryClient.invalidateQueries();
  await waitFor(() => expect(screen.queryByText(ticketB.title)).not.toBeInTheDocument());
});

it('lets staff manually triage impact and urgency from the ticket info card', async () => {
  const sent: unknown[] = [];
  let priority = ticketA.priority;
  server.use(
    http.get(`http://localhost/api/tickets/${ticketA.id}`, () => HttpResponse.json(withActions({ ...ticketA, priority }))),
    http.get(`http://localhost/api/tickets/${ticketA.id}/timeline`, () => HttpResponse.json([])),
    http.post(`http://localhost/api/tickets/${ticketA.id}/triage`, async ({ request }) => {
      sent.push(await request.json());
      priority = 'P1';
      return HttpResponse.json(withActions({ ...ticketA, impact: 'High', urgency: 'High', priority: 'P1' }));
    }),
  );
  renderAt(ticketA.id);
  await userEvent.click(await screen.findByRole('button', { name: 'Phân loại thủ công' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('combobox', { name: 'Mức ảnh hưởng' }));
  await userEvent.click(screen.getAllByText('Cao')[0]!);
  await userEvent.click(within(dialog).getByRole('combobox', { name: 'Mức khẩn cấp' }));
  const highOptions = screen.getAllByText('Cao');
  await userEvent.click(highOptions[highOptions.length - 1]!);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Lưu phân loại' }));
  await waitFor(() => expect(sent).toEqual([{ impact: 2, urgency: 2, expectedRevision: ticketA.revision }]));
  await waitFor(() => expect(sidebarField('Ưu tiên')).toHaveTextContent('P1 · Khẩn cấp'));
});
