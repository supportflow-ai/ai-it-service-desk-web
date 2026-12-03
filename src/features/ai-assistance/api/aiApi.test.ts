import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { aiApi } from './aiApi';

const ANALYSIS_ID = '00000000-0000-0000-0000-0000000000c1';

/** What the backend sends: every enum is a number. */
const wireAnalysis = {
  outcome: 0,
  suggestedCategory: 1,
  suggestedImpact: 1,
  suggestedUrgency: 2,
  categoryScore: 0.85,
  impactScore: 0.65,
  urgencyScore: 0.9,
  categoryConfidence: 2,
  impactConfidence: 1,
  urgencyConfidence: 2,
  requiresManualTriage: false,
  failureReason: null,
  validationErrors: [],
  analysisId: ANALYSIS_ID,
  analyzedTicketRevision: 4,
  isStale: false,
  decisionStatus: 'Pending',
};

describe('aiApi', () => {
  it('reads the numeric enums of GET /tickets/{id}/triage into names', async () => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json(wireAnalysis)));
    const result = await aiApi.getTicketTriage('ticket-123');
    expect(result).toMatchObject({
      outcome: 'Success',
      suggestedCategory: 'NET',
      suggestedImpact: 'Medium',
      suggestedUrgency: 'High',
      categoryConfidence: 'High',
      impactConfidence: 'Medium',
      analysisId: ANALYSIS_ID,
      analyzedTicketRevision: 4,
      isStale: false,
      decisionStatus: 'Pending',
    });
  });

  it('also reads enums sent as names', async () => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({ ...wireAnalysis, outcome: 'Success', suggestedCategory: 'VPN' })));
    const result = await aiApi.getTicketTriage('ticket-123');
    expect(result?.suggestedCategory).toBe('VPN');
  });

  it('rejects a value outside the contract instead of guessing', async () => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => HttpResponse.json({ ...wireAnalysis, outcome: 99 })));
    await expect(aiApi.getTicketTriage('ticket-123')).rejects.toMatchObject({ kind: 'invalid-response' });
  });

  it('does not hide a 404 as "AI not enabled"', async () => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status: 404 })));
    await expect(aiApi.getTicketTriage('ticket-123')).rejects.toMatchObject({ status: 404 });
  });

  it.each([501, 503])('returns null when the AI service answers %i', async (status) => {
    server.use(http.get('http://localhost/api/tickets/:id/triage', () => new HttpResponse(null, { status })));
    expect(await aiApi.getTicketTriage('ticket-123')).toBeNull();
  });

  it('sends one decision for the whole analysis with the backend codes and the real revision', async () => {
    let capturedBody: unknown;
    server.use(
      http.post('http://localhost/api/tickets/:id/triage/decision', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({ ticketId: 'ticket-123', decision: 2, appliedToTicket: true, message: 'Đã áp dụng' });
      }),
    );
    const result = await aiApi.submitTriageDecision('ticket-123', {
      decision: 'Override', expectedRevision: 4, analysisId: ANALYSIS_ID, impact: 'High', urgency: 'Low', categoryId: 'VPN', reason: 'Sai mức ảnh hưởng',
    });
    expect(capturedBody).toEqual({
      decision: 2, expectedRevision: 4, analysisId: ANALYSIS_ID, impact: 2, urgency: 0, categoryId: 'VPN', reason: 'Sai mức ảnh hưởng',
    });
    expect(result).toEqual({ ticketId: 'ticket-123', decision: 'Override', appliedToTicket: true, message: 'Đã áp dụng' });
  });

  it('sends only the decision, revision and analysis for Accept', async () => {
    let capturedBody: unknown;
    server.use(
      http.post('http://localhost/api/tickets/:id/triage/decision', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({ ticketId: 'ticket-123', decision: 1, appliedToTicket: true, message: null });
      }),
    );
    await aiApi.submitTriageDecision('ticket-123', { decision: 'Accept', expectedRevision: 4, analysisId: ANALYSIS_ID });
    expect(capturedBody).toEqual({ decision: 1, expectedRevision: 4, analysisId: ANALYSIS_ID });
  });

  it('surfaces a 409 conflict from a decision', async () => {
    server.use(http.post('http://localhost/api/tickets/:id/triage/decision', () => HttpResponse.json({ error: 'conflict' }, { status: 409 })));
    await expect(aiApi.submitTriageDecision('ticket-123', { decision: 'Accept', expectedRevision: 3, analysisId: ANALYSIS_ID }))
      .rejects.toMatchObject({ status: 409 });
  });

  it('triggers a new analysis with POST /ai-analyze and returns it', async () => {
    let called = false;
    server.use(
      http.post('http://localhost/api/tickets/:id/ai-analyze', () => {
        called = true;
        return HttpResponse.json(wireAnalysis);
      }),
    );
    const result = await aiApi.triggerTicketAnalysis('ticket-123');
    expect(called).toBe(true);
    expect(result.analysisId).toBe(ANALYSIS_ID);
  });

  it('reads the requester draft suggestion with numeric enums', async () => {
    server.use(http.post('http://localhost/api/ai/classify-draft', () => HttpResponse.json({ outcome: 0, suggestedCategory: 3, categoryConfidence: 1, requiresManualTriage: false, failureReason: null })));
    const result = await aiApi.classifyDraft({ title: 'Không gửi được mail', description: 'Outlook báo lỗi' });
    expect(result).toEqual({ outcome: 'Success', suggestedCategory: 'MAIL', categoryConfidence: 'Medium', requiresManualTriage: false, failureReason: null });
  });
});
