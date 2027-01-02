import { randomUUID } from 'node:crypto';
import {
  apiLogin,
  apiLoginRaw,
  apiUrl,
  authHeaders,
  createLiveTicket,
  e2eLabel,
  expect,
  LEVEL_CODE,
  registerTempUser,
  test,
  tryCancelTicket,
  uniqueCode,
  updateLiveTicket,
  type LivePagedTickets,
  type LiveSession,
  type LiveTicket,
} from './fixtures.live';

interface SupportTeamMemberDto {
  userId: string;
  displayName: string | null;
  isLead: boolean;
}

interface SupportTeamDto {
  id: string;
  code: string;
  name: string;
  isTriageQueue: boolean;
  isActive: boolean;
  members: SupportTeamMemberDto[];
}

interface TimelineItemDto {
  id: string;
  ticketId: string;
  content: string;
  isInternal: boolean;
}

interface AdminUserPage {
  items: Array<{ userId: string; roles: string[]; version: string }>;
}

async function promoteToAgent(
  request: Parameters<typeof apiLogin>[0],
  adminToken: string,
  tag: string,
): Promise<{ session: LiveSession; userId: string }> {
  const { session, email, password } = await registerTempUser(request, tag);
  const userId = session.user.userId;

  const listRes = await request.get(apiUrl('/api/admin/users?page=1&pageSize=100'), {
    headers: authHeaders(adminToken),
  });
  expect(listRes.status()).toBe(200);
  const list = (await listRes.json()) as AdminUserPage;
  const row = list.items.find((u) => u.userId === userId);
  expect(row).toBeTruthy();

  const assignRes = await request.put(apiUrl(`/api/users/${userId}/roles`), {
    headers: authHeaders(adminToken),
    data: { roles: ['Requester', 'Agent'], expectedVersion: row!.version },
  });
  expect(assignRes.status()).toBe(200);

  const loginRes = await apiLoginRaw(request, { email, password });
  expect(loginRes.status()).toBe(200);
  return { session: (await loginRes.json()) as LiveSession, userId };
}

async function createTeam(
  request: Parameters<typeof apiLogin>[0],
  adminToken: string,
  codePrefix: string,
  label: string,
): Promise<SupportTeamDto> {
  const code = uniqueCode(codePrefix);
  const res = await request.post(apiUrl('/api/support-teams'), {
    headers: authHeaders(adminToken),
    data: { code, name: e2eLabel(label) },
  });
  expect(res.status(), `POST /api/support-teams thất bại (${res.status()})`).toBe(201);
  return (await res.json()) as SupportTeamDto;
}

const createdTicketIds: string[] = [];

