import { proof } from '../../../../tests/proof';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { TeamManagementPage } from './TeamManagementPage';

const TRIAGE = '00000000-0000-0000-0000-0000000000a0';
const NET = '00000000-0000-0000-0000-0000000000a2';
const triageTeam = { id: TRIAGE, code: 'MANUAL_TRIAGE', name: 'Phân loại thủ công', isTriageQueue: true, isActive: true, members: [] };
const netTeam = {
  id: NET,
  code: 'NET',
  name: 'Đội Mạng',
  isTriageQueue: false,
  isActive: true,
  members: [{ userId: 'u-1', displayName: 'Trần Thị Bình', isLead: true }],
};
const staff = [{ userId: 'u-1', fullName: 'Trần Thị Bình' }, { userId: 'u-2', fullName: 'Lê Văn Cường' }];

/** `teams` null makes the team list fail. */
function renderPage(teams: object[] | null = [triageTeam, netTeam]) {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Admin'] })),
    http.get('http://localhost/api/users', ({ request }) => (
      HttpResponse.json(new URL(request.url).searchParams.get('role') === 'Agent' ? staff : [])
    )),
    http.get('http://localhost/api/support-teams', () => (
      teams ? HttpResponse.json(teams) : HttpResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 })
    )),
  );
  const { Wrapper } = createTestWrapper();
  return render(<TeamManagementPage />, { wrapper: Wrapper });
}

