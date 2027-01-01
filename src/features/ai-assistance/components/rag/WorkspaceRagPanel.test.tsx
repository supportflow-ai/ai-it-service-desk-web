import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { server } from '../../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../../tests/render';
import type { RagSourceAdapter } from '../../model/rag.types';
import { WorkspaceRagPanel } from './WorkspaceRagPanel';

const TICKET_A = '10000000-0000-0000-0000-000000000001';
const TICKET_B = '10000000-0000-0000-0000-000000000002';
const ARTICLE_1 = '40000000-0000-0000-0000-000000000001';

const answeredPayload = (answer: string, title = 'Hướng dẫn VPN') => ({
  outcome: 'Answered',
  answer,
  citations: [
    {
      articleId: ARTICLE_1,
      title,
      section: 'Cấu hình',
      snippet: 'Mở ứng dụng VPN rồi chọn máy chủ.',
      score: 0.87,
      version: 2,
      publishedAt: '2026-11-04T08:00:00Z',
    },
  ],
  model: 'rag-v1',
  confidence: 2,
  score: 0.87,
  generatedAt: '2026-12-24T01:00:00Z',
});

const ragSources: RagSourceAdapter = {
  link: (citation) => ({ to: `/knowledge/${citation.articleId}`, state: { section: citation.section } }),
  excerpt: (text) => text,
};

function renderWorkspacePanel(props: Partial<Parameters<typeof WorkspaceRagPanel>[0]> & { ticketId?: string } = {}) {
  const { Wrapper } = createTestWrapper();
  const build = (override: Partial<Parameters<typeof WorkspaceRagPanel>[0]> = {}) => (
    <MemoryRouter initialEntries={['/agent-workspace/tickets/1']}>
      <Routes>
        <Route
          path="/agent-workspace/tickets/:id"
          element={
            <WorkspaceRagPanel
              ticketId={TICKET_A}
              sources={ragSources}
              knowledgeSearchPath="/knowledge"
              {...props}
              {...override}
            />
          }
        />
        <Route path="/knowledge" element={<p>knowledge search page</p>} />
        <Route path="/knowledge/:id" element={<p>article detail page</p>} />
      </Routes>
    </MemoryRouter>
  );
  return { ...render(build(), { wrapper: Wrapper }), build };
}

