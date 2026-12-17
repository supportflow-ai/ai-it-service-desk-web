import { test, expect } from './fixtures';
import { ownDraft, ticketA, ticketB } from '../tests/fixtures';

// SlaSummaryDto as the backend sends it; the client only renders it.
const slaClock = { targetMinutes: 60, elapsedMinutes: 90, remainingMinutes: -30, deadline: '2026-12-10T09:00:00Z', isBreached: true, state: 'RunningBreached' };
const slaOf = (overallStatus: string) => ({ isApplicable: true, evaluatedAt: '2026-12-10T08:00:00Z', overallStatus, firstResponse: slaClock, resolution: slaClock });

test('login → own tickets → detail → logout', async ({ page, api }) => {
  await page.goto('/requester-dashboard/tickets');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email', { exact: true }).fill('synthetic@example.invalid');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('synthetic-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/requester-dashboard\/tickets$/);
  await page.getByRole('link', { name: ticketA.ticketNumber }).click();
  await expect(page.getByRole('heading', { name: ticketA.title })).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
  expect(api.requests).toContain('POST /api/auth/login');
});

test('restored session creates a ticket with the existing payload and URL', async ({ page, api }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/tickets/new');
  await page.getByLabel('Tiêu đề yêu cầu').fill('Yêu cầu mạng mới');
  await page.getByLabel('Danh mục sự cố').click();
  await page.getByText('Mạng & Wi-Fi', { exact: true }).click();
  await page.getByLabel('Mô tả chi tiết').fill('Không thể truy cập mạng nội bộ.');
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/requester-dashboard/tickets/${ticketA.id}$`));
  await expect(page.getByRole('heading', { name: ticketA.title })).toBeVisible();
  expect(api.createdPayload).toEqual({ title: 'Yêu cầu mạng mới', categoryId: 'NET', description: 'Không thể truy cập mạng nội bộ.' });
});

test('an oversized description stays editable and sends no create request until corrected', async ({ page, api }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/tickets/new');
  await page.getByLabel('Tiêu đề yêu cầu').fill('Yêu cầu mạng mới');
  await page.getByLabel('Danh mục sự cố').click();
  await page.getByText('Mạng & Wi-Fi', { exact: true }).click();
  const description = page.getByLabel('Mô tả chi tiết');
  await description.fill('x'.repeat(10001));
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
  await expect(page.getByText('Mô tả tối đa 10000 ký tự.')).toBeVisible();
  await expect(description).toHaveValue('x'.repeat(10001));
  expect(api.createdPayload).toBeNull();
  await description.fill('x'.repeat(10000));
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/requester-dashboard/tickets/${ticketA.id}$`));
  expect(api.createdPayload).toEqual({ title: 'Yêu cầu mạng mới', categoryId: 'NET', description: 'x'.repeat(10000) });
});

test('server paging uses page=2 and displays the returned page', async ({ page, api }) => {
  api.tickets = Array.from({ length: 12 }, (_, index) => ({ ...ticketA,
    id: `10000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`,
    ticketNumber: `IT-2026-${index + 1}`, title: `Ticket ${index + 1}`,
  }));
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/requester-dashboard/tickets');
  await expect(page.getByRole('link', { name: 'IT-2026-1', exact: true })).toBeVisible();
  await page.locator('.ant-pagination-next').click();
  await expect(page.getByRole('link', { name: 'IT-2026-11', exact: true })).toBeVisible();
  expect(api.requests.some((request) => request.includes('tickets/me?page=2&pageSize=10'))).toBe(true);
});

