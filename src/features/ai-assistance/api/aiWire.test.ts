import { it, expect } from 'vitest';
import { readRequesterTriage, readTriageDecisionResult } from './aiContract';
import { actions, bands, outcomes } from '../../../../tests/contracts/synthetic.json';

it('decodes every serialized AI outcome, confidence band and action', () => {
  for (const [name, outcome] of Object.entries(outcomes)) {
    expect(readRequesterTriage({ outcome }).outcome).toBe(name);
  }
  for (const [name, categoryConfidence] of Object.entries(bands)) {
    expect(readRequesterTriage({ outcome: outcomes.Success, categoryConfidence }).categoryConfidence).toBe(name);
  }
  for (const [name, decision] of Object.entries(actions)) {
    expect(readTriageDecisionResult({ ticketId: '1', appliedToTicket: false, decision }).decision).toBe(name);
  }
});

it('reads the folder access suggestion separately from login', () => {
  expect(readRequesterTriage({ outcome: 0, suggestedCategory: 7 }).suggestedCategory).toBe('ACCESS');
  expect(readRequesterTriage({ outcome: 0, suggestedCategory: 0 }).suggestedCategory).toBe('ACC');
});
