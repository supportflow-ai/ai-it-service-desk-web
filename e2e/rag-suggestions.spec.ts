import { storedSession } from '../tests/proof';
import { othersPublished, ticketA, ticketB } from '../tests/fixtures';
import { test, expect } from './fixtures';
import {
  attachErrorMonitor,
  createRagRecorder,
  RAG_ARTICLE_REVOKED,
  RAG_ARTICLE_VALID,
  RAG_TICKET_A,
  RAG_TICKET_B,
  ragAnsweredPayload,
  ragNoEvidencePayload,
  withValidRagArticle,
  XSS_ANSWER_PAYLOAD,
  XSS_SNIPPET_PAYLOAD,
  XSS_TITLE_PAYLOAD,
} from './fixtures/rag';

const validArticle = withValidRagArticle(othersPublished);

test.describe('P6C RAG suggestions E2E (loopback fixture)', () => {
  test('1. Valid ticket with NoEvidence abstains safely and links to knowledge search', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('1-no-evidence');
    const errors = attachErrorMonitor(page);

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      recorder.record(route, 200, 'NoEvidence');
      await route.fulfill({ status: 200, json: ragNoEvidencePayload() });
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const card = page.locator('.tk-ai-rag-card');
    await expect(card.getByText('Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý.')).toBeVisible();
    await expect(card.getByRole('region', { name: 'Nguồn tham chiếu' })).toHaveCount(0);
    await expect(card.getByRole('link', { name: 'Tìm trong Kho tri thức' })).toHaveAttribute('href', '/knowledge');
    await card.getByRole('link', { name: 'Tìm trong Kho tri thức' }).click();
    await expect(page).toHaveURL(/\/knowledge$/);
    expect(recorder.entries).toHaveLength(1);
    expect(recorder.entries[0]?.path).toBe(`/api/tickets/${RAG_TICKET_A}/rag-suggestions`);
    expect(errors).toEqual([]);
  });

  test('2. Simulated Answered renders plain text against XSS, shows raw score, navigates to source, and never auto-writes', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    api.articles = [validArticle];
    const recorder = createRagRecorder('2-answered-xss-safe');
    const errors = attachErrorMonitor(page);
    const writeAttempts: string[] = [];

    await page.route('**/api/tickets/*/comments', async (route) => {
      writeAttempts.push('comments');
      await route.continue();
    });
    await page.route('**/api/tickets/*/internal-notes', async (route) => {
      writeAttempts.push('internal-notes');
      await route.continue();
    });
    await page.route('**/api/tickets/*/triage/decision', async (route) => {
      writeAttempts.push('triage/decision');
      await route.continue();
    });
    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      recorder.record(route, 200, 'Simulated Answered + XSS payloads');
      await route.fulfill({
        status: 200,
        json: ragAnsweredPayload({
          answer: XSS_ANSWER_PAYLOAD,
          title: XSS_TITLE_PAYLOAD,
          snippet: XSS_SNIPPET_PAYLOAD,
          score: 0.87,
        }),
      });
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const card = page.locator('.tk-ai-rag-card');
    await expect(card.getByText('Có nguồn')).toBeVisible();
    await expect(card.getByText(XSS_ANSWER_PAYLOAD, { exact: true })).toBeVisible();
    await expect(card.getByText('Điểm mô hình: 0.87')).toBeVisible();
    await expect(card.getByText(/%/)).toHaveCount(0);
    await expect(card.getByText('AI chỉ gợi ý và không tự gửi cho người yêu cầu.')).toBeVisible();

    const xssCheck = await page.evaluate(() => ({
      flag: (window as unknown as { __ragXss?: number }).__ragXss ?? null,
      brokenImgCount: document.querySelectorAll('.tk-ai-rag-card img[src="x"]').length,
      scriptCount: document.querySelectorAll('.tk-ai-rag-card script').length,
    }));
    expect(xssCheck).toEqual({ flag: null, brokenImgCount: 0, scriptCount: 0 });
    expect(writeAttempts).toEqual([]);
    expect(api.triageWrites).toEqual([]);

    const sourceLink = card.getByRole('link', { name: new RegExp('Mở bài Hướng dẫn VPN') });
    await expect(sourceLink).toHaveAttribute('href', `/knowledge/${RAG_ARTICLE_VALID}`);
    await sourceLink.click();
    await expect(page).toHaveURL(new RegExp(`/knowledge/${RAG_ARTICLE_VALID}$`));
    await expect(page.getByRole('heading', { name: validArticle.title })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('3a. Answered with empty citations abstains instead of displaying uncited text', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('3a-uncited-answer');
    const errors = attachErrorMonitor(page);

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      recorder.record(route, 200, 'Answered without citations');
      await route.fulfill({
        status: 200,
        json: {
          outcome: 'Answered',
          answer: 'Câu trả lời KHÔNG có nguồn không được phép hiển thị.',
          citations: [],
          model: 'rag-mock-v1',
          confidence: 2,
          score: 0.91,
          generatedAt: '2026-12-24T01:00:00Z',
        },
      });
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const card = page.locator('.tk-ai-rag-card');
    await expect(card.getByText('AI có câu trả lời nhưng không kèm nguồn nên không được hiển thị.')).toBeVisible();
    await expect(page.getByText('Câu trả lời KHÔNG có nguồn không được phép hiển thị.')).toHaveCount(0);
    await expect(card.getByRole('link', { name: 'Tìm trong Kho tri thức' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('3b. Malformed or dangerous citation IDs are rejected with no unsafe links and preserve back navigation', async ({ page, api }) => {
    api.roles = ['Admin'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('3b-invalid-citation-id');
    const errors = attachErrorMonitor(page);

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      recorder.record(route, 200, 'Malformed citation articleId');
      await route.fulfill({
        status: 200,
        json: ragAnsweredPayload({
          answer: 'Nội dung không hợp lệ không được phép xuất hiện.',
          articleId: 'javascript:alert(1)',
        }),
      });
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const card = page.locator('.tk-ai-rag-card');
    await expect(card.getByText('Phản hồi gợi ý tri thức không đúng định dạng.')).toBeVisible();
    await expect(page.getByText('Nội dung không hợp lệ không được phép xuất hiện.')).toHaveCount(0);
    const unsafeLinks = await page.evaluate(() => Array.from(document.querySelectorAll('a'))
      .map((anchor) => anchor.getAttribute('href') ?? '')
      .filter((href) => /^javascript:|^\/\/|^\s*data:/i.test(href)));
    expect(unsafeLinks).toEqual([]);
    await expect(page.getByRole('link', { name: 'Quay lại hàng đợi' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('3c. Revoked source article returns 404 safely without leaking stale content', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('3c-revoked-source');
    const errors = attachErrorMonitor(page, [404]);

    await page.route(`**/api/knowledge/articles/${RAG_ARTICLE_REVOKED}`, async (route) => {
      recorder.record(route, 404, 'Revoked article');
      await route.fulfill({ status: 404, json: { error: 'Không tìm thấy bài viết.' } });
    });
    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      recorder.record(route, 200, 'Answered pointing to revoked article');
      await route.fulfill({
        status: 200,
        json: ragAnsweredPayload({ articleId: RAG_ARTICLE_REVOKED, title: 'Bài viết đã thu hồi' }),
      });
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const link = page.locator('.tk-ai-rag-card').getByRole('link', { name: /Bài viết đã thu hồi/ });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/knowledge/${RAG_ARTICLE_REVOKED}$`));
    await expect(page.getByText(/Không tìm thấy bài viết/i).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('4a. Requester is blocked by route guard and sends ZERO rag-suggestions requests', async ({ page, api }) => {
    api.roles = ['Requester'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('4a-requester-blocked');
    const errors = attachErrorMonitor(page);

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      recorder.record(route, 403, 'UNEXPECTED REQUEST FROM REQUESTER');
      await route.fulfill({ status: 403 });
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    await expect(page).toHaveURL('/403');
    await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
    expect(recorder.entries).toEqual([]);
    expect(api.requests.filter((entry) => entry.includes('rag-suggestions'))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('4b. Expired session (401 on rag-suggestions) clears prior answer and redirects to login', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [
      { ...ticketA, id: RAG_TICKET_A, title: 'Phiếu A' },
      { ...ticketB, id: RAG_TICKET_B, title: 'Phiếu B', ticketNumber: 'IT-2026-0002' },
    ];
    const recorder = createRagRecorder('4b-session-401');
    const errors = attachErrorMonitor(page, [401]);

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      const url = route.request().url();
      if (url.includes(RAG_TICKET_A)) {
        recorder.record(route, 200, 'Ticket A answer');
        await route.fulfill({ status: 200, json: ragAnsweredPayload({ answer: 'Dữ liệu riêng của phiếu A trước khi 401.' }) });
      } else {
        recorder.record(route, 401, 'Expired session');
        await route.fulfill({ status: 401, json: { error: 'Unauthorized' } });
      }
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);
    await expect(page.getByText('Dữ liệu riêng của phiếu A trước khi 401.')).toBeVisible();

    await page.evaluate((nextPath) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, `/agent-workspace/tickets/${RAG_TICKET_B}`);

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.')).toBeVisible();
    await expect(page.getByText('Dữ liệu riêng của phiếu A trước khi 401.')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('sd.session'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('5a. Switching A → B (403/404) never shows answer from A on B, and logout wipes content', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [
      { ...ticketA, id: RAG_TICKET_A, title: 'Phiếu A' },
      { ...ticketB, id: RAG_TICKET_B, title: 'Phiếu B', ticketNumber: 'IT-2026-0002' },
    ];
    const recorder = createRagRecorder('5a-switch-403-logout');
    const errors = attachErrorMonitor(page, [403, 404]);
    let ticketBStatus = 403;

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      const url = route.request().url();
      if (url.includes(RAG_TICKET_A)) {
        recorder.record(route, 200, 'Ticket A answer');
        await route.fulfill({ status: 200, json: ragAnsweredPayload({ answer: 'Bí mật riêng của phiếu A' }) });
      } else {
        recorder.record(route, ticketBStatus, `Ticket B ${ticketBStatus}`);
        await route.fulfill({ status: ticketBStatus, json: { detail: 'SECRET_PROVIDER_REASON' } });
      }
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);
    await expect(page.getByText('Bí mật riêng của phiếu A')).toBeVisible();

    const navigateSpa = (nextPath: string) => page.evaluate((target) => {
      window.history.pushState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, nextPath);

    await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_B}`);
    await expect(page.locator('.tk-ai-rag-card').getByText('Bạn không có quyền xem gợi ý tri thức cho ticket này.')).toBeVisible();
    await expect(page.getByText('Bí mật riêng của phiếu A')).toHaveCount(0);
    await expect(page.getByText(/SECRET_PROVIDER_REASON/)).toHaveCount(0);

    ticketBStatus = 404;
    await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_A}`);
    await expect(page.getByText('Bí mật riêng của phiếu A')).toBeVisible();
    await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_B}`);
    await expect(page.locator('.tk-ai-rag-card').getByText('Không tìm thấy ticket để tải gợi ý tri thức.')).toBeVisible();
    await expect(page.getByText('Bí mật riêng của phiếu A')).toHaveCount(0);

    await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_A}`);
    await expect(page.getByText('Bí mật riêng của phiếu A')).toBeVisible();
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Bí mật riêng của phiếu A')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('5b. Out-of-order response (slow A arrives after B) never overwrites B', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [
      { ...ticketA, id: RAG_TICKET_A, title: 'Phiếu A' },
      { ...ticketB, id: RAG_TICKET_B, title: 'Phiếu B', ticketNumber: 'IT-2026-0002' },
    ];
    const recorder = createRagRecorder('5b-out-of-order');
    const errors = attachErrorMonitor(page);

    let releaseA: () => void = () => {};
    let ticketAReceived = false;

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      const url = route.request().url();
      if (url.includes(RAG_TICKET_A)) {
        ticketAReceived = true;
        await new Promise<void>((resolve) => {
          releaseA = resolve;
        });
        recorder.record(route, 200, 'Slow Ticket A released after B');
        await route.fulfill({ status: 200, json: ragAnsweredPayload({ answer: 'DỮ LIỆU MUỘN TỪ PHIẾU A' }) });
      } else {
        recorder.record(route, 200, 'Fast Ticket B');
        await route.fulfill({ status: 200, json: ragAnsweredPayload({ answer: 'Dữ liệu đúng của phiếu B' }) });
      }
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);
    await expect.poll(() => ticketAReceived).toBe(true);

    await page.evaluate((nextPath) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, `/agent-workspace/tickets/${RAG_TICKET_B}`);

    await expect(page.getByText('Dữ liệu đúng của phiếu B')).toBeVisible();
    releaseA();
    await page.waitForTimeout(300);
    await expect(page.getByText('Dữ liệu đúng của phiếu B')).toBeVisible();
    await expect(page.getByText('DỮ LIỆU MUỘN TỪ PHIẾU A')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('6a. 503 hides raw provider error, retries via keyboard keeping focus, and keeps ticket actions usable', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('6a-503-retry-focus');
    const errors = attachErrorMonitor(page, [503]);
    let calls = 0;

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      calls += 1;
      if (calls <= 2) {
        recorder.record(route, 503, `503 attempt #${calls}`);
        await route.fulfill({ status: 503, json: { message: 'RAW_PROVIDER_STACK_TRACE_503' } });
      } else {
        recorder.record(route, 200, `Recovered attempt #${calls}`);
        await route.fulfill({ status: 200, json: ragAnsweredPayload({ answer: 'Khôi phục thành công sau thử lại' }) });
      }
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const card = page.locator('.tk-ai-rag-card');
    await expect(card.getByText('Dịch vụ AI tạm thời không khả dụng.')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/RAW_PROVIDER_STACK_TRACE_503/)).toHaveCount(0);

    // Core ticket workflow remains usable while RAG is degraded.
    const commentBox = page.getByLabel('Nội dung bình luận');
    await commentBox.fill('Đang kiểm tra thủ công cho người dùng.');
    await expect(page.getByRole('button', { name: 'Gửi bình luận', exact: true })).toBeEnabled();

    const retryBtn = card.getByRole('button', { name: 'Thử lại' });
    await retryBtn.focus();
    await expect(retryBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(card.getByText('Khôi phục thành công sau thử lại')).toBeVisible();
    expect(calls).toBe(3);
    expect(errors).toEqual([]);
  });

  test('6b. 504 timeout and empty response fail safely with manual retry keeping focus on failure', async ({ page, api }) => {
    api.roles = ['Agent'];
    api.tickets = [{ ...ticketA, id: RAG_TICKET_A }];
    const recorder = createRagRecorder('6b-504-and-empty');
    const errors = attachErrorMonitor(page, [504]);
    let mode: 'timeout' | 'empty' = 'timeout';

    await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
      if (mode === 'timeout') {
        recorder.record(route, 504, 'Timeout');
        await route.fulfill({ status: 504, json: { error: 'UPSTREAM_TIMEOUT_RAW' } });
      } else {
        recorder.record(route, 200, 'Empty object payload');
        await route.fulfill({ status: 200, json: {} });
      }
    });

    await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
    await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);

    const card = page.locator('.tk-ai-rag-card');
    await expect(card.getByText('AI phản hồi quá thời gian cho phép.')).toBeVisible();
    await expect(page.getByText(/UPSTREAM_TIMEOUT_RAW/)).toHaveCount(0);

    const retryBtn = card.getByRole('button', { name: 'Thử lại' });
    await retryBtn.focus();
    await page.keyboard.press('Enter');
    await expect(card.getByText('AI phản hồi quá thời gian cho phép.')).toBeVisible();
    await expect(card.getByRole('button', { name: 'Thử lại' })).toBeFocused();

    mode = 'empty';
    await card.getByRole('button', { name: 'Thử lại' }).click();
    await expect(card.getByText('Phản hồi gợi ý tri thức không đúng định dạng.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Nhận xử lý/i })).toBeEnabled();
    expect(errors).toEqual([]);
  });
});