test('an expired session explains itself on the sign-in page, then returns to the page after signing in', async ({ page, api }) => {
  api.meStatus = 401;
  await page.addInitScript(() => localStorage.setItem('token', 'expired'));
  await page.goto('/requester-dashboard/tickets');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.')).toBeVisible();
  api.meStatus = 200;
  await page.getByLabel('Email', { exact: true }).fill('synthetic@example.invalid');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('synthetic-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/requester-dashboard\/tickets$/);
  await expect(page.getByText('Phiên đăng nhập đã hết hạn')).toHaveCount(0);
});

test('a session that cannot be checked can still be left: sign out from the error screen', async ({ page, api }) => {
  api.meStatus = 500;
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/requester-dashboard/tickets');
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
  await expect(page.getByText('Phiên đăng nhập đã hết hạn')).toHaveCount(0);
});

test('restore error preserves the session and allows retry', async ({ page, api }) => {
  api.meStatus = 500;
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/requester-dashboard/tickets');
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('restored');
  api.meStatus = 200;
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('link', { name: ticketA.ticketNumber })).toBeVisible();
});

test('resource 403 preserves the session', async ({ page, api }) => {
  api.detailStatus = 403;
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/requester-dashboard/tickets/${ticketA.id}`);
  await expect(page.getByText('Không tìm thấy ticket')).toBeVisible();
  await expect(page.getByRole('link', { name: /Quay lại danh sách/ })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBe('restored');
});

for (const [role, path, allowed] of [
  ['Requester', '/agent-workspace', false],
  ['Requester', '/tickets/new', true],
  ['Agent', '/tickets/new', true],
  ['Admin', '/tickets/new', true],
  ['Agent', '/agent-workspace', true],
  ['Agent', '/admin-panel', false],
  ['Admin', '/agent-workspace', true],
  ['Admin', '/admin-panel', true],
  ['Requester', '/knowledge/manage', false],
  ['Requester', `/knowledge/manage/${ownDraft.id}`, false],
  ['Requester', `/knowledge/manage/${ownDraft.id}/edit`, false],
  ['Agent', '/knowledge/manage', true],
  ['Admin', '/knowledge/manage', true],
  ['Requester', '/knowledge', true],
  ['Agent', '/knowledge', true],
  ['Admin', '/knowledge', true],
] as const) {
  test(`${role} route policy: ${path}`, async ({ page, api }) => {
    api.roles = [role];
    await page.addInitScript(() => localStorage.setItem('token', 'restored'));
    await page.goto(path);
    await expect(page).toHaveURL(allowed ? path : '/403');
    if (!allowed) await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
    else if (path === '/agent-workspace') await expect(page.getByRole('heading', { name: 'Hàng đợi xử lý' })).toBeVisible();
    else if (path === '/tickets/new') await expect(page.getByRole('heading', { name: 'Tạo yêu cầu' })).toBeVisible();
    else if (path === '/knowledge/manage' || path === '/knowledge') await expect(page.getByRole('heading', { name: 'Kho tri thức' })).toBeVisible();
    else if (path === '/admin-panel') await expect(page.getByRole('heading', { name: 'Quản trị phân quyền người dùng' })).toBeVisible();
    else await expect(page.getByText(/chưa được hỗ trợ/)).toBeVisible();
  });
}

test('Admin workspace preserves UI with commands and live timeline', async ({ page, api }) => {
  api.roles = ['Admin'];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);
  await expect(page.getByRole('heading', { name: ticketA.title })).toBeVisible();
  await expect(page.getByText('Chưa có trao đổi nào cho ticket này.')).toBeVisible();
  // Backend ClaimTicketUseCase accepts Agent or Admin, and Admin may also cancel a submitted ticket.
  await expect(page.getByRole('button', { name: /Hủy vé/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Nhận xử lý/i })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gửi bình luận', exact: true })).toBeDisabled();
  await expect(page.getByText('Ticket được tạo mới')).toHaveCount(0);
  // The triage panel is on: it shows the latest analysis and one decision for it, not the "not enabled" notice.
  await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeVisible();
  await expect(page.getByText('Gợi ý AI chưa được bật cho ticket này.')).toHaveCount(0);
  // The directories load beside the ticket, so only the set of requests is fixed, not their order.
  expect([...api.requests].sort()).toEqual([
    'GET /api/auth/me', `GET /api/tickets/${ticketA.id}`, 'GET /api/departments', 'GET /api/support-teams', 'GET /api/users?role=Admin', 'GET /api/users?role=Agent',
    `GET /api/tickets/${ticketA.id}/timeline`, `GET /api/tickets/${ticketA.id}/attachments`, `GET /api/tickets/${ticketA.id}/triage`,
  ].sort());
});

test('a visitor sees the landing page at / and reaches sign in; other pages still ask to sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Gửi yêu cầu IT một lần/ })).toBeVisible();
  await expect(page.getByText('Sắp có')).toHaveCount(2);
  await page.getByRole('main').getByRole('link', { name: 'Đăng nhập' }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/tickets/new');
  await expect(page).toHaveURL(/\/login$/);
});

test('a signed-in requester at / sees the overview, not the landing page', async ({ page, api }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Gửi yêu cầu IT một lần/ })).toHaveCount(0);
  await expect(page.getByText('Chờ tiếp nhận')).toBeVisible();
  expect(api.requests).toContain('GET /api/auth/me');
});

test('keeps the landing header at the top while scrolling', async ({ page }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  await expect(header).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
});

test('an agent pauses a ticket for an outside party, then resumes it, with the revision each time', async ({ page, api }) => {
  api.roles = ['Agent'];
  api.tickets = [{ ...ticketA, status: 2, assignedToId: '00000000-0000-0000-0000-000000000001' }];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);
  await page.getByRole('button', { name: /Tạm dừng/ }).click();
  await page.getByRole('radio', { name: 'Chờ đối tác bên ngoài xử lý' }).check();
  await page.getByRole('button', { name: 'Xác nhận tạm dừng' }).click();
  await expect(page.getByRole('button', { name: /Tiếp tục xử lý/ })).toBeVisible();
  await page.getByRole('button', { name: /Tiếp tục xử lý/ }).click();
  await expect(page.getByRole('button', { name: /Tạm dừng/ })).toBeVisible();
  expect(api.statusWrites).toEqual([
    { key: `POST /api/tickets/${ticketA.id}/pending`, body: { status: 9, expectedRevision: 7 } },
    { key: `POST /api/tickets/${ticketA.id}/resume`, body: { expectedRevision: 8 } },
  ]);
});

test('the agent queue shows each ticket SLA and asks the backend for the chosen SLA status', async ({ page, api }) => {
  api.roles = ['Agent'];
  api.tickets = [{ ...ticketA, sla: slaOf('AtRisk') }, { ...ticketB, sla: slaOf('Breached') }];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto('/agent-workspace');
  await expect(page.getByText('Ticket A')).toBeVisible();
  await expect(page.getByText('Sắp vi phạm')).toBeVisible();
  await expect(page.getByText('Đã vi phạm')).toBeVisible();
  await page.getByRole('combobox', { name: 'SLA' }).click();
  await page.getByRole('option', { name: 'Đã vi phạm' }).click();
  await expect(page.getByText('Ticket A')).toHaveCount(0);
  await expect(page.getByText('Ticket B')).toBeVisible();
  expect(api.requests.some((request) => request.startsWith('GET /api/tickets/queue') && request.includes('slaStatus=Breached'))).toBe(true);
});

test('the ticket workspace shows both SLA clocks from the backend evaluation', async ({ page, api }) => {
  api.roles = ['Agent'];
  api.tickets = [{ ...ticketA, status: 2, assignedToId: '00000000-0000-0000-0000-000000000001', sla: slaOf('Breached') }];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);
  await expect(page.getByRole('region', { name: 'Phản hồi đầu tiên' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Giải quyết' })).toBeVisible();
  await expect(page.getByText('Đã vi phạm').first()).toBeVisible();
});

const agentTicket = () => ({ ...ticketA, status: 2, assignedToId: '00000000-0000-0000-0000-000000000001' });

test('an agent resolves a ticket after confirming, sending the revision on screen', async ({ page, api }) => {
  api.roles = ['Agent'];
  api.tickets = [agentTicket()];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);
  await page.getByRole('button', { name: /Giải quyết/ }).click();
  expect(api.statusWrites).toEqual([]);
  await page.getByRole('button', { name: 'Xác nhận giải quyết' }).click();
  await expect(page.getByRole('button', { name: 'Xác nhận giải quyết' })).toHaveCount(0);
  expect(api.statusWrites).toEqual([{ key: `POST /api/tickets/${ticketA.id}/resolve`, body: { expectedRevision: 7 } }]);
  await expect(page.getByRole('button', { name: /Tạm dừng/ })).toHaveCount(0);
});

test('a resolve refused with 409 says the ticket changed and offers a reload', async ({ page, api }) => {
  api.roles = ['Agent'];
  api.tickets = [agentTicket()];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/agent-workspace/tickets/${ticketA.id}`);
  await expect(page.getByRole('button', { name: /Giải quyết/ })).toBeVisible();
  const changed = api.tickets[0];
  if (changed) changed.revision += 1;
  await page.getByRole('button', { name: /Giải quyết/ }).click();
  await page.getByRole('button', { name: 'Xác nhận giải quyết' }).click();
  await expect(page.getByText(/vừa được người khác cập nhật/)).toBeVisible();
  await page.getByRole('button', { name: 'Tải lại' }).click();
  await expect(page.getByText(/vừa được người khác cập nhật/)).toHaveCount(0);
  await page.getByRole('button', { name: /Giải quyết/ }).click();
  await page.getByRole('button', { name: 'Xác nhận giải quyết' }).click();
  await expect.poll(() => api.statusWrites.length).toBe(2);
  expect(api.statusWrites.map((write) => (write.body as { expectedRevision: number }).expectedRevision)).toEqual([7, 8]);
});

