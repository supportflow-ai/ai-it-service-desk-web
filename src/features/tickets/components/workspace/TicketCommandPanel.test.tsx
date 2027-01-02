import { proof } from '../../../../../tests/proof';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { ticketA, user } from '../../../../../tests/fixtures';
import { allowedActionsFor } from '../../../../../tests/allowedActions';
import { sessionStore } from '@/features/auth';
import { TicketCategory, TicketStatus } from '../../model/ticket.types';
import type { TicketView } from '../../model/ticketPermissions';
import { TicketCommandPanel } from './TicketCommandPanel';

interface PanelOptions {
  view?: TicketView;
  onReload?: () => void;
  requesterId?: string;
  assignedToId?: string | null;
  /** The caller leads the ticket's support team. */
  lead?: boolean;
  /** The backend sent no allowedActions (a ticket read from a list). */
  omitActions?: boolean;
}

function renderPanel(roles: string[], status: TicketStatus, { view = 'workspace', onReload = () => {}, requesterId = ticketA.requesterId, assignedToId = null, lead = false, omitActions = false }: PanelOptions = {}) {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })));
  const base = { ...ticketA, categoryId: TicketCategory.NET, status, requesterId, assignedToId };
  const ticket = omitActions ? base : { ...base, allowedActions: allowedActionsFor(roles, user.userId, base, { lead }) };
  const { Wrapper } = createTestWrapper();
  render(<TicketCommandPanel ticket={ticket} onReload={onReload} view={view} />, { wrapper: Wrapper });
}

it('gives an agent claim on a submitted ticket but no owner-only commands', async () => {
  renderPanel(['Agent'], TicketStatus.Submitted);
  expect(await screen.findByRole('button', { name: /Nhận xử lý/ })).toBeEnabled();
  expect(screen.queryByRole('button', { name: /Hủy vé/ })).not.toBeInTheDocument();
});

it('does not offer close or reopen to a plain agent on a resolved ticket', async () => {
  renderPanel(['Agent'], TicketStatus.Resolved);
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Đóng vé/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Mở lại vé/ })).not.toBeInTheDocument();
});

it('lets admin close or reopen a resolved ticket they do not own', async () => {
  renderPanel(['Admin'], TicketStatus.Resolved);
  expect(await screen.findByRole('button', { name: /Đóng vé/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Mở lại vé/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Nhận xử lý/ })).not.toBeInTheDocument();
});

it('lets admin claim a submitted ticket, as the backend allows', async () => {
  renderPanel(['Admin'], TicketStatus.Submitted);
  expect(await screen.findByRole('button', { name: /Nhận xử lý/ })).toBeEnabled();
});

it('treats an agent viewing their own request as its requester: cancel, but no claim', async () => {
  renderPanel(['Agent'], TicketStatus.Submitted, { view: 'requester', requesterId: user.userId });
  expect(await screen.findByRole('button', { name: /Hủy vé/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Nhận xử lý/ })).not.toBeInTheDocument();
});

it('keeps owner commands off the workspace for a plain agent, even on their own ticket', async () => {
  renderPanel(['Agent'], TicketStatus.Submitted, { requesterId: user.userId });
  expect(await screen.findByRole('button', { name: /Nhận xử lý/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Hủy vé/ })).not.toBeInTheDocument();
});

it('does not offer cancel to a requester who does not own the ticket', async () => {
  renderPanel(['Requester'], TicketStatus.Submitted, { view: 'requester' });
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Hủy vé/ })).not.toBeInTheDocument();
});

