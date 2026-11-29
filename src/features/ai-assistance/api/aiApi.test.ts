import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { analysisId, triageWire } from '../../../../tests/aiTriage';
import { aiApi } from './aiApi';

describe('aiApi', () => {
  it('reads the direct triage response and maps numeric backend enums', async () => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(triageWire)));
    expect(await aiApi.getTicketAIAnalysis('ticket-123')).toMatchObject({
      outcome: 'Success', suggestedCategory: 'NET', suggestedImpact: 'Low', suggestedUrgency: 'Medium',
      categoryConfidence: 'High', analysisId, analyzedTicketRevision: 5, isStale: false, decisionStatus: 'Pending',
    });
  });

  it.each([403, 404, 501])('preserves HTTP %i instead of treating it as disabled AI', async (status) => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status })));
    await expect(aiApi.getTicketAIAnalysis('ticket-123')).rejects.toMatchObject({ kind: 'http', status });
  });

  it.each([
    { ...triageWire, outcome: 999 },
    { ...triageWire, suggestedCategory: 999 },
    { ...triageWire, categoryScore: 2 },
    { ...triageWire, analyzedTicketRevision: -1 },
    { result: triageWire, suggestions: [], ticketRevision: 5 },
  ])('rejects malformed or obsolete analysis responses', async (body) => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(body)));
    await expect(aiApi.getTicketAIAnalysis('ticket-123')).rejects.toMatchObject({ kind: 'invalid-response' });
  });

  it('sends the whole analysis decision with its ID and current ticket revision', async () => {
    let body: unknown;
    server.use(http.post('http://localhost/api/tickets/ticket-123/triage/decision', async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ ticketId: 'ticket-123', decision: 2, appliedToTicket: true, message: 'ok' });
    }));
    await aiApi.submitTriageDecision('ticket-123', {
      decision: 'Override', impact: 'High', urgency: 'Medium', categoryId: 'VPN', reason: 'Đã kiểm tra',
      expectedRevision: 7, analysisId,
    });
    expect(body).toEqual({
      decision: 2, impact: 2, urgency: 1, categoryId: 'VPN', reason: 'Đã kiểm tra', expectedRevision: 7, analysisId,
    });
  });

  it('triggers analysis at ai-analyze and reads its direct response', async () => {
    server.use(http.post('http://localhost/api/tickets/ticket-123/ai-analyze', () => HttpResponse.json(triageWire)));
    expect(await aiApi.triggerTicketAnalysis('ticket-123')).toMatchObject({ analysisId, outcome: 'Success' });
  });
});