test.describe('GĐ 2 — Live Full-Stack: Ticketing Lifecycle & Support Teams', () => {
  test.afterAll(async ({ request }) => {
    if (createdTicketIds.length === 0) return;
    try {
      const requester = await apiLogin(request, 'requester');
      for (const id of createdTicketIds) {
        await tryCancelTicket(request, requester.token, id);
      }
    } catch {
      // Dọn dữ liệu là best-effort.
    }
  });

  test('01. live-ticket-create-and-isolation: Requester khác không xem được phiếu của người khác', async ({ request }) => {
    const requesterA = await apiLogin(request, 'requester');
    const { session: requesterB } = await registerTempUser(request, 'iso-b');

    const ticket = await createLiveTicket(request, requesterA.token, {
      title: e2eLabel('Phiếu riêng tư của Requester A'),
      description: 'Nội dung nhạy cảm chỉ người tạo và nhân viên xử lý được phép đọc.',
      categoryId: 'ACC',
    });
    createdTicketIds.push(ticket.id);

    const ownRes = await request.get(apiUrl(`/api/tickets/${ticket.id}`), {
      headers: authHeaders(requesterA.token),
    });
    expect(ownRes.status()).toBe(200);

    const otherRes = await request.get(apiUrl(`/api/tickets/${ticket.id}`), {
      headers: authHeaders(requesterB.token),
    });
    expect([403, 404]).toContain(otherRes.status());
  });

  test('02. live-ticket-update-and-idempotency: Idempotency-Key chống tạo trùng và update tăng revision', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const idemKey = randomUUID();
    const title = e2eLabel('Kiểm thử Idempotency tạo phiếu');

    const first = await createLiveTicket(request, requester.token, {
      title,
      description: 'Gửi hai lần với cùng Idempotency-Key.',
      categoryId: 'SW',
      idempotencyKey: idemKey,
    });
    createdTicketIds.push(first.id);

    const secondRes = await request.post(apiUrl('/api/tickets'), {
      headers: { ...authHeaders(requester.token), 'Idempotency-Key': idemKey },
      data: {
        title,
        description: 'Gửi hai lần với cùng Idempotency-Key.',
        categoryId: 'SW',
      },
    });
    expect([200, 201]).toContain(secondRes.status());
    const second = (await secondRes.json()) as LiveTicket;
    expect(second.id).toBe(first.id);

    const updatedTitle = e2eLabel('Phiếu đã cập nhật tiêu đề');
    const updated = await updateLiveTicket(request, requester.token, first.id, {
      title: updatedTitle,
      description: 'Mô tả đã cập nhật để kiểm tra optimistic concurrency.',
      categoryId: 'SW',
      expectedRevision: first.revision,
    });
    expect(updated.title).toBe(updatedTitle);
    expect(updated.revision).toBeGreaterThan(first.revision);
  });

  test('03. live-ticket-triage-manual: phân loại thủ công cập nhật Impact, Urgency và Priority', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Phân loại thủ công máy chủ'),
      description: 'Cần kỹ thuật viên gán mức ảnh hưởng và khẩn cấp thủ công.',
      categoryId: 'HW',
    });
    createdTicketIds.push(ticket.id);

    const triageRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/triage`), {
      headers: authHeaders(agent.token),
      data: {
        impact: LEVEL_CODE.High,
        urgency: LEVEL_CODE.High,
        expectedRevision: ticket.revision,
      },
    });
    expect(triageRes.status()).toBe(200);
    const triaged = (await triageRes.json()) as LiveTicket;
    expect(triaged.impact).toBe('High');
    expect(triaged.urgency).toBe('High');
    expect(triaged.priority).toBeTruthy();
  });

  test('04. live-ticket-claim-conflict: 2 Agent cùng claim 1 expectedRevision -> đúng 1 OK, 1 409', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const admin = await apiLogin(request, 'admin');
    const { session: agent1, userId: agent1Id } = await promoteToAgent(request, admin.token, 'clm1');
    const { session: agent2, userId: agent2Id } = await promoteToAgent(request, admin.token, 'clm2');

    // Đưa cả 2 Agent vào cùng 1 đội để cả 2 đều có quyền claim theo phạm vi ADR-016
    const sharedTeam = await createTeam(request, admin.token, 'CLM', 'Đội tranh chấp claim');
    expect((await request.post(apiUrl(`/api/support-teams/${sharedTeam.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: agent1Id, isLead: false },
    })).status()).toBe(201);
    expect((await request.post(apiUrl(`/api/support-teams/${sharedTeam.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: agent2Id, isLead: false },
    })).status()).toBe(201);

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Tranh chấp claim đồng thời'),
      description: 'Kiểm chứng optimistic locking khi hai kỹ thuật viên cùng nhận phiếu.',
      categoryId: 'NET',
    });
    createdTicketIds.push(ticket.id);

    const movedRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/transfer`), {
      headers: authHeaders(admin.token),
      data: { targetTeamId: sharedTeam.id, reason: 'Chuyển vào đội chung để kiểm chứng claim 409', expectedRevision: ticket.revision },
    });
    expect(movedRes.status()).toBe(200);
    const moved = (await movedRes.json()) as LiveTicket;

    const [res1, res2] = await Promise.all([
      request.post(apiUrl(`/api/tickets/${ticket.id}/claim?expectedRevision=${moved.revision}`), {
        headers: authHeaders(agent1.token),
      }),
      request.post(apiUrl(`/api/tickets/${ticket.id}/claim?expectedRevision=${moved.revision}`), {
        headers: authHeaders(agent2.token),
      }),
    ]);

    const statuses = [res1.status(), res2.status()].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);
  });

  test('05. live-ticket-assign-unassign: Admin phân công rồi hủy phân công phiếu', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const admin = await apiLogin(request, 'admin');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Phân công và hủy phân công'),
      description: 'Admin gán phiếu cho Agent rồi đưa lại về hàng đợi.',
      categoryId: 'MAIL',
    });
    createdTicketIds.push(ticket.id);

    const assignRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/assign`), {
      headers: authHeaders(admin.token),
      data: { agentId: agent.user.userId, expectedRevision: ticket.revision },
    });
    expect(assignRes.status()).toBe(200);
    const assigned = (await assignRes.json()) as LiveTicket;
    expect(assigned.assignedToId).toBe(agent.user.userId);

    const unassignRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/unassign?expectedRevision=${assigned.revision}`), {
      headers: authHeaders(admin.token),
    });
    expect(unassignRes.status()).toBe(200);
    const unassigned = (await unassignRes.json()) as LiveTicket;
    expect(unassigned.assignedToId).toBeNull();
  });

  test('06. live-ticket-transfer-team: điều phối chuyển phiếu sang đội hỗ trợ mới', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const admin = await apiLogin(request, 'admin');
    const targetTeam = await createTeam(request, admin.token, 'TRF', 'Đội đích chuyển phiếu');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Chuyển đội hỗ trợ'),
      description: 'Chuyển phiếu từ hàng đợi phân loại sang đội đích.',
      categoryId: 'VPN',
    });
    createdTicketIds.push(ticket.id);

    const transferRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/transfer`), {
      headers: authHeaders(admin.token),
      data: {
        targetTeamId: targetTeam.id,
        reason: 'Chuyển đúng đội chuyên môn mạng VPN.',
        expectedRevision: ticket.revision,
      },
    });
    expect(transferRes.status()).toBe(200);
    const transferred = (await transferRes.json()) as LiveTicket;
    expect(transferred.supportTeamId).toBe(targetTeam.id);
  });

  test('07. live-ticket-pending-resume: tạm dừng PendingExternal rồi tiếp tục InProgress', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Tạm dừng chờ đối tác SLA'),
      description: 'Chờ nhà cung cấp đường truyền phản hồi.',
      categoryId: 'NET',
    });
    createdTicketIds.push(ticket.id);

    const claimRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/claim?expectedRevision=${ticket.revision}`), {
      headers: authHeaders(agent.token),
    });
    expect(claimRes.status()).toBe(200);
    const claimed = (await claimRes.json()) as LiveTicket;
    expect(claimed.status).toBe(2);

    const pendRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/pending`), {
      headers: authHeaders(agent.token),
      data: { status: 9, expectedRevision: claimed.revision },
    });
    expect(pendRes.status()).toBe(200);
    const pending = (await pendRes.json()) as LiveTicket;
    expect(pending.status).toBe(9);

    const resumeRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/resume?expectedRevision=${pending.revision}`), {
      headers: authHeaders(agent.token),
    });
    expect(resumeRes.status()).toBe(200);
    const resumed = (await resumeRes.json()) as LiveTicket;
    expect(resumed.status).toBe(2);
  });

  test('08. live-ticket-resolve-reopen-close: chuỗi vòng đời đầy đủ và chặn hủy sau khi đã đóng', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Vòng đời Resolve Reopen Close'),
      description: 'Kiểm thử toàn bộ chuyển trạng thái hợp lệ và chặn sai luật.',
      categoryId: 'PRINT',
    });
    createdTicketIds.push(ticket.id);

    const claim = (await (await request.post(apiUrl(`/api/tickets/${ticket.id}/claim?expectedRevision=${ticket.revision}`), {
      headers: authHeaders(agent.token),
    })).json()) as LiveTicket;
    expect(claim.status).toBe(2);

    const resolve1Res = await request.post(apiUrl(`/api/tickets/${ticket.id}/resolve?expectedRevision=${claim.revision}`), {
      headers: authHeaders(agent.token),
      data: { resolutionNote: 'Đã thay hộp mực và in thử thành công.' },
    });
    expect(resolve1Res.status()).toBe(200);
    const resolve1 = (await resolve1Res.json()) as LiveTicket;
    expect(resolve1.status).toBe(4);

    const reopenRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/reopen?expectedRevision=${resolve1.revision}`), {
      headers: authHeaders(requester.token),
    });
    expect(reopenRes.status()).toBe(200);
    const reopened = (await reopenRes.json()) as LiveTicket;
    expect(reopened.status).toBe(2);

    const resolve2Res = await request.post(apiUrl(`/api/tickets/${ticket.id}/resolve?expectedRevision=${reopened.revision}`), {
      headers: authHeaders(agent.token),
      data: { resolutionNote: 'Đã xử lý triệt để lỗi kẹt giấy.' },
    });
    expect(resolve2Res.status()).toBe(200);
    const resolve2 = (await resolve2Res.json()) as LiveTicket;
    expect(resolve2.status).toBe(4);

    const closeRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/close?expectedRevision=${resolve2.revision}`), {
      headers: authHeaders(requester.token),
    });
    expect(closeRes.status()).toBe(200);
    const closed = (await closeRes.json()) as LiveTicket;
    expect(closed.status).toBe(5);

    // Không được hủy phiếu đã đóng
    const cancelClosed = await request.post(apiUrl(`/api/tickets/${ticket.id}/cancel?expectedRevision=${closed.revision}`), {
      headers: authHeaders(requester.token),
    });
    expect([400, 409, 422]).toContain(cancelClosed.status());
  });

  test('09. live-ticket-cancel: Requester hủy được phiếu còn ở trạng thái Submitted', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Hủy phiếu Submitted'),
      description: 'Tạo nhầm yêu cầu nên hủy ngay.',
      categoryId: 'OTHER',
    });

    const cancelRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/cancel?expectedRevision=${ticket.revision}`), {
      headers: authHeaders(requester.token),
    });
    expect(cancelRes.status()).toBe(200);
    const cancelled = (await cancelRes.json()) as LiveTicket;
    expect(cancelled.status).toBe(6);
  });

  test('10. live-ticket-internal-note-isolation: Requester tuyệt đối không thấy ghi chú nội bộ trên timeline', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Cách ly ghi chú nội bộ'),
      description: 'Kiểm tra bảo mật nội dung nội bộ của đội kỹ thuật.',
      categoryId: 'SEC',
    });
    createdTicketIds.push(ticket.id);

    const publicText = e2eLabel('Bình luận công khai gửi người dùng');
    const secretNote = e2eLabel('GHI_CHU_NOI_BO_KHONG_DUOC_LO');

    const pubRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/comments`), {
      headers: authHeaders(agent.token),
      data: { content: publicText },
    });
    expect(pubRes.status()).toBe(201);

    const noteRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/internal-notes`), {
      headers: authHeaders(agent.token),
      data: { content: secretNote },
    });
    expect(noteRes.status()).toBe(201);

    // Requester chỉ thấy bình luận công khai
    const reqTimelineRes = await request.get(apiUrl(`/api/tickets/${ticket.id}/timeline`), {
      headers: authHeaders(requester.token),
    });
    expect(reqTimelineRes.status()).toBe(200);
    const reqTimeline = (await reqTimelineRes.json()) as TimelineItemDto[];
    expect(reqTimeline.some((i) => i.content.includes(publicText))).toBe(true);
    expect(reqTimeline.some((i) => i.content.includes(secretNote) || i.isInternal)).toBe(false);

    // Agent thấy cả hai
    const agentTimelineRes = await request.get(apiUrl(`/api/tickets/${ticket.id}/timeline`), {
      headers: authHeaders(agent.token),
    });
    expect(agentTimelineRes.status()).toBe(200);
    const agentTimeline = (await agentTimelineRes.json()) as TimelineItemDto[];
    expect(agentTimeline.some((i) => i.content.includes(secretNote))).toBe(true);
  });

  test('11. live-ticket-similar: GET /api/tickets/{id}/similar trả danh sách hợp lệ', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Không vào được VPN tương tự'),
      description: 'Lỗi kết nối VPN FortiClient không xác thực được.',
      categoryId: 'VPN',
    });
    createdTicketIds.push(ticket.id);

    const similarRes = await request.get(apiUrl(`/api/tickets/${ticket.id}/similar?limit=5`), {
      headers: authHeaders(agent.token),
    });
    expect(similarRes.status()).toBe(200);
    const items = (await similarRes.json()) as LiveTicket[];
    expect(Array.isArray(items)).toBe(true);
  });

  test('12. live-team-crud: tạo, xem chi tiết, sửa đội hỗ trợ và chặn trùng mã 409', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const team = await createTeam(request, admin.token, 'CRUD', 'Đội hỗ trợ E2E');

    // Trùng mã -> 409
    const dupRes = await request.post(apiUrl('/api/support-teams'), {
      headers: authHeaders(admin.token),
      data: { code: team.code, name: 'Trùng mã' },
    });
    expect(dupRes.status()).toBe(409);

    // Chi tiết
    const detailRes = await request.get(apiUrl(`/api/support-teams/${team.id}`), {
      headers: authHeaders(admin.token),
    });
    expect(detailRes.status()).toBe(200);
    const detail = (await detailRes.json()) as SupportTeamDto;
    expect(detail.code).toBe(team.code);

    // Cập nhật
    const newName = e2eLabel('Đội hỗ trợ đã đổi tên');
    const putRes = await request.put(apiUrl(`/api/support-teams/${team.id}`), {
      headers: authHeaders(admin.token),
      data: { name: newName, isActive: true },
    });
    expect(putRes.status()).toBe(200);
    const updated = (await putRes.json()) as SupportTeamDto;
    expect(updated.name).toBe(newName);
  });

  test('13. live-team-members-lifecycle: thêm Agent, chặn thêm Requester 400 và xóa thành viên', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const team = await createTeam(request, admin.token, 'MBR', 'Đội quản lý thành viên');
    const { session: memberAgent, userId: agentId } = await promoteToAgent(request, admin.token, 'tm-ag');
    const { session: plainRequester } = await registerTempUser(request, 'tm-rq');

    // Chặn thêm Requester -> 400
    const badMember = await request.post(apiUrl(`/api/support-teams/${team.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: plainRequester.user.userId, isLead: false },
    });
    expect(badMember.status()).toBe(400);

    // Thêm Agent -> 201
    const addRes = await request.post(apiUrl(`/api/support-teams/${team.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: agentId, isLead: false },
    });
    expect(addRes.status()).toBe(201);

    const detailAfterAdd = (await (await request.get(apiUrl(`/api/support-teams/${team.id}`), {
      headers: authHeaders(admin.token),
    })).json()) as SupportTeamDto;
    expect(detailAfterAdd.members.some((m) => m.userId === memberAgent.user.userId)).toBe(true);

    // Xóa thành viên -> 204
    const delRes = await request.delete(apiUrl(`/api/support-teams/${team.id}/members/${agentId}`), {
      headers: authHeaders(admin.token),
    });
    expect(delRes.status()).toBe(204);

    const detailAfterDel = (await (await request.get(apiUrl(`/api/support-teams/${team.id}`), {
      headers: authHeaders(admin.token),
    })).json()) as SupportTeamDto;
    expect(detailAfterDel.members.some((m) => m.userId === agentId)).toBe(false);
  });

  test('14. live-team-lead-permissions: Lead phân công/chuyển đội trong đội mình, thành viên thường bị chặn', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const requester = await apiLogin(request, 'requester');

    const teamA = await createTeam(request, admin.token, 'LPA', 'Đội Lead A');
    const teamB = await createTeam(request, admin.token, 'LPB', 'Đội đích B');

    const { session: lead, userId: leadId } = await promoteToAgent(request, admin.token, 'lead');
    const { session: regular, userId: regularId } = await promoteToAgent(request, admin.token, 'mem');

    // Gán Lead và thành viên thường vào teamA
    expect((await request.post(apiUrl(`/api/support-teams/${teamA.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: leadId, isLead: true },
    })).status()).toBe(201);
    expect((await request.post(apiUrl(`/api/support-teams/${teamA.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: regularId, isLead: false },
    })).status()).toBe(201);

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Phân quyền Lead vs Member'),
      description: 'Kiểm tra Lead được phép assign/transfer còn thành viên thường thì bị chặn.',
      categoryId: 'SW',
    });
    createdTicketIds.push(ticket.id);

    // Admin chuyển phiếu vào teamA
    const movedRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/transfer`), {
      headers: authHeaders(admin.token),
      data: { targetTeamId: teamA.id, reason: 'Đưa vào đội Lead A', expectedRevision: ticket.revision },
    });
    expect(movedRes.status()).toBe(200);
    const moved = (await movedRes.json()) as LiveTicket;

    // Thành viên thường cố assign -> bị chặn 403
    const memberAssign = await request.post(apiUrl(`/api/tickets/${ticket.id}/assign`), {
      headers: authHeaders(regular.token),
      data: { agentId: regularId, expectedRevision: moved.revision },
    });
    expect([401, 403]).toContain(memberAssign.status());

    // Lead assign cho thành viên trong đội -> 200
    const leadAssign = await request.post(apiUrl(`/api/tickets/${ticket.id}/assign`), {
      headers: authHeaders(lead.token),
      data: { agentId: regularId, expectedRevision: moved.revision },
    });
    expect(leadAssign.status()).toBe(200);
    const assigned = (await leadAssign.json()) as LiveTicket;

    // Lead transfer sang teamB -> 200
    const leadTransfer = await request.post(apiUrl(`/api/tickets/${ticket.id}/transfer`), {
      headers: authHeaders(lead.token),
      data: { targetTeamId: teamB.id, reason: 'Lead chuyển sang đội B', expectedRevision: assigned.revision },
    });
    expect(leadTransfer.status()).toBe(200);
    const finalTicket = (await leadTransfer.json()) as LiveTicket;
    expect(finalTicket.supportTeamId).toBe(teamB.id);
  });

  test('15. live-team-routing-scope: Agent ngoài đội không xem được phiếu đã chuyển vào đội kín', async ({ request }) => {
    const admin = await apiLogin(request, 'admin');
    const requester = await apiLogin(request, 'requester');

    const privateTeam = await createTeam(request, admin.token, 'SCP', 'Đội bảo mật kín');
    const { session: outsider } = await promoteToAgent(request, admin.token, 'out');
    const { session: insider, userId: insiderId } = await promoteToAgent(request, admin.token, 'in');

    expect((await request.post(apiUrl(`/api/support-teams/${privateTeam.id}/members`), {
      headers: authHeaders(admin.token),
      data: { userId: insiderId, isLead: true },
    })).status()).toBe(201);

    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('Phiếu thuộc đội kín'),
      description: 'Agent ngoài đội không được truy cập trực tiếp hoặc thấy trong hàng đợi.',
      categoryId: 'SEC',
    });
    createdTicketIds.push(ticket.id);

    const transferRes = await request.post(apiUrl(`/api/tickets/${ticket.id}/transfer`), {
      headers: authHeaders(admin.token),
      data: { targetTeamId: privateTeam.id, reason: 'Cách ly theo đội ADR-016', expectedRevision: ticket.revision },
    });
    expect(transferRes.status()).toBe(200);

    // Thành viên trong đội đọc được
    expect((await request.get(apiUrl(`/api/tickets/${ticket.id}`), {
      headers: authHeaders(insider.token),
    })).status()).toBe(200);

    // Agent ngoài đội không được thấy trong queue hay đọc trực tiếp
    const outsiderQueueRes = await request.get(apiUrl('/api/tickets/queue?page=1&pageSize=50'), {
      headers: authHeaders(outsider.token),
    });
    expect(outsiderQueueRes.status()).toBe(200);
    const outsiderQueue = (await outsiderQueueRes.json()) as LivePagedTickets;
    expect(outsiderQueue.items.some((t) => t.id === ticket.id)).toBe(false);

    const outsiderRead = await request.get(apiUrl(`/api/tickets/${ticket.id}`), {
      headers: authHeaders(outsider.token),
    });
    expect([403, 404]).toContain(outsiderRead.status());
  });
});
