import {
  apiLogin,
  apiLoginRaw,
  apiUrl,
  authHeaders,
  createLiveTicket,
  DEMO_ACCOUNTS,
  e2eLabel,
  expect,
  getAiPerformance,
  getLiveTicket,
  getTicketTriage,
  LEVEL_CODE,
  loginViaUi,
  openAuthenticatedPage,
  postTriageDecision,
  RUN_ID,
  setBrowserState,
  test,
  TRIAGE_DECISION,
  TRIAGE_OUTCOME,
  triggerAiAnalyze,
  tryCancelTicket,
  updateLiveTicket,
  type LivePagedTickets,
  type LiveRequesterTriageView,
  type LiveTriageDecisionResult,
  type LiveUser,
} from './fixtures.live';

const createdTicketIds: string[] = [];

test.describe('GĐ 1 — Live Full-Stack: Auth, Ticket cơ bản, AI ML thật & HITL', () => {
  test.afterAll(async ({ request }) => {
    if (createdTicketIds.length === 0) return;
    try {
      const requester = await apiLogin(request, 'requester');
      for (const id of createdTicketIds) {
        await tryCancelTicket(request, requester.token, id);
      }
    } catch {
      // Dọn dữ liệu là best-effort; các phiếu đã triage/cập nhật có thể không còn ở trạng thái hủy được.
    }
  });

  test('01. live-auth-login-me-ui: Requester đăng nhập UI và GET /api/auth/me trả đúng vai trò', async ({ page, request }) => {
    await loginViaUi(page, 'requester', /\/requester-dashboard\/tickets$/, '/requester-dashboard/tickets');

    const mePromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/auth/me') && res.request().method() === 'GET',
    );
    await page.reload();
    const meRes = await mePromise;
    expect(meRes.status()).toBe(200);
    const meBody = (await meRes.json()) as LiveUser;
    expect(meBody.email).toBe(DEMO_ACCOUNTS.requester.email);
    expect(meBody.roles).toContain('Requester');

    const apiSession = await apiLogin(request, 'requester');
    const apiMe = await request.get(apiUrl('/api/auth/me'), { headers: authHeaders(apiSession.token) });
    expect(apiMe.status()).toBe(200);

    // Tái sử dụng phiên trình duyệt cho các test UI tiếp theo của requester (giảm số lần gọi /api/auth/login)
    setBrowserState('requester', await page.context().storageState());
  });

  test('02. live-auth-bad-login-401: đăng nhập sai mật khẩu trả 401', async ({ request }) => {
    const res = await apiLoginRaw(request, {
      email: `invalid-${RUN_ID}@example.invalid`,
      password: 'WrongPassword!123',
    });
    expect(res.status()).toBe(401);
  });

  test('03. live-auth-unauthenticated-401: gọi API bảo vệ không token trả 401', async ({ request }) => {
    const meRes = await request.get(apiUrl('/api/auth/me'));
    expect(meRes.status()).toBe(401);

    const ticketsRes = await request.get(apiUrl('/api/tickets/me'));
    expect(ticketsRes.status()).toBe(401);

    const draftRes = await request.post(apiUrl('/api/ai/classify-draft'), {
      data: { title: 'Không vào được VPN', description: 'Lỗi kết nối VPN nội bộ từ sáng nay.' },
    });
    expect(draftRes.status()).toBe(401);
  });

  test('04. live-auth-rbac-403: Requester/Agent bị chặn 403 trên API vượt quyền', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const reqQueue = await request.get(apiUrl('/api/tickets/queue'), { headers: authHeaders(requester.token) });
    expect(reqQueue.status()).toBe(403);

    const reqAdminUsers = await request.get(apiUrl('/api/admin/users'), { headers: authHeaders(requester.token) });
    expect(reqAdminUsers.status()).toBe(403);

    const reqAiReport = await request.get(apiUrl('/api/reports/ai-performance'), { headers: authHeaders(requester.token) });
    expect(reqAiReport.status()).toBe(403);

    const agentAdminUsers = await request.get(apiUrl('/api/admin/users'), { headers: authHeaders(agent.token) });
    expect(agentAdminUsers.status()).toBe(403);
  });

  test('05. live-ticket-create-ui-and-me: tạo phiếu thật trên /tickets/new và thấy trong /tickets/me', async ({ browser, request }) => {
    const title = e2eLabel('Lỗi VPN khi làm việc từ xa');
    const description = 'Không thể kết nối VPN công ty bằng FortiClient, báo lỗi xác thực chứng chỉ.';

    const { context, page } = await openAuthenticatedPage(browser, 'requester', '/tickets/new', /\/tickets\/new$/);
    try {
      await expect(page.getByRole('heading', { name: 'Tạo yêu cầu' })).toBeVisible();

      await page.getByLabel('Tiêu đề yêu cầu').fill(title);
      await page.getByLabel('Danh mục sự cố').click();
      await page.getByText('Mạng & Wi-Fi', { exact: true }).click();
      await page.getByLabel('Mô tả chi tiết').fill(description);

      const createdPromise = page.waitForResponse(
        (res) => res.url().endsWith('/api/tickets') && res.request().method() === 'POST',
      );
      await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
      const createdRes = await createdPromise;
      expect(createdRes.status()).toBe(201);
      const created = (await createdRes.json()) as { id: string; ticketNumber: string };
      createdTicketIds.push(created.id);

      await expect(page).toHaveURL(new RegExp(`/requester-dashboard/tickets/${created.id}$`));
      await expect(page.getByRole('heading', { name: title })).toBeVisible();

      const requester = await apiLogin(request, 'requester');
      const meListRes = await request.get(apiUrl('/api/tickets/me?page=1&pageSize=20'), {
        headers: authHeaders(requester.token),
      });
      expect(meListRes.status()).toBe(200);
      const meList = (await meListRes.json()) as LivePagedTickets;
      expect(meList.items.some((t) => t.id === created.id)).toBe(true);
    } finally {
      await context.close();
    }
  });

  test('06. live-ticket-agent-queue-ui: Agent xem /agent-workspace thấy phiếu mới từ /api/tickets/queue', async ({ browser, request }) => {
    const requester = await apiLogin(request, 'requester');
    const title = e2eLabel('Hàng đợi Agent kiểm tra máy in');
    const ticket = await createLiveTicket(request, requester.token, {
      title,
      description: 'Máy in tầng 3 không nhận lệnh in qua mạng LAN từ Windows 11.',
      categoryId: 'PRINT',
    });
    createdTicketIds.push(ticket.id);

    const { context, page } = await openAuthenticatedPage(browser, 'agent', '/agent-workspace', /\/agent-workspace$/);
    try {
      const queuePromise = page.waitForResponse(
        (res) => res.url().includes('/api/tickets/queue') && res.request().method() === 'GET',
      );
      await page.reload();
      const queueRes = await queuePromise;
      expect(queueRes.status()).toBe(200);
      const queueBody = (await queueRes.json()) as LivePagedTickets;
      expect(queueBody.totalCount).toBeGreaterThan(0);

      await expect(page.getByRole('heading', { name: 'Hàng đợi xử lý' })).toBeVisible();
      await page.goto(`/agent-workspace/tickets/${ticket.id}`);
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('07. live-ai-classify-draft-api: POST /api/ai/classify-draft trả gợi ý ML thật 200', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const res = await request.post(apiUrl('/api/ai/classify-draft'), {
      headers: authHeaders(requester.token),
      data: {
        title: 'Không kết nối được VPN nội bộ',
        description: 'Mỗi khi bật VPN FortiClient đều báo lỗi timeout và mất kết nối mạng công ty.',
      },
    });
    expect(res.status(), `classify-draft phải trả 200 nhưng nhận ${res.status()}`).toBe(200);
    const body = (await res.json()) as LiveRequesterTriageView;
    expect(body.outcome).toBe(TRIAGE_OUTCOME.Success);
    expect(body.suggestedCategory).not.toBeNull();
    expect(body.categoryConfidence).not.toBeNull();
  });

  test('08. live-ai-classify-draft-ui: gõ bản nháp VPN trên /tickets/new hiện gợi ý AI và áp dụng được', async ({ browser }) => {
    const { context, page } = await openAuthenticatedPage(browser, 'requester', '/tickets/new', /\/tickets\/new$/);
    try {
      const draftPromise = page.waitForResponse(
        (res) => res.url().endsWith('/api/ai/classify-draft') && res.request().method() === 'POST',
      );
      await page.getByLabel('Tiêu đề yêu cầu').fill('Không vào được VPN FortiClient');
      await page.getByLabel('Mô tả chi tiết').fill('VPN công ty báo lỗi xác thực, không truy cập được tài nguyên nội bộ từ xa.');

      const draftRes = await draftPromise;
      expect(draftRes.status()).toBe(200);
      const draftBody = (await draftRes.json()) as LiveRequesterTriageView;
      expect(draftBody.outcome).toBe(TRIAGE_OUTCOME.Success);

      await expect(page.getByText('Danh mục gợi ý:')).toBeVisible();
      const applyBtn = page.getByRole('button', { name: 'Áp dụng danh mục này' });
      await expect(applyBtn).toBeVisible();
      await applyBtn.click();
      await expect(page.getByText('Đã chọn danh mục này')).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('09. live-ai-analyze-real-ml-vpn: ai-analyze phiếu VPN lưu DB và trả schema ML hợp lệ', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('VPN không thể kết nối từ nhà'),
      description: 'Tài khoản VPN bị ngắt kết nối liên tục sau 30 giây, không truy cập được intranet.',
      categoryId: 'VPN',
    });
    createdTicketIds.push(ticket.id);

    const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
    expect(analysis.outcome).toBe(TRIAGE_OUTCOME.Success);
    expect(analysis.analysisId).toBeTruthy();
    expect(analysis.suggestedCategory).not.toBeNull();
    expect(analysis.categoryScore).not.toBeNull();
    expect(analysis.categoryScore!).toBeGreaterThanOrEqual(0);
    expect(analysis.categoryScore!).toBeLessThanOrEqual(1);
    expect(analysis.isStale).toBe(false);
    expect(analysis.decisionStatus).toBe('Pending');

    const persisted = await getTicketTriage(request, agent.token, ticket.id);
    expect(persisted.analysisId).toBe(analysis.analysisId);
    expect(persisted.suggestedCategory).toBe(analysis.suggestedCategory);
  });

  test('10. live-ai-analyze-real-ml-sec: ai-analyze phiếu sự cố bảo mật trả schema hợp lệ và lưu DB', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Nghi ngờ email phishing đánh cắp mật khẩu'),
      description: 'Phát hiện email giả mạo bộ phận IT yêu cầu đăng nhập vào liên kết lạ và nghi lộ thông tin xác thực.',
      categoryId: 'SEC',
    });
    createdTicketIds.push(ticket.id);

    const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
    expect(analysis.outcome).toBe(TRIAGE_OUTCOME.Success);
    expect(analysis.analysisId).toBeTruthy();
    if (analysis.categoryScore !== null) {
      expect(analysis.categoryScore).toBeGreaterThanOrEqual(0);
      expect(analysis.categoryScore).toBeLessThanOrEqual(1);
    }

    const persisted = await getTicketTriage(request, agent.token, ticket.id);
    expect(persisted.analysisId).toBe(analysis.analysisId);
  });

  test('11. live-ai-hitl-accept-partial-guard: thiếu Impact/Urgency chặn Accept 409 và disable nút Chấp nhận trên UI', async ({ browser, request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Cần hỗ trợ cài đặt font chữ trên máy tính'),
      description: 'Nhờ bộ phận IT hướng dẫn cài đặt thêm bộ font chữ văn phòng cho tài liệu nội bộ.',
      categoryId: 'SW',
    });
    createdTicketIds.push(ticket.id);

    const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
    expect(analysis.outcome).toBe(TRIAGE_OUTCOME.Success);
    expect(analysis.analysisId).toBeTruthy();

    const isPartial = analysis.suggestedImpact === null || analysis.suggestedUrgency === null;

    const { context, page } = await openAuthenticatedPage(
      browser,
      'agent',
      `/agent-workspace/tickets/${ticket.id}`,
      new RegExp(`/agent-workspace/tickets/${ticket.id}$`),
    );
    try {
      const acceptButton = page.getByRole('button', { name: 'Chấp nhận', exact: true });
      await expect(acceptButton).toBeVisible();

      if (isPartial) {
        // Backend phải chặn Accept 409 khi thiếu Impact hoặc Urgency
        const acceptRes = await postTriageDecision(request, agent.token, ticket.id, {
          decision: TRIAGE_DECISION.Accept,
          expectedRevision: ticket.revision,
          analysisId: analysis.analysisId!,
        });
        expect(acceptRes.status()).toBe(409);

        // UI phải vô hiệu hóa nút Chấp nhận và giải thích lý do cho kỹ thuật viên
        await expect(acceptButton).toBeDisabled();
        await expect(page.getByText(/không thể chấp nhận trực tiếp/i)).toBeVisible();
      } else {
        await expect(acceptButton).toBeEnabled();
      }
    } finally {
      await context.close();
    }
  });

  test('12. live-ai-hitl-override-ui: Override (decision=2) trên UI cập nhật thật phiếu trong DB', async ({ browser, request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Máy in phòng kế toán kẹt giấy liên tục'),
      description: 'Máy in HP tại phòng kế toán không in được chứng từ cuối tháng, cần kiểm tra.',
      categoryId: 'PRINT',
    });
    createdTicketIds.push(ticket.id);

    const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
    expect(analysis.analysisId).toBeTruthy();

    const { context, page } = await openAuthenticatedPage(
      browser,
      'agent',
      `/agent-workspace/tickets/${ticket.id}`,
      new RegExp(`/agent-workspace/tickets/${ticket.id}$`),
    );
    try {
      await page.getByRole('button', { name: 'Chọn giá trị khác' }).click();

      await page.getByRole('combobox', { name: 'Mức ảnh hưởng thay thế' }).click();
      await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').nth(1).click();
      await expect(page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)')).toHaveCount(0);

      await page.getByRole('combobox', { name: 'Mức khẩn cấp thay thế' }).click();
      await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').nth(2).click();

      await page.getByLabel('Lý do điều chỉnh').fill('Ảnh hưởng trực tiếp báo cáo cuối tháng của phòng kế toán.');

      const decisionPromise = page.waitForResponse(
        (res) => res.url().endsWith(`/api/tickets/${ticket.id}/triage/decision`) && res.request().method() === 'POST',
      );
      await page.getByRole('button', { name: 'Áp dụng', exact: true }).click();
      const decisionRes = await decisionPromise;
      expect(decisionRes.status()).toBe(200);
      const decisionBody = (await decisionRes.json()) as LiveTriageDecisionResult;
      expect(decisionBody.decision).toBe(TRIAGE_DECISION.Override);
      expect(decisionBody.appliedToTicket).toBe(true);

      await expect(page.getByText('Đã điều chỉnh')).toBeVisible();

      const updatedTicket = await getLiveTicket(request, agent.token, ticket.id);
      expect(updatedTicket.impact).toBe('Medium');
      expect(updatedTicket.urgency).toBe('High');
      expect(updatedTicket.priority).toBeTruthy();
    } finally {
      await context.close();
    }
  });

  test('13. live-ai-hitl-reject-api: Reject (decision=3) cần lý do (400 khi thiếu) và không sửa phiếu', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Yêu cầu tư vấn mua màn hình phụ'),
      description: 'Đề xuất hỗ trợ màn hình rời 24 inch phục vụ công việc thiết kế báo cáo.',
      categoryId: 'EQUIP',
    });
    createdTicketIds.push(ticket.id);

    const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
    expect(analysis.analysisId).toBeTruthy();

    // Thiếu lý do khi Reject -> 400
    const missingReason = await postTriageDecision(request, agent.token, ticket.id, {
      decision: TRIAGE_DECISION.Reject,
      analysisId: analysis.analysisId!,
      reason: '   ',
    });
    expect(missingReason.status()).toBe(400);

    // Reject hợp lệ -> 200, appliedToTicket = false, phiếu giữ nguyên impact/urgency
    const rejectRes = await postTriageDecision(request, agent.token, ticket.id, {
      decision: TRIAGE_DECISION.Reject,
      analysisId: analysis.analysisId!,
      reason: 'Nội dung là yêu cầu mua sắm thiết bị, kỹ thuật viên tự phân loại thủ công.',
    });
    expect(rejectRes.status()).toBe(200);
    const rejectBody = (await rejectRes.json()) as LiveTriageDecisionResult;
    expect(rejectBody.decision).toBe(TRIAGE_DECISION.Reject);
    expect(rejectBody.appliedToTicket).toBe(false);

    const afterTicket = await getLiveTicket(request, agent.token, ticket.id);
    expect(afterTicket.impact).toBe(ticket.impact);
    expect(afterTicket.urgency).toBe(ticket.urgency);
  });

  test('14. live-ai-stale-revision-409: sửa nội dung phiếu sau ai-analyze bị chặn 409 và UI hiện Gợi ý cũ', async ({ browser, request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Lỗi không đăng nhập được email'),
      description: 'Outlook trên máy tính báo sai mật khẩu dù đã đăng nhập webmail thành công.',
      categoryId: 'MAIL',
    });
    createdTicketIds.push(ticket.id);

    const analysis = await triggerAiAnalyze(request, agent.token, ticket.id);
    expect(analysis.analysisId).toBeTruthy();
    const oldRevision = ticket.revision;

    // Requester sửa nội dung phiếu -> InputHash và revision đều đổi
    const updated = await updateLiveTicket(request, requester.token, ticket.id, {
      title: e2eLabel('Lỗi Outlook và không truy cập được lịch họp'),
      description: 'Ngoài việc báo sai mật khẩu, lịch họp Teams cũng không đồng bộ trên ứng dụng Outlook.',
      categoryId: 'MAIL',
      expectedRevision: oldRevision,
    });
    expect(updated.revision).toBeGreaterThan(oldRevision);

    // Gửi quyết định với revision cũ -> 409 Conflict
    const staleRes = await postTriageDecision(request, agent.token, ticket.id, {
      decision: TRIAGE_DECISION.Override,
      expectedRevision: oldRevision,
      analysisId: analysis.analysisId!,
      impact: LEVEL_CODE.Medium,
      urgency: LEVEL_CODE.Medium,
      reason: 'Thử ghi đè trên phiên bản cũ.',
    });
    expect(staleRes.status()).toBe(409);

    // Gửi quyết định với revision mới nhưng analysis đã stale (đổi InputHash) -> vẫn 409 Conflict
    const staleContentRes = await postTriageDecision(request, agent.token, ticket.id, {
      decision: TRIAGE_DECISION.Override,
      expectedRevision: updated.revision,
      analysisId: analysis.analysisId!,
      impact: LEVEL_CODE.Medium,
      urgency: LEVEL_CODE.Medium,
      reason: 'Thử ghi đè khi nội dung đã thay đổi sau khi phân tích.',
    });
    expect(staleContentRes.status()).toBe(409);

    // UI hiển thị nhãn "Gợi ý cũ" và nút "Phân tích lại"
    const { context, page } = await openAuthenticatedPage(
      browser,
      'agent',
      `/agent-workspace/tickets/${ticket.id}`,
      new RegExp(`/agent-workspace/tickets/${ticket.id}$`),
    );
    try {
      await expect(page.getByText('Gợi ý cũ')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Phân tích lại' })).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test('15. live-reports-ai-performance-delta: báo cáo ai-performance tăng thật sau Override và Reject', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');
    const admin = await apiLogin(request, 'admin');

    const before = await getAiPerformance(request, admin.token);

    // Vòng 1: ai-analyze + Override
    const ticket1 = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Đo báo cáo AI — Override'),
      description: 'Mất kết nối Wi-Fi ở khu vực phòng họp B2 sau khi khởi động lại router.',
      categoryId: 'NET',
    });
    createdTicketIds.push(ticket1.id);
    const analysis1 = await triggerAiAnalyze(request, agent.token, ticket1.id);
    expect(analysis1.analysisId).toBeTruthy();

    const overrideRes = await postTriageDecision(request, agent.token, ticket1.id, {
      decision: TRIAGE_DECISION.Override,
      expectedRevision: ticket1.revision,
      analysisId: analysis1.analysisId!,
      impact: LEVEL_CODE.Low,
      urgency: LEVEL_CODE.Medium,
      reason: 'Kiểm chứng delta báo cáo Override.',
    });
    expect(overrideRes.status()).toBe(200);

    // Vòng 2: ai-analyze + Reject
    const ticket2 = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Đo báo cáo AI — Reject'),
      description: 'Xin cấp thêm quyền truy cập thư mục chia sẻ phòng nhân sự cho nhân viên mới.',
      categoryId: 'ACCESS',
    });
    createdTicketIds.push(ticket2.id);
    const analysis2 = await triggerAiAnalyze(request, agent.token, ticket2.id);
    expect(analysis2.analysisId).toBeTruthy();

    const rejectRes = await postTriageDecision(request, agent.token, ticket2.id, {
      decision: TRIAGE_DECISION.Reject,
      analysisId: analysis2.analysisId!,
      reason: 'Kiểm chứng delta báo cáo Reject.',
    });
    expect(rejectRes.status()).toBe(200);

    const after = await getAiPerformance(request, admin.token);
    expect(after.totalAnalyses).toBeGreaterThanOrEqual(before.totalAnalyses + 2);
    expect(after.succeededAnalyses).toBeGreaterThanOrEqual(before.succeededAnalyses + 2);
    expect(after.overriddenCount).toBeGreaterThanOrEqual(before.overriddenCount + 1);
    expect(after.rejectedCount).toBeGreaterThanOrEqual(before.rejectedCount + 1);
    expect(after.acceptanceRate).toBeGreaterThanOrEqual(0);
    expect(after.acceptanceRate).toBeLessThanOrEqual(100);
    expect(Array.isArray(after.byConfidenceBand)).toBe(true);
  });
});
