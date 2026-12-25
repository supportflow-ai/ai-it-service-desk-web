import { storedSession } from '../tests/proof';
import { othersPublished, ticketA, ticketB } from '../tests/fixtures';
import { test, expect } from './fixtures';
import {
  attachErrorMonitor,
  captureRagState,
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

test.describe('P6C RAG suggestions visual checks (360/390/1366 px, light & dark)', () => {
  const mobileViewports = [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
  ] as const;
  const themes = ['light', 'dark'] as const;

  for (const theme of themes) {
    for (const viewport of mobileViewports) {
      test(`screenshots ${viewport.width}x${viewport.height} ${theme}`, async ({ page, api }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme: theme });
        api.tickets = [
          { ...ticketA, id: RAG_TICKET_A, title: 'Sự cố kết nối VPN chi nhánh' },
          { ...ticketB, id: RAG_TICKET_B, title: 'Lỗi cấp quyền thư mục', ticketNumber: 'IT-2026-0002' },
        ];
        api.articles = [validArticle];

        let currentMode: 'no-evidence' | 'loading' | 'answered' | 'forbidden' | 'not-found' | 'error' = 'no-evidence';
        let releaseLoading: () => void = () => {};

        const errors = attachErrorMonitor(page, [403, 404, 503]);
        await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
          if (currentMode === 'loading') {
            await new Promise<void>((resolve) => {
              releaseLoading = resolve;
            });
            await route.fulfill({ status: 200, json: ragNoEvidencePayload() });
            return;
          }
          if (currentMode === 'no-evidence') {
            await route.fulfill({ status: 200, json: ragNoEvidencePayload() });
            return;
          }
          if (currentMode === 'answered') {
            await route.fulfill({
              status: 200,
              json: ragAnsweredPayload({
                answer: XSS_ANSWER_PAYLOAD,
                title: XSS_TITLE_PAYLOAD,
                snippet: XSS_SNIPPET_PAYLOAD,
              }),
            });
            return;
          }
          if (currentMode === 'forbidden') {
            await route.fulfill({ status: 403, json: { error: 'forbidden' } });
            return;
          }
          if (currentMode === 'not-found') {
            await route.fulfill({ status: 404, json: { error: 'not found' } });
            return;
          }
          await route.fulfill({ status: 503, json: { error: 'RAW_ERROR' } });
        });

        // 1. Requester unauthorized (/403)
        api.roles = ['Requester'];
        await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
        await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);
        await expect(page).toHaveURL('/403');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const recUnauth = await captureRagState({ page, name: 'unauthorized-requester', viewport, theme, unexpectedErrors: errors });
        expect(recUnauth.overflow).toBe(false);

        // Switch to Agent for remaining states
        api.roles = ['Agent'];
        const navigateSpa = (nextPath: string) => page.evaluate((target) => {
          window.history.pushState({}, '', target);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, nextPath);

        // 2. Loading
        currentMode = 'loading';
        await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);
        const card = page.locator('.tk-ai-rag-card');
        await expect(card.getByRole('status')).toContainText('AI đang tìm bằng chứng');
        const recLoading = await captureRagState({ page, name: 'loading', viewport, theme, unexpectedErrors: errors });
        expect(recLoading.overflow).toBe(false);
        releaseLoading();

        // 3. NoEvidence
        currentMode = 'no-evidence';
        await expect(card.getByText('Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý.')).toBeVisible();
        const recNoEv = await captureRagState({ page, name: 'no-evidence', viewport, theme, unexpectedErrors: errors });
        expect(recNoEv.overflow).toBe(false);

        // 4. Answered (simulated mock with clear badge in screenshot only)
        currentMode = 'answered';
        await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_B}`);
        await expect(card.getByText('Có nguồn')).toBeVisible();
        const recAns = await captureRagState({
          page,
          name: 'answered-simulated',
          viewport,
          theme,
          unexpectedErrors: errors,
          mockBadgeText: 'DỮ LIỆU GIẢ LẬP (MOCK) — KHÔNG PHẢI KẾT QUẢ AI THẬT',
        });
        expect(recAns.overflow).toBe(false);

        // 5. Forbidden (403)
        currentMode = 'forbidden';
        await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_A}`);
        await expect(card.getByText('Bạn không có quyền xem gợi ý tri thức cho ticket này.')).toBeVisible();
        const rec403 = await captureRagState({ page, name: 'forbidden', viewport, theme, unexpectedErrors: errors });
        expect(rec403.overflow).toBe(false);

        // 6. Not found (404)
        currentMode = 'not-found';
        await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_B}`);
        await expect(card.getByText('Không tìm thấy ticket để tải gợi ý tri thức.')).toBeVisible();
        const rec404 = await captureRagState({ page, name: 'not-found', viewport, theme, unexpectedErrors: errors });
        expect(rec404.overflow).toBe(false);

        // 7. Error (503) + Retry button
        currentMode = 'error';
        await navigateSpa(`/agent-workspace/tickets/${RAG_TICKET_A}`);
        await expect(card.getByText('Dịch vụ AI tạm thời không khả dụng.')).toBeVisible({ timeout: 10000 });
        await expect(card.getByRole('button', { name: 'Thử lại' })).toBeVisible();
        const recErr = await captureRagState({ page, name: 'error-retry', viewport, theme, unexpectedErrors: errors });
        expect(recErr.overflow).toBe(false);

        expect(errors).toEqual([]);
      });
    }

    test(`desktop 1366x768 ${theme} answered screenshot`, async ({ page, api }) => {
      const viewport = { width: 1366, height: 768 };
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: theme });
      api.roles = ['Agent'];
      api.tickets = [{ ...ticketA, id: RAG_TICKET_A, title: 'Sự cố kết nối VPN chi nhánh' }];
      api.articles = [validArticle];
      const errors = attachErrorMonitor(page);

      await page.route('**/api/tickets/*/rag-suggestions', async (route) => {
        await route.fulfill({
          status: 200,
          json: ragAnsweredPayload({
            answer: XSS_ANSWER_PAYLOAD,
            title: XSS_TITLE_PAYLOAD,
            snippet: XSS_SNIPPET_PAYLOAD,
          }),
        });
      });

      await page.addInitScript((record) => localStorage.setItem('sd.session', record), storedSession());
      await page.goto(`/agent-workspace/tickets/${RAG_TICKET_A}`);
      await expect(page.locator('.tk-ai-rag-card').getByText('Có nguồn')).toBeVisible();
      const rec = await captureRagState({
        page,
        name: 'answered-simulated',
        viewport,
        theme,
        unexpectedErrors: errors,
        mockBadgeText: 'DỮ LIỆU GIẢ LẬP (MOCK) — KHÔNG PHẢI KẾT QUẢ AI THẬT',
      });
      expect(rec.overflow).toBe(false);
      expect(errors).toEqual([]);
    });
  }
});