it('lets the requester cancel their submitted ticket after confirmation', async () => {
  const calls: string[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/cancel`, () => {
    calls.push('cancel');
    return HttpResponse.json({ ...ticketA, status: TicketStatus.Cancelled });
  }));
  renderPanel(['Requester'], TicketStatus.Submitted, { view: 'requester', requesterId: user.userId });
  await userEvent.click(await screen.findByRole('button', { name: /Hủy vé/ }));
  expect(calls).toEqual([]);
  await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận hủy' }));
  await waitFor(() => expect(calls).toEqual(['cancel']));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('explains a rejected transition and offers a reload instead of retrying', async () => {
  let claims = 0;
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/claim`, () => {
    claims += 1;
    return HttpResponse.json({ error: 'Cannot claim ticket in status InProgress' }, { status: 400 });
  }));
  const onReload = vi.fn();
  renderPanel(['Agent'], TicketStatus.Submitted, { onReload });
  await userEvent.click(await screen.findByRole('button', { name: /Nhận xử lý/ }));
  expect(await screen.findByText(/Không thể chuyển trạng thái/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
  expect(claims).toBe(1);
});

it('sends the revision on screen and asks for a reload when someone else changed the ticket', async () => {
  const sent: (string | null)[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/claim`, ({ request }) => {
    sent.push(new URL(request.url).searchParams.get('expectedRevision'));
    return HttpResponse.json({ error: 'Dữ liệu đã bị thay đổi bởi người khác.' }, { status: 409 });
  }));
  const onReload = vi.fn();
  renderPanel(['Agent'], TicketStatus.Submitted, { onReload });
  await userEvent.click(await screen.findByRole('button', { name: /Nhận xử lý/ }));
  expect(await screen.findByText(/Ticket vừa được người khác cập nhật/)).toBeInTheDocument();
  expect(sent).toEqual([String(ticketA.revision)]);

  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
  expect(screen.queryByText(/Ticket vừa được người khác cập nhật/)).not.toBeInTheDocument();
  expect(sent).toHaveLength(1);
});

it('explains a claim lost to another agent and offers a reload', async () => {
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/claim`, () => (
    HttpResponse.json({ error: 'Vé đã được phân công cho kỹ thuật viên khác.' }, { status: 403 })
  )));
  const onReload = vi.fn();
  renderPanel(['Agent'], TicketStatus.Submitted, { onReload });
  await userEvent.click(await screen.findByRole('button', { name: /Nhận xử lý/ }));
  expect(await screen.findByText(/ticket vừa được giao cho kỹ thuật viên khác/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
});

it('explains a resolve rejected for lack of permission and offers a reload', async () => {
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/resolve`, () => (
    HttpResponse.json({ error: 'Forbidden' }, { status: 403 })
  )));
  const onReload = vi.fn();
  renderPanel(['Agent'], TicketStatus.InProgress, { onReload, assignedToId: user.userId });
  await userEvent.click(await screen.findByRole('button', { name: /Giải quyết/ }));
  await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận giải quyết' }));
  expect(await screen.findByText(/chỉ kỹ thuật viên được phân công, Trưởng nhóm phụ trách hoặc Quản trị viên/)).toBeInTheDocument();
  expect(screen.queryByText(/Không thể nhận xử lý/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
});

it('lets the requester edit their submitted ticket, prefilled, saving with the revision on screen', async () => {
  const sent: unknown[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/update`, async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({ ...ticketA, requesterId: user.userId, title: 'Không vào được VPN' });
  }));
  renderPanel(['Requester'], TicketStatus.Submitted, { view: 'requester', requesterId: user.userId });
  await userEvent.click(await screen.findByRole('button', { name: /Sửa yêu cầu/ }));
  const title = await screen.findByLabelText(/Tiêu đề yêu cầu/);
  expect(title).toHaveValue(ticketA.title);
  expect(screen.getByLabelText('Mô tả chi tiết')).toHaveValue(ticketA.description);
  await userEvent.clear(title);
  await userEvent.type(title, 'Không vào được VPN');
  await userEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(sent).toEqual([
    { title: 'Không vào được VPN', categoryId: 'NET', description: ticketA.description, expectedRevision: ticketA.revision },
  ]));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('keeps the typed changes and offers a reload when the ticket changed meanwhile', async () => {
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/update`, () => (
    HttpResponse.json({ error: 'Dữ liệu đã bị thay đổi bởi người khác.' }, { status: 409 })
  )));
  const onReload = vi.fn();
  renderPanel(['Requester'], TicketStatus.Submitted, { view: 'requester', requesterId: user.userId, onReload });
  await userEvent.click(await screen.findByRole('button', { name: /Sửa yêu cầu/ }));
  const title = await screen.findByLabelText(/Tiêu đề yêu cầu/);
  await userEvent.type(title, ' (bổ sung)');
  await userEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  expect(await screen.findByText(/Ticket vừa được người khác cập nhật/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
  expect(screen.getByLabelText(/Tiêu đề yêu cầu/)).toHaveValue(`${ticketA.title} (bổ sung)`);
});

it('offers edit only while Submitted, and on the workspace only to an admin', async () => {
  renderPanel(['Requester'], TicketStatus.Assigned, { view: 'requester', requesterId: user.userId });
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Sửa yêu cầu/ })).not.toBeInTheDocument();
});

it.each([['Admin', true], ['Agent', false]] as const)('shows edit on the workspace to %s: %s', async (role, shown) => {
  renderPanel([role], TicketStatus.Submitted);
  expect(await screen.findByRole('button', { name: /Nhận xử lý/ })).toBeInTheDocument();
  // The claim button comes from the ticket alone, so the signed-in user may not have loaded yet: wait for the edit button.
  if (shown) expect(await screen.findByRole('button', { name: /Sửa yêu cầu/ })).toBeInTheDocument();
  else expect(screen.queryByRole('button', { name: /Sửa yêu cầu/ })).not.toBeInTheDocument();
});

it('offers nothing when the backend sent no allowedActions, even to an admin', async () => {
  renderPanel(['Admin'], TicketStatus.Submitted, { omitActions: true });
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Nhận xử lý/ })).not.toBeInTheDocument();
});

it('does not offer resolve to an agent who is neither the assignee nor the team lead', async () => {
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: '00000000-0000-0000-0000-000000000099' });
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Giải quyết/ })).not.toBeInTheDocument();
});

it('offers resolve to the team lead of a ticket held by someone else', async () => {
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: '00000000-0000-0000-0000-000000000099', lead: true });
  expect(await screen.findByRole('button', { name: /Giải quyết/ })).toBeEnabled();
});

it('lets the assigned agent pause an in-progress ticket, waiting for the requester by default', async () => {
  const sent: unknown[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/pending`, async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({ ...ticketA, status: TicketStatus.PendingUser });
  }));
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: user.userId });
  expect(screen.queryByRole('button', { name: /Tiếp tục xử lý/ })).not.toBeInTheDocument();
  await userEvent.click(await screen.findByRole('button', { name: /Tạm dừng/ }));
  expect(sent).toEqual([]);
  await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận tạm dừng' }));
  await waitFor(() => expect(sent).toEqual([{ status: TicketStatus.PendingUser, expectedRevision: ticketA.revision }]));
});