describe('TeamManagementPage', () => {
  it('lists each team with its code, triage tag and members', async () => {
    renderPage();
    expect(await screen.findByText('Đội Mạng')).toBeInTheDocument();
    expect(screen.getByText('Phân loại thủ công')).toBeInTheDocument();
    expect(screen.getByText('Hàng đợi phân loại')).toBeInTheDocument();
    expect(screen.getByText('NET')).toBeInTheDocument();
    expect(screen.getByText('Trần Thị Bình')).toBeInTheDocument();
    expect(screen.getByText('Trưởng nhóm')).toBeInTheDocument();
    expect(screen.getByText('Đội chưa có thành viên.')).toBeInTheDocument();
    expect(screen.getByText(/chỉ hiện các đội đang hoạt động/)).toBeInTheDocument();
  });

  it('says so and offers a retry when the team list cannot be loaded', async () => {
    renderPage(null);
    expect(await screen.findByRole('button', { name: /Thử lại/ }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByText('Đội Mạng')).not.toBeInTheDocument();
  });

  it('creates a team with the trimmed code and name', async () => {
    const actor = userEvent.setup();
    const sent: unknown[] = [];
    renderPage([netTeam]);
    server.use(http.post('http://localhost/api/support-teams', async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ ...netTeam, id: TRIAGE, code: 'SEC', name: 'Đội Bảo mật', members: [] }, { status: 201 });
    }));
    await screen.findByText('Đội Mạng');
    await actor.click(screen.getByRole('button', { name: /Tạo đội/ }));
    const dialog = await screen.findByRole('dialog');
    await actor.click(within(dialog).getByLabelText('Mã đội'));
    await actor.paste(' SEC ');
    await actor.click(within(dialog).getByLabelText('Tên đội'));
    await actor.paste('Đội Bảo mật');
    await actor.click(within(dialog).getByRole('button', { name: 'Tạo đội' }));
    await waitFor(() => expect(sent).toEqual([{ code: 'SEC', name: 'Đội Bảo mật' }]));
  });

  it('says the code is taken when the backend answers 409', async () => {
    const actor = userEvent.setup();
    renderPage([netTeam]);
    server.use(http.post('http://localhost/api/support-teams', () => HttpResponse.json({ error: 'trùng' }, { status: 409 })));
    await screen.findByText('Đội Mạng');
    await actor.click(screen.getByRole('button', { name: /Tạo đội/ }));
    const dialog = await screen.findByRole('dialog');
    await actor.click(within(dialog).getByLabelText('Mã đội'));
    await actor.paste('NET');
    await actor.click(within(dialog).getByLabelText('Tên đội'));
    await actor.paste('Đội Mạng 2');
    await actor.click(within(dialog).getByRole('button', { name: 'Tạo đội' }));
    expect(await within(dialog).findByText('Mã đội này đã tồn tại. Hãy chọn mã khác.')).toBeInTheDocument();
  });

  it('deactivates a team from the edit dialog, but not the triage queue', async () => {
    const actor = userEvent.setup();
    const sent: unknown[] = [];
    const cardHead = (teamName: string) => {
      const card = screen.getByText(teamName).closest<HTMLElement>('.ant-card');
      const head = card?.querySelector<HTMLElement>('.ant-card-head');
      if (!head) throw new Error(`Missing card header for ${teamName}`);
      return head;
    };
    renderPage();
    server.use(http.put(`http://localhost/api/support-teams/${NET}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ ...netTeam, isActive: false });
    }));
    await screen.findByText('Đội Mạng', undefined, { timeout: 5000 });
    await actor.click(within(cardHead('Đội Mạng')).getByRole('button', { name: 'Sửa đội Đội Mạng' }));
    let dialog = await screen.findByRole('dialog');
    await actor.click(within(dialog).getByRole('switch'));
    expect(within(dialog).getByText(/Đội sẽ không còn trong danh sách đội/)).toBeInTheDocument();
    await actor.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(sent).toEqual([{ name: 'Đội Mạng', isActive: false }]));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await actor.click(within(cardHead('Phân loại thủ công')).getByRole('button', { name: 'Sửa đội Phân loại thủ công' }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('switch')).toBeDisabled();
  });

  it('adds a member as lead from the staff directory', async () => {
    const actor = userEvent.setup();
    const sent: unknown[] = [];
    renderPage([netTeam]);
    server.use(http.post(`http://localhost/api/support-teams/${NET}/members`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ userId: 'u-2', displayName: 'Lê Văn Cường', isLead: true }, { status: 201 });
    }));
    await screen.findByText('Đội Mạng');
    await actor.click(await screen.findByRole('combobox', { name: 'Thêm thành viên vào Đội Mạng' }));
    await actor.click(await screen.findByText('Lê Văn Cường'));
    await actor.click(screen.getByRole('checkbox', { name: 'Đặt làm Trưởng nhóm' }));
    await actor.click(screen.getByRole('button', { name: /Thêm/ }));
    await waitFor(() => expect(sent).toEqual([{ userId: 'u-2', isLead: true }]));
  });

  it('removes a member after confirmation', async () => {
    const actor = userEvent.setup();
    let removed = 0;
    renderPage([netTeam]);
    server.use(http.delete(`http://localhost/api/support-teams/${NET}/members/u-1`, () => {
      removed += 1;
      return new HttpResponse(null, { status: 204 });
    }));
    await screen.findByText('Đội Mạng', undefined, { timeout: 5000 });
    const memberRow = screen.getByText('Trần Thị Bình').closest<HTMLElement>('tr');
    if (!memberRow) throw new Error('Member row is missing');
    await actor.click(within(memberRow).getByRole('button', { name: 'Xóa Trần Thị Bình khỏi Đội Mạng' }));
    expect(removed).toBe(0);
    const confirmTitle = await screen.findByText('Xóa Trần Thị Bình khỏi đội?', undefined, { timeout: 5000 });
    const popover = confirmTitle.closest<HTMLElement>('[role="tooltip"]');
    if (!popover) throw new Error('Popconfirm tooltip is missing');
    await actor.click(within(popover).getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(removed).toBe(1), { timeout: 5000 });
  }, 30000);

  it('sends expectedRevision when updating a team and shows a conflict message on 409', async () => {
    const actor = userEvent.setup();
    const sent: unknown[] = [];
    const versionedTeam = { ...netTeam, revision: 7 };
    renderPage([versionedTeam]);
    server.use(http.put(`http://localhost/api/support-teams/${NET}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ title: 'Conflict', status: 409, detail: 'stale revision' }, { status: 409 });
    }));
    await screen.findByText('Đội Mạng');
    await actor.click(screen.getByRole('button', { name: 'Sửa đội Đội Mạng' }));
    const dialog = await screen.findByRole('dialog');
    await actor.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(sent).toEqual([{ name: 'Đội Mạng', isActive: true, expectedRevision: 7 }]));
    expect(await within(dialog).findByText('Thông tin đội đã được cập nhật ở nơi khác. Danh sách đã được làm mới, vui lòng mở lại để sửa.')).toBeInTheDocument();
  });
});
