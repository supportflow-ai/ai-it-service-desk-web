import { storedSession } from '../tests/proof';
import { test, expect } from './fixtures';
import { allowedActionsFor } from '../tests/allowedActions';
import { othersPublished, ticketA, ticketB, user } from '../tests/fixtures';
import { TicketStatus } from '../src/features/tickets/model/ticket.types';
import type { TicketPriority } from '../src/features/tickets/model/ticket.types';

test('requester deletes own attachment after confirmation', async ({ page, api }) => {
  let attachments = [
    {
      id: '30000000-0000-0000-0000-000000000011',
      ticketId: ticketA.id,
      fileName: 'vpn-log.txt',
      fileSizeBytes: 128,
      contentType: 'text/plain',
      storageKey: `tickets/${ticketA.id}/attachments/vpn-log.txt`,
      uploadedBy: user.userId,
      createdAt: '2026-12-20T08:00:00Z',
    },
  ];
  const deletedIds: string[] = [];

  api.tickets = [{ ...ticketA, requesterId: user.userId }];
  await page.route(`**/api/tickets/${ticketA.id}/attachments**`, async (route) => {
    if (route.request().method() === 'DELETE') {
      const id = route.request().url().split('/').pop() ?? '';
      deletedIds.push(id);
      attachments = attachments.filter((item) => item.id !== id);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ status: 200, json: attachments });
  });

  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto(`/requester-dashboard/tickets/${ticketA.id}`);

  await expect(page.getByText('vpn-log.txt')).toBeVisible();
  await page.getByRole('button', { name: 'Xóa vpn-log.txt' }).click();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();

  await expect.poll(() => deletedIds).toEqual(['30000000-0000-0000-0000-000000000011']);
  await expect(page.getByText('Tệp đính kèm (0)')).toBeVisible();
});

test('agent workspace uses similar tickets, SLA policies popover, manual triage, and resolutionNote', async ({ page, api }) => {
  api.roles = ['Agent'];
  let currentTicket = {
    ...ticketA,
    status: TicketStatus.InProgress,
    assignedToId: user.userId,
    priority: 'P3' as TicketPriority,
  };
  api.tickets = [currentTicket];

  const triageBodies: unknown[] = [];
  const resolvePayloads: { query: string | null; body: unknown }[] = [];

  await page.route(`**/api/tickets/${ticketA.id}`, async (route) => (
    route.fulfill({ status: 200, json: { ...currentTicket, allowedActions: allowedActionsFor(['Agent'], user.userId, currentTicket) } })
  ));
  await page.route(`**/api/tickets/${ticketA.id}/similar**`, async (route) => (
    route.fulfill({ status: 200, json: [{ ...ticketB, priority: 'P2' }] })
  ));
  await page.route('**/api/sla-policies', async (route) => (
    route.fulfill({
      status: 200,
      json: [
        { priority: 'P1', firstResponseMinutes: 60, resolutionMinutes: 240 },
        { priority: 'P2', firstResponseMinutes: 120, resolutionMinutes: 480 },
      ],
    })
  ));
  await page.route(`**/api/tickets/${ticketA.id}/triage`, async (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON() as unknown;
      triageBodies.push(body);
      currentTicket = { ...currentTicket, priority: 'P1', revision: currentTicket.revision + 1 };
      return route.fulfill({ status: 200, json: { ...currentTicket, impact: 'High', urgency: 'High', allowedActions: allowedActionsFor(['Agent'], user.userId, currentTicket) } });
    }
    return route.fallback();
  });
  await page.route(`**/api/tickets/${ticketA.id}/resolve**`, async (route) => {
    const url = new URL(route.request().url());
    resolvePayloads.push({
      query: url.searchParams.get('expectedRevision'),
      body: route.request().postDataJSON() as unknown,
    });
    currentTicket = { ...currentTicket, status: TicketStatus.Resolved, revision: currentTicket.revision + 1 };
    return route.fulfill({ status: 200, json: { ...currentTicket, allowedActions: allowedActionsFor(['Agent'], user.userId, currentTicket) } });
  });

  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);

  // Similar tickets panel
  await expect(page.getByText('Ticket tương tự')).toBeVisible();
  await expect(page.getByText(ticketB.title)).toBeVisible();

  // SLA policies popover
  await page.getByRole('button', { name: 'Chính sách SLA' }).click();
  await expect(page.getByText('Chính sách SLA (P1–P4)')).toBeVisible();
  await expect(page.getByText('Phản hồi 1 giờ · Giải quyết 4 giờ')).toBeVisible();

  // Manual triage dialog
  await page.getByRole('button', { name: 'Phân loại thủ công' }).click();
  const triageDialog = page.getByRole('dialog');
  await triageDialog.getByRole('combobox', { name: 'Mức ảnh hưởng' }).click();
  await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').getByText('Cao', { exact: true }).click();
  await triageDialog.getByRole('combobox', { name: 'Mức khẩn cấp' }).click();
  await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)').last().getByText('Cao', { exact: true }).click();
  await triageDialog.getByRole('button', { name: 'Lưu phân loại' }).click();
  await expect.poll(() => triageBodies).toEqual([{ impact: 2, urgency: 2, expectedRevision: ticketA.revision }]);
  await expect(
    page.getByRole('complementary', { name: 'Ngữ cảnh ticket và gợi ý AI' }).getByText('P1 · Khẩn cấp'),
  ).toBeVisible();

  // Resolve with optional resolutionNote
  await page.getByRole('button', { name: /Giải quyết/ }).click();
  const resolveDialog = page.getByRole('dialog');
  await resolveDialog.getByLabel('Ghi chú giải quyết').fill('Đã khởi động lại dịch vụ VPN gateway');
  await resolveDialog.getByRole('button', { name: 'Xác nhận giải quyết' }).click();
  await expect.poll(() => resolvePayloads).toEqual([
    { query: String(ticketA.revision + 1), body: { resolutionNote: 'Đã khởi động lại dịch vụ VPN gateway' } },
  ]);
});

test('knowledge reader displays popular tag chips from /knowledge/tags and filters on click', async ({ page, api }) => {
  api.articles = [
    { ...othersPublished, id: '40000000-0000-0000-0000-000000000011', title: 'Hướng dẫn VPN', tags: ['vpn'] },
    { ...othersPublished, id: '40000000-0000-0000-0000-000000000012', title: 'Cấu hình Wifi', tags: ['wifi'] },
  ];
  await page.route('**/api/knowledge/tags', async (route) => (
    route.fulfill({
      status: 200,
      json: [
        { name: 'vpn', articleCount: 1 },
        { name: 'wifi', articleCount: 1 },
      ],
    })
  ));

  await page.addInitScript(record => localStorage.setItem('sd.session', record), storedSession());
  await page.goto('/knowledge');

  await expect(page.getByRole('button', { name: 'vpn (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'vpn (1)' }).click();
  await expect(page).toHaveURL(/tag=vpn/);
  await expect(page.getByRole('link', { name: 'Hướng dẫn VPN' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cấu hình Wifi' })).toHaveCount(0);
});
