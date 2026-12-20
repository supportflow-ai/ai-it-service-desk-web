import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, expect, it, vi } from 'vitest';
import { server } from '../../../tests/mocks/server';
import { createTestWrapper } from '../../../tests/render';
import { CreateTicketAiPanel } from './CreateTicketAiPanel';

afterEach(() => vi.unstubAllEnvs());

it('renders CreateTicketAiPanel with fallback', async () => {
  const { Wrapper } = createTestWrapper();
  render(
    <CreateTicketAiPanel
      title=""
      description=""
      onApplyCategory={vi.fn()}
    />,
    { wrapper: Wrapper },
  );

  expect(
    await screen.findByText('Gợi ý AI chưa được bật. Bạn vẫn có thể gửi yêu cầu bình thường.', {}, { timeout: 10000 }),
  ).toBeInTheDocument();
});

it('does not call the AI endpoint when VITE_ENABLE_REQUESTER_AI_PANEL is "false"', async () => {
  vi.stubEnv('VITE_ENABLE_REQUESTER_AI_PANEL', 'false');
  let called = false;
  server.use(
    http.post('http://localhost/api/ai/classify-draft', () => {
      called = true;
      return HttpResponse.json({
        outcome: 'Success', suggestedCategory: 'NET', categoryConfidence: 'High', requiresManualTriage: false, failureReason: null,
      });
    }),
  );

  const { Wrapper } = createTestWrapper();
  render(
    <CreateTicketAiPanel
      title="Không kết nối được VPN"
      description="Lỗi authentication timeout khi kết nối từ xa"
      onApplyCategory={vi.fn()}
    />,
    { wrapper: Wrapper },
  );

  expect(
    await screen.findByText('Gợi ý AI chưa được bật. Bạn vẫn có thể gửi yêu cầu bình thường.', {}, { timeout: 10000 }),
  ).toBeInTheDocument();
  expect(called).toBe(false);
});