describe('WorkspaceRagPanel', () => {
  it('shows the not-enabled state without calling any AI endpoint by default', () => {
    // MSW fails on any unhandled request, proving no HTTP is sent when enabled is omitted/false.
    renderWorkspacePanel();
    expect(screen.getByText('Gợi ý trả lời từ tri thức chưa được bật cho ticket này.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Nguồn tham chiếu' })).not.toBeInTheDocument();
  });

  it('blocks unauthorized Requester role without sending any HTTP request', () => {
    renderWorkspacePanel({ enabled: true, roles: ['Requester'], sessionVersion: 1 });
    expect(screen.getByText('Bạn không có quyền xem gợi ý tri thức cho ticket này.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Nguồn tham chiếu' })).not.toBeInTheDocument();
  });

  it('shows unauthorized state when session is no longer active without sending any HTTP request', () => {
    renderWorkspacePanel({
      enabled: true,
      roles: ['Agent'],
      sessionVersion: 1,
      isCurrentSession: () => false,
    });
    expect(screen.getByText('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('renders NoEvidence with a safe knowledge search link when backend abstains', async () => {
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json({
        outcome: 'NoEvidence',
        answer: null,
        citations: [],
        model: null,
        confidence: null,
        score: null,
        generatedAt: '2026-12-24T01:00:00Z',
      })),
    );
    renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1, ticketRevision: 3 });

    expect(await screen.findByText('Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Nguồn tham chiếu' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Tìm trong Kho tri thức' }));
    expect(screen.getByText('knowledge search page')).toBeInTheDocument();
  });

  it('renders Answered suggestion with citations as plain text and navigates via RagSourceAdapter', async () => {
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json(
        answeredPayload('<img src=x onerror=alert(1)> Hãy khởi động lại VPN.'),
      )),
    );
    renderWorkspacePanel({ enabled: true, roles: ['Admin'], sessionVersion: 1, ticketRevision: 4 });

    expect(await screen.findByText('<img src=x onerror=alert(1)> Hãy khởi động lại VPN.')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    const list = screen.getByRole('region', { name: 'Nguồn tham chiếu' });
    expect(within(list).getByText('Điểm mô hình: 0.87')).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('link', { name: 'Mở bài Hướng dẫn VPN tại mục Cấu hình' }));
    expect(screen.getByText('article detail page')).toBeInTheDocument();
  });

  it('strips Markdown heading markers at line starts and after ": " while preserving plain text, ticket refs, URL fragments, and escaped HTML', async () => {
    const raw = [
      '- Hướng dẫn VPN (Triệu chứng): ## Triệu chứng',
      'Không kết nối được Ticket #123. Xem https://example.com/a#b.',
      '',
      '## Cách xử lý',
      '### Bước 1',
      '<img src=x onerror=alert(1)>',
    ].join('\n');
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json(answeredPayload(raw))),
    );
    const { container } = renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1, ticketRevision: 4 });

    const paragraph = await screen.findByText((_content, node) =>
      node?.tagName === 'DIV'
      && node.classList.contains('ant-typography')
      && (node.textContent ?? '').includes('Hướng dẫn VPN (Triệu chứng): Triệu chứng'));
    expect(paragraph.textContent).toBe([
      '- Hướng dẫn VPN (Triệu chứng): Triệu chứng',
      'Không kết nối được Ticket #123. Xem https://example.com/a#b.',
      '',
      'Cách xử lý',
      'Bước 1',
      '<img src=x onerror=alert(1)>',
    ].join('\n'));
    expect(paragraph.textContent).not.toContain('##');
    expect(paragraph.textContent).not.toContain('###');
    expect(container.querySelector('img')).toBeNull();
  });

  it.each([
    [403, 'Bạn không có quyền xem gợi ý tri thức cho ticket này.'],
    [404, 'Không tìm thấy ticket để tải gợi ý tri thức.'],
  ] as const)('clears previously shown data when switching to a ticket returning %i', async (status, message) => {
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', ({ params }) => {
        if (params.id === TICKET_A) return HttpResponse.json(answeredPayload('Câu trả lời riêng của phiếu A'));
        return HttpResponse.json({ detail: 'provider secret' }, { status });
      }),
    );

    const { rerender, build } = renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1 });
    expect(await screen.findByText('Câu trả lời riêng của phiếu A')).toBeInTheDocument();

    rerender(build({ ticketId: TICKET_B }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText('Câu trả lời riêng của phiếu A')).not.toBeInTheDocument();
    expect(screen.queryByText(/provider secret/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('clears visible data immediately when role changes to Requester', async () => {
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json(
        answeredPayload('Câu trả lời chỉ dành cho Agent'),
      )),
    );
    const { rerender, build } = renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1 });
    expect(await screen.findByText('Câu trả lời chỉ dành cho Agent')).toBeInTheDocument();

    rerender(build({ roles: ['Requester'] }));
    expect(screen.getByText('Bạn không có quyền xem gợi ý tri thức cho ticket này.')).toBeInTheDocument();
    expect(screen.queryByText('Câu trả lời chỉ dành cho Agent')).not.toBeInTheDocument();
  });

  it('shows safe Vietnamese error without provider details on 503 and lets user retry via keyboard', async () => {
    let calls = 0;
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', () => {
        calls += 1;
        if (calls <= 2) {
          // Initial attempt + 1 automatic retry in hook both fail with 503 (no Retry-After).
          return HttpResponse.json({ error: 'RAW_PROVIDER_STACK_TRACE' }, { status: 503 });
        }
        return HttpResponse.json(answeredPayload('Phản hồi sau khi thử lại'));
      }),
    );

    const user = userEvent.setup();
    renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1 });
    expect(await screen.findByText('Dịch vụ AI tạm thời không khả dụng.', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByText(/RAW_PROVIDER_STACK_TRACE/)).not.toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    retryBtn.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Phản hồi sau khi thử lại')).toBeInTheDocument();
    expect(calls).toBe(3);
  });

  it('shows timeout state safely on 504 with manual retry button', async () => {
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json(
        { message: 'upstream timeout details' },
        { status: 504 },
      )),
    );
    renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1 });
    expect(await screen.findByText('AI phản hồi quá thời gian cho phép.')).toBeInTheDocument();
    expect(screen.queryByText(/upstream timeout details/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeEnabled();
  });

  it('drops a late response from ticket A after switching to ticket B', async () => {
    let releaseA: (() => void) | null = null;
    server.use(
      http.get('http://localhost/api/tickets/:id/rag-suggestions', async ({ params }) => {
        if (params.id === TICKET_A) {
          await new Promise<void>((resolve) => {
            releaseA = resolve;
          });
          return HttpResponse.json(answeredPayload('Dữ liệu muộn của phiếu A'));
        }
        return HttpResponse.json(answeredPayload('Dữ liệu đúng của phiếu B'));
      }),
    );

    const { rerender, build } = renderWorkspacePanel({ enabled: true, roles: ['Agent'], sessionVersion: 1 });
    expect(screen.getByRole('status')).toHaveTextContent('AI đang tìm bằng chứng');

    rerender(build({ ticketId: TICKET_B }));
    expect(await screen.findByText('Dữ liệu đúng của phiếu B')).toBeInTheDocument();

    await act(async () => {
      releaseA?.();
    });
    await waitFor(() => {
      expect(screen.getByText('Dữ liệu đúng của phiếu B')).toBeInTheDocument();
      expect(screen.queryByText('Dữ liệu muộn của phiếu A')).not.toBeInTheDocument();
    });
  });
});
