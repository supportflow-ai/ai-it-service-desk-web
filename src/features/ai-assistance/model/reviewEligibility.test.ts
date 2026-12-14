import { expect, it } from 'vitest';
import { canReviewSuggestion, reviewBlockReason } from './reviewEligibility';

it.each([null, -1, 1.5, NaN, Infinity])('rejects an invalid revision %s', (revision) => {
  expect(reviewBlockReason(revision, false, false, true)).toContain('revision');
});

it('requires a handler and a current non-manual analysis even with a valid revision', () => {
  expect(canReviewSuggestion(0, false, false, true)).toBe(true);
  expect(canReviewSuggestion(1, false, false, false)).toBe(false);
  expect(canReviewSuggestion(1, true, false, true)).toBe(false);
  expect(canReviewSuggestion(1, false, true, true)).toBe(false);
});
