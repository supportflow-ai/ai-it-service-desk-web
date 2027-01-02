import { proof } from '../../../../tests/proof';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { RoutingRulesCard } from './RoutingRulesCard';

const NET = '00000000-0000-0000-0000-0000000000a2';
const SEC = '00000000-0000-0000-0000-0000000000a3';

const teams = [
  { id: NET, code: 'NET', name: 'Đội Mạng', isTriageQueue: false, isActive: true, members: [] },
  { id: SEC, code: 'SEC', name: 'Đội Bảo mật', isTriageQueue: false, isActive: true, members: [] },
];

const categories = [
  { code: 'NET', name: 'Mạng nội bộ', description: 'Sự cố Wi-Fi và LAN', defaultPriority: 'Medium' },
  { code: 'SEC', name: 'Bảo mật', description: 'An toàn thông tin', defaultPriority: 'High' },
];

function renderCard(roles: string[] = ['Admin']) {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })),
    http.get('http://localhost/api/categories', () => HttpResponse.json(categories)),
  );
  const { Wrapper } = createTestWrapper();
  return render(<RoutingRulesCard teams={teams} />, { wrapper: Wrapper });
}

describe('RoutingRulesCard', () => {
  it('merges categories with rules, allows Admin to upsert and delete rules', async () => {
    const actor = userEvent.setup();
    const writes: unknown[] = [];
    let deletedCategory: string | null = null;
    server.use(
      http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([
        {
          categoryId: 'NET',
          supportTeamId: NET,
          supportTeamName: 'Đội Mạng',
          supportTeamCode: 'NET',
          isActive: true,
          updatedAt: '2026-12-23T10:00:00Z',
        },
      ])),
      http.put('http://localhost/api/support-teams/routing-rules/:categoryId', async ({ params, request }) => {
        const body = await request.json() as { supportTeamId: string; isActive: boolean };
        writes.push({ categoryId: params.categoryId, body });
        return HttpResponse.json({
          categoryId: String(params.categoryId),
          supportTeamId: body.supportTeamId,
          supportTeamName: 'Đội Bảo mật',
          supportTeamCode: 'SEC',
          isActive: body.isActive,
          updatedAt: '2026-12-23T11:00:00Z',
        });
      }),
      http.delete('http://localhost/api/support-teams/routing-rules/:categoryId', ({ params }) => {
        deletedCategory = String(params.categoryId);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderCard(['Admin']);
    expect(await screen.findByText('Mạng nội bộ')).toBeInTheDocument();
    expect(screen.getByText('Bảo mật')).toBeInTheDocument();
    expect(screen.getByText('Đang áp dụng')).toBeInTheDocument();
    expect(screen.getByText('Chưa cấu hình')).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Cấu hình định tuyến SEC' }));
    const dialog = await screen.findByRole('dialog');
    await actor.click(within(dialog).getByRole('combobox', { name: 'Chọn đội hỗ trợ đích' }));
    await actor.click(await screen.findByText('Đội Bảo mật (SEC)'));
    await actor.click(within(dialog).getByRole('button', { name: 'Lưu quy tắc' }));
    await waitFor(() => expect(writes).toEqual([
      { categoryId: 'SEC', body: { supportTeamId: SEC, isActive: true } },
    ]));

    await actor.click(screen.getByRole('button', { name: 'Xóa quy tắc NET' }));
    const confirmTitle = await screen.findByText('Xóa quy tắc định tuyến NET?');
    const popover = confirmTitle.closest<HTMLElement>('[role="tooltip"]');
    if (!popover) throw new Error('Popconfirm tooltip missing');
    await actor.click(within(popover).getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(deletedCategory).toBe('NET'));
  });

  it('shows read-only view for non-Admin Agent role', async () => {
    server.use(
      http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([])),
    );
    renderCard(['Agent']);
    expect(await screen.findByText(/Chế độ chỉ xem/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cấu hình định tuyến/ })).not.toBeInTheDocument();
  });

  it('shows error state with retry when loading rules fails', async () => {
    const actor = userEvent.setup();
    let attempts = 0;
    server.use(
      http.get('http://localhost/api/support-teams/routing-rules', () => {
        attempts += 1;
        if (attempts === 1) return HttpResponse.json({ error: 'Boom' }, { status: 500 });
        return HttpResponse.json([]);
      }),
    );

    renderCard(['Admin']);
    await actor.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(attempts).toBe(2));
  });

  it('sends expectedRevision when editing an existing routing rule and explains 409 conflicts', async () => {
    const actor = userEvent.setup();
    const sent: unknown[] = [];
    server.use(
      http.get('http://localhost/api/support-teams/routing-rules', () => HttpResponse.json([
        {
          categoryId: 'NET',
          supportTeamId: NET,
          supportTeamName: 'Đội Mạng',
          supportTeamCode: 'NET',
          isActive: true,
          updatedAt: '2026-12-23T10:00:00Z',
          revision: 4,
        },
      ])),
      http.put('http://localhost/api/support-teams/routing-rules/NET', async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ title: 'Conflict', status: 409 }, { status: 409 });
      }),
    );

    renderCard(['Admin']);
    await screen.findByText('Đang áp dụng');
    await actor.click(screen.getByRole('button', { name: 'Cấu hình định tuyến NET' }));
    const dialog = await screen.findByRole('dialog');
    await actor.click(within(dialog).getByRole('button', { name: 'Lưu quy tắc' }));
    await waitFor(() => expect(sent).toEqual([{ supportTeamId: NET, isActive: true, expectedRevision: 4 }]));
    expect(await within(dialog).findByText('Quy tắc định tuyến đã được cập nhật ở nơi khác. Danh sách đã được làm mới, vui lòng mở lại để sửa.')).toBeInTheDocument();
  });
});
