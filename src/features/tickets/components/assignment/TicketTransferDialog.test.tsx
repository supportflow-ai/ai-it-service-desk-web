import { proof } from '../../../../../tests/proof';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { agentDirectory, ticketA, user } from '../../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { TicketCategory, TicketStatus } from '../../model/ticket.types';
import { TicketTransferDialog } from './TicketTransferDialog';

const L1 = '00000000-0000-0000-0000-0000000000a1';
const NET = '00000000-0000-0000-0000-0000000000a2';
const listedTeams = [
  { id: L1, code: 'L1', name: 'IT Helpdesk Cấp 1', isTriageQueue: false, isActive: true, members: [] },
  { id: NET, code: 'NET', name: 'Đội Mạng & Hạ tầng', isTriageQueue: false, isActive: true, members: [] },
];

const testTicket = {
  ...ticketA,
  categoryId: TicketCategory.NET,
  status: TicketStatus.Submitted,
  supportTeamId: L1,
};

/** `teams` null makes the team list fail. */
function renderDialog(open = true, onClose = vi.fn(), onReload = vi.fn(), ticket = testTicket, teams: object[] | null = listedTeams) {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Agent'] })),
    http.get('http://localhost/api/users', () => HttpResponse.json(agentDirectory)),
    http.get('http://localhost/api/support-teams', () => (
      teams ? HttpResponse.json(teams) : HttpResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 })
    )),
  );
  const { Wrapper } = createTestWrapper();
  return render(
    <TicketTransferDialog ticket={ticket} open={open} onClose={onClose} onReload={onReload} />,
    { wrapper: Wrapper },
  );
}

describe('TicketTransferDialog', () => {
  it('names the current team and the suggested team from the backend list', async () => {
    renderDialog();
    expect(screen.getByText('Điều phối & Chuyển đội xử lý')).toBeInTheDocument();
    expect(await screen.findByText('IT Helpdesk Cấp 1')).toBeInTheDocument();
    expect(screen.getByText('Đội Mạng & Hạ tầng')).toBeInTheDocument();
    expect(screen.getByText('Áp dụng gợi ý')).toBeInTheDocument();
    expect(screen.getByText(/không thuộc đội mới, ticket sẽ được gỡ phân công/)).toBeInTheDocument();
  });

  it('offers no suggestion when the backend lists no team for the category', async () => {
    renderDialog(true, vi.fn(), vi.fn(), testTicket, [listedTeams[0]!]);
    expect(await screen.findByText('IT Helpdesk Cấp 1')).toBeInTheDocument();
    expect(screen.queryByText('Áp dụng gợi ý')).not.toBeInTheDocument();
    expect(screen.queryByText(/Gợi ý theo danh mục/)).not.toBeInTheDocument();
  });

  it('says so and offers a retry when the team list cannot be loaded', async () => {
    renderDialog(true, vi.fn(), vi.fn(), testTicket, null);
    expect(await screen.findByText('Không tải được danh sách đội hỗ trợ.', undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    expect(screen.queryByText('Áp dụng gợi ý')).not.toBeInTheDocument();
  });

  it('validates required fields before submitting', async () => {
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: /Xác nhận chuyển đội/i }));
    expect(await screen.findByText('Vui lòng nhập lý do chuyển đội')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn đội nhóm tiếp nhận')).toBeInTheDocument();
  });

  it('validates reason length minimum 10 characters', async () => {
    renderDialog();
    await userEvent.type(screen.getByLabelText('Lý do chuyển đội'), 'Ngắn');
    await userEvent.click(screen.getByRole('button', { name: /Xác nhận chuyển đội/i }));
    expect(await screen.findByText('Lý do chuyển đội phải có ít nhất 10 ký tự')).toBeInTheDocument();
  });

  it('sends targetTeamId, reason and expectedRevision to /transfer, nothing else', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(`http://localhost/api/tickets/${testTicket.id}/transfer`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ ...testTicket, supportTeamId: NET });
      }),
    );

    const onClose = vi.fn();
    renderDialog(true, onClose);

    await userEvent.click(await screen.findByText('Áp dụng gợi ý'));
    await userEvent.type(screen.getByLabelText('Lý do chuyển đội'), 'Sự cố liên quan tới router core cần Đội Mạng hỗ trợ cấu hình');
    await userEvent.click(screen.getByRole('button', { name: /Xác nhận chuyển đội/i }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({
      targetTeamId: NET,
      reason: 'Sự cố liên quan tới router core cần Đội Mạng hỗ trợ cấu hình',
      expectedRevision: testTicket.revision,
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('handles 409 conflict error and allows reload', async () => {
    server.use(
      http.post(`http://localhost/api/tickets/${testTicket.id}/transfer`, () =>
        HttpResponse.json({ error: 'Dữ liệu đã bị thay đổi bởi người khác.' }, { status: 409 }),
      ),
    );

    const onReload = vi.fn();
    renderDialog(true, vi.fn(), onReload);

    await userEvent.click(await screen.findByText('Áp dụng gợi ý'));
    await userEvent.type(screen.getByLabelText('Lý do chuyển đội'), 'Sự cố chuyển sang đội mạng xử lý gấp');
    await userEvent.click(screen.getByRole('button', { name: /Xác nhận chuyển đội/i }));

    expect(await screen.findByText(/Ticket vừa được người khác cập nhật/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
    expect(onReload).toHaveBeenCalled();
  });
});
