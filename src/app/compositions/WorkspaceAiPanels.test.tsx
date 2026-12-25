import { proof } from '../../../tests/proof';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../tests/render';
import { server } from '../../../tests/mocks/server';
import { user } from '../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
// Preload the lazy feature barrel during collection so the first test does not spend its wait window on module loading.
import '@/features/ai-assistance';
import { WorkspaceAiPanels } from './WorkspaceAiPanels';

const TICKET_A = '10000000-0000-0000-0000-000000000001';
const TICKET_B = '10000000-0000-0000-0000-000000000002';
const ARTICLE_1 = '40000000-0000-0000-0000-000000000001';

/** The triage panel is enabled, so it reads the latest analysis; 503 is the AI service being off. */
const triageUnavailable = http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status: 503 }));
const ragNoEvidence = http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json({
  outcome: 'NoEvidence',
  answer: null,
  citations: [],
  model: null,
  confidence: null,
  score: null,
  generatedAt: '2026-12-24T01:00:00Z',
}));
const ragAnswered = (answer: string) => http.get('http://localhost/api/tickets/:id/rag-suggestions', () => HttpResponse.json({
  outcome: 'Answered',
  answer,
  citations: [
    {
      articleId: ARTICLE_1,
      title: 'Hướng dẫn VPN',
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
}));

function renderPanels(
  roles: string[],
  options: {
    triage?: typeof triageUnavailable;
    rag?: typeof ragNoEvidence;
    authenticated?: boolean;
    ticketId?: string;
    ticketRevision?: number;
  } = {},
) {
  const {
    triage = triageUnavailable,
    rag = ragNoEvidence,
    authenticated = true,
    ticketId = TICKET_A,
    ticketRevision = 5,
  } = options;
  if (authenticated) sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })), triage, rag);
  const { Wrapper } = createTestWrapper();
  const build = (nextTicketId = ticketId, nextRevision = ticketRevision) => (
    <MemoryRouter>
      <WorkspaceAiPanels ticketId={nextTicketId} ticketRevision={nextRevision} onTicketChanged={() => {}} />
    </MemoryRouter>
  );
  return { ...render(build(), { wrapper: Wrapper }), build };
}

beforeEach(() => sessionStore.clear());

it.each([['Agent'], ['Admin']])('enables and loads the RAG evidence panel for %s beside the triage panel', async (role) => {
  const ragRequests: string[] = [];
  renderPanels([role], {
    rag: http.get('http://localhost/api/tickets/:id/rag-suggestions', ({ params }) => {
      ragRequests.push(String(params.id));
      return HttpResponse.json({
        outcome: 'NoEvidence',
        answer: null,
        citations: [],
        model: null,
        confidence: null,
        score: null,
        generatedAt: '2026-12-24T01:00:00Z',
      });
    }),
  });
  // The panels are lazy chunks: the first render in a cold run can take longer than the 1s default.
  expect(await screen.findByText('Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Tìm trong Kho tri thức' })).toHaveAttribute('href', '/knowledge');
  expect(ragRequests).toEqual([TICKET_A]);
  // The triage panel now reads its analysis first, so it settles after the evidence panel. A 503 on
  // GET triage means no analysis yet (not AI-off), so it offers a first analysis instead.
  expect(await screen.findByText('Chưa có gợi ý AI cho ticket này.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Phân tích bằng AI' })).toBeEnabled();
});

it('reads the triage of the ticket and lets the agent decide on the revision on screen', async () => {
  renderPanels(['Agent'], {
    triage: http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({
      outcome: 0, suggestedCategory: 1, suggestedImpact: 0, suggestedUrgency: 1,
      categoryScore: 0.9, impactScore: 0.7, urgencyScore: 0.8,
      categoryConfidence: 2, impactConfidence: 1, urgencyConfidence: 2,
      requiresManualTriage: false, failureReason: null, validationErrors: [],
      analysisId: '00000000-0000-0000-0000-0000000000c1', analyzedTicketRevision: 5, isStale: false, decisionStatus: 'Pending',
    })),
  });
  expect(await screen.findByRole('button', { name: 'Chấp nhận' }, { timeout: 10000 })).toBeEnabled();
});

it('never shows the evidence panel or calls RAG API for a Requester', async () => {
  let ragCalls = 0;
  renderPanels(['Requester'], {
    rag: http.get('http://localhost/api/tickets/:id/rag-suggestions', () => {
      ragCalls += 1;
      return HttpResponse.json({
        outcome: 'NoEvidence',
        answer: null,
        citations: [],
        model: null,
        confidence: null,
        score: null,
        generatedAt: '2026-12-24T01:00:00Z',
      });
    }),
  });
  // The route already blocks a Requester from this workspace page; the triage panel itself does not
  // re-check role, so a 503 on GET triage still offers a first analysis rather than an "AI off" state.
  expect(await screen.findByText('Chưa có gợi ý AI cho ticket này.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.queryByText(/Gợi ý từ Kho tri thức/)).not.toBeInTheDocument();
  expect(ragCalls).toBe(0);
});

it('never shows the evidence panel or calls RAG API when unauthenticated', async () => {
  let ragCalls = 0;
  renderPanels(['Agent'], {
    authenticated: false,
    rag: http.get('http://localhost/api/tickets/:id/rag-suggestions', () => {
      ragCalls += 1;
      return HttpResponse.json({
        outcome: 'NoEvidence',
        answer: null,
        citations: [],
        model: null,
        confidence: null,
        score: null,
        generatedAt: '2026-12-24T01:00:00Z',
      });
    }),
  });
  expect(await screen.findByText('Chưa có gợi ý AI cho ticket này.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.queryByText(/Gợi ý từ Kho tri thức/)).not.toBeInTheDocument();
  expect(ragCalls).toBe(0);
});

it('clears the RAG answer immediately on session clear and refetches on ticket change', async () => {
  const ragRequests: string[] = [];
  const { rerender, build } = renderPanels(['Agent'], {
    rag: http.get('http://localhost/api/tickets/:id/rag-suggestions', ({ params }) => {
      ragRequests.push(String(params.id));
      return HttpResponse.json({
        outcome: 'Answered',
        answer: params.id === TICKET_A ? 'Gợi ý phiếu A' : 'Gợi ý phiếu B',
        citations: [
          {
            articleId: ARTICLE_1,
            title: 'Hướng dẫn VPN',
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
    }),
  });

  expect(await screen.findByText('Gợi ý phiếu A', {}, { timeout: 10000 })).toBeInTheDocument();
  rerender(build(TICKET_B, 8));
  expect(await screen.findByText('Gợi ý phiếu B', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.queryByText('Gợi ý phiếu A')).not.toBeInTheDocument();
  expect(ragRequests).toEqual([TICKET_A, TICKET_B]);

  act(() => sessionStore.clear());
  expect(screen.queryByText('Gợi ý phiếu B')).not.toBeInTheDocument();
  expect(screen.queryByText(/Gợi ý từ Kho tri thức/)).not.toBeInTheDocument();
});

it('passes safe knowledge links and keeps Answered suggestions as plain text', async () => {
  renderPanels(['Admin'], { rag: ragAnswered('<script>window.__xss=1</script> Kiểm tra VPN.') });
  expect(await screen.findByText('<script>window.__xss=1</script> Kiểm tra VPN.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Mở bài Hướng dẫn VPN tại mục Cấu hình' })).toHaveAttribute('href', `/knowledge/${ARTICLE_1}`);
});