it('sends PendingExternal when the agent chooses to wait for a third party', async () => {
  const sent: unknown[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/pending`, async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({ ...ticketA, status: TicketStatus.PendingExternal });
  }));
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: user.userId });
  await userEvent.click(await screen.findByRole('button', { name: /Tạm dừng/ }));
  await userEvent.click(await screen.findByLabelText(/Chờ đối tác/));
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận tạm dừng' }));
  await waitFor(() => expect(sent).toEqual([{ status: TicketStatus.PendingExternal, expectedRevision: ticketA.revision }]));
});

it.each([TicketStatus.PendingUser, TicketStatus.PendingExternal])('lets the assigned agent resume a ticket paused as %s with the revision on screen', async (status) => {
  const sent: (string | null)[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/resume`, ({ request }) => {
    sent.push(new URL(request.url).searchParams.get('expectedRevision'));
    return HttpResponse.json({ ...ticketA, status: TicketStatus.InProgress });
  }));
  renderPanel(['Agent'], status, { assignedToId: user.userId });
  expect(screen.queryByRole('button', { name: /Tạm dừng/ })).not.toBeInTheDocument();
  await userEvent.click(await screen.findByRole('button', { name: /Tiếp tục xử lý/ }));
  await waitFor(() => expect(sent).toEqual([String(ticketA.revision)]));
});

it('offers neither pause nor resume to an agent who is not the assignee or team lead, nor on the requester screen', async () => {
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: '00000000-0000-0000-0000-000000000099' });
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Tạm dừng/ })).not.toBeInTheDocument();
});

it('keeps pause off the requester screen even for the assigned agent', async () => {
  renderPanel(['Agent'], TicketStatus.InProgress, { view: 'requester', assignedToId: user.userId });
  expect(await screen.findByText(/Không có thao tác nào khả dụng/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Tạm dừng/ })).not.toBeInTheDocument();
});

it('explains a pause rejected for lack of permission and offers a reload', async () => {
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/pending`, () => HttpResponse.json({ error: 'Forbidden' }, { status: 403 })));
  const onReload = vi.fn();
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: user.userId, onReload });
  await userEvent.click(await screen.findByRole('button', { name: /Tạm dừng/ }));
  await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận tạm dừng' }));
  expect(await screen.findByText(/Bạn không thể tạm dừng hoặc tiếp tục ticket này/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
});

it('sends an optional resolution note when resolving a ticket', async () => {
  const sent: { query: string | null; body: unknown }[] = [];
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/resolve`, async ({ request }) => {
    sent.push({
      query: new URL(request.url).searchParams.get('expectedRevision'),
      body: await request.json(),
    });
    return HttpResponse.json({ ...ticketA, status: TicketStatus.Resolved });
  }));
  renderPanel(['Agent'], TicketStatus.InProgress, { assignedToId: user.userId });
  await userEvent.click(await screen.findByRole('button', { name: /Giải quyết/ }));
  await userEvent.type(screen.getByLabelText('Ghi chú giải quyết'), '  Đã hướng dẫn người dùng kết nối lại VPN  ');
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận giải quyết' }));
  await waitFor(() => expect(sent).toEqual([
    { query: String(ticketA.revision), body: { resolutionNote: 'Đã hướng dẫn người dùng kết nối lại VPN' } },
  ]));
});
