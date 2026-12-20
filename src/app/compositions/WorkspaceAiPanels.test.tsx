import { proof } from '../../../tests/proof';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../tests/render';
import { server } from '../../../tests/mocks/server';
import { user } from '../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { WorkspaceAiPanels } from './WorkspaceAiPanels';

/** The triage panel is enabled, so it reads the latest analysis; 503 is the AI service being off. */
const triageUnavailable = http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status: 503 }));

function renderPanels(roles: string[], triage = triageUnavailable) {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })), triage);
  const { Wrapper } = createTestWrapper();
  render(<MemoryRouter><WorkspaceAiPanels ticketId="10000000-0000-0000-0000-000000000001" ticketRevision={5} onTicketChanged={() => {}} /></MemoryRouter>, { wrapper: Wrapper });
}

beforeEach(() => sessionStore.clear());

it.each([['Agent'], ['Admin']])('shows the evidence panel to %s beside the triage panel', async (role) => {
  renderPanels([role]);
  // The panels are lazy chunks: the first render in a cold run can take longer than the 1s default.
  expect(await screen.findByText('Gợi ý trả lời từ tri thức chưa được bật cho ticket này.', {}, { timeout: 10000 })).toBeInTheDocument();
  // The triage panel now reads its analysis first, so it settles after the evidence panel. A 503 on
  // GET triage means no analysis yet (not AI-off), so it offers a first analysis instead.
  expect(await screen.findByText('Chưa có gợi ý AI cho ticket này.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Phân tích bằng AI' })).toBeEnabled();
});

it('reads the triage of the ticket and lets the agent decide on the revision on screen', async () => {
  renderPanels(['Agent'], http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({
    outcome: 0, suggestedCategory: 1, suggestedImpact: 0, suggestedUrgency: 1,
    categoryScore: 0.9, impactScore: 0.7, urgencyScore: 0.8,
    categoryConfidence: 2, impactConfidence: 1, urgencyConfidence: 2,
    requiresManualTriage: false, failureReason: null, validationErrors: [],
    analysisId: '00000000-0000-0000-0000-0000000000c1', analyzedTicketRevision: 5, isStale: false, decisionStatus: 'Pending',
  })));
  expect(await screen.findByRole('button', { name: 'Chấp nhận' }, { timeout: 10000 })).toBeEnabled();
});

it('never shows the evidence panel to a Requester', async () => {
  renderPanels(['Requester']);
  // The route already blocks a Requester from this workspace page; the triage panel itself does not
  // re-check role, so a 503 on GET triage still offers a first analysis rather than an "AI off" state.
  expect(await screen.findByText('Chưa có gợi ý AI cho ticket này.', {}, { timeout: 10000 })).toBeInTheDocument();
  expect(screen.queryByText(/Gợi ý từ Kho tri thức/)).not.toBeInTheDocument();
});