test('the owner edits a submitted ticket and the update carries the new content and the revision', async ({ page, api }) => {
  api.roles = ['Requester'];
  api.tickets = [{ ...ticketA, requesterId: '00000000-0000-0000-0000-000000000001' }];
  await page.addInitScript(() => localStorage.setItem('token', 'restored'));
  await page.goto(`/requester-dashboard/tickets/${ticketA.id}`);
  await page.getByRole('button', { name: /Sửa/ }).click();
  await page.getByLabel(/Tiêu đề yêu cầu/).fill('Ticket A đã sửa');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(0);
  expect(api.statusWrites).toHaveLength(1);
  expect(api.statusWrites[0]).toMatchObject({ key: `POST /api/tickets/${ticketA.id}/update`, body: { title: 'Ticket A đã sửa', categoryId: 'NET', expectedRevision: 7 } });
  await expect(page.getByRole('heading', { name: 'Ticket A đã sửa' })).toBeVisible();
});

const triagePath = `/agent-workspace/tickets/${ticketA.id}`;
const decisionKey = `POST /api/tickets/${ticketA.id}/triage/decision`;

test.describe('agent AI triage panel', () => {
  test.beforeEach(async ({ page, api }) => {
    api.roles = ['Agent'];
    await page.addInitScript(() => localStorage.setItem('token', 'restored'));
    await page.goto(triagePath);
    await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeVisible();
  });

  test('accept sends decision 1 with the ticket revision and the analysis id', async ({ page, api }) => {
    await page.getByRole('button', { name: 'Chấp nhận' }).click();
    await expect(page.getByText('Chấp nhận', { exact: true })).toHaveCount(0);
    expect(api.triageWrites).toEqual([{ key: decisionKey, body: { decision: 1, expectedRevision: ticketA.revision, analysisId: '00000000-0000-0000-0000-0000000000c1' } }]);
  });

  test('reject asks for confirmation first and then sends decision 3', async ({ page, api }) => {
    await page.getByRole('button', { name: 'Từ chối', exact: true }).click();
    expect(api.triageWrites).toEqual([]);
    await page.getByRole('button', { name: 'Xác nhận từ chối' }).click();
    await expect.poll(() => api.triageWrites.length).toBe(1);
    expect(api.triageWrites[0]).toMatchObject({ key: decisionKey, body: { decision: 3 } });
  });

  test('override needs a reason, then sends decision 2 with the chosen values', async ({ page, api }) => {
    await page.getByRole('button', { name: 'Chọn giá trị khác' }).click();
    await page.getByRole('button', { name: 'Áp dụng' }).click();
    expect(api.triageWrites).toEqual([]);
    await page.getByRole('combobox', { name: 'Mức khẩn cấp thay thế' }).click();
    await page.locator('.ant-select-dropdown:visible .ant-select-item-option').last().click();
    await page.getByLabel('Lý do điều chỉnh').fill('Ảnh hưởng nhiều người dùng.');
    await page.getByRole('button', { name: 'Áp dụng' }).click();
    await expect.poll(() => api.triageWrites.length).toBe(1);
    expect(api.triageWrites[0]).toMatchObject({ key: decisionKey, body: { decision: 2, urgency: 2, reason: 'Ảnh hưởng nhiều người dùng.' } });
  });

  test('a 409 explains that the ticket changed, reloads the analysis and the ticket, and keeps the buttons', async ({ page, api }) => {
    const count = (path: string) => api.requests.filter((request) => request === `GET /api/tickets/${ticketA.id}${path}`).length;
    const triageBefore = count('/triage');
    const ticketBefore = count('');
    api.triageDecisionStatus = 409;
    await page.getByRole('button', { name: 'Chấp nhận' }).click();
    await expect(page.getByText('Ticket vừa thay đổi nên gợi ý đã được tải lại. Hãy xem lại rồi quyết định.')).toBeVisible();
    await expect.poll(() => count('/triage')).toBeGreaterThan(triageBefore);
    await expect.poll(() => count('')).toBeGreaterThan(ticketBefore);
    await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
    expect(api.triageWrites).toHaveLength(1);
  });

  test('a 503 on a decision says the AI service is unavailable, and a retry goes through', async ({ page, api }) => {
    api.triageDecisionStatus = 503;
    await page.getByRole('button', { name: 'Chấp nhận' }).click();
    await expect(page.getByText('Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
    api.triageDecisionStatus = 200;
    await page.getByRole('button', { name: 'Chấp nhận' }).click();
    await expect.poll(() => api.triageWrites.length).toBe(2);
    expect(api.triageWrites[1]).toMatchObject({ key: decisionKey, body: { decision: 1 } });
  });

  test('a 503 on a new analysis says the AI service is unavailable and keeps the stale warning to try again', async ({ page, api }) => {
    api.triage.isStale = true;
    api.triageAnalyzeStatus = 503;
    await page.reload();
    await page.getByRole('button', { name: 'Phân tích lại' }).click();
    await expect(page.getByText('Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.')).toBeVisible();
    await expect(page.getByText('Gợi ý cũ')).toBeVisible();
    api.triageAnalyzeStatus = 200;
    await page.getByRole('button', { name: 'Phân tích lại' }).click();
    await expect(page.getByText('Gợi ý cũ')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
  });

  test('a stale analysis blocks decisions until it is analysed again', async ({ page, api }) => {
    api.triage.isStale = true;
    await page.reload();
    await expect(page.getByText('Gợi ý cũ')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
    await page.getByRole('button', { name: 'Phân tích lại' }).click();
    await expect(page.getByText('Gợi ý cũ')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Chấp nhận' })).toBeEnabled();
    expect(api.triageWrites).toEqual([{ key: `POST /api/tickets/${ticketA.id}/ai-analyze`, body: null }]);
  });
});
