import { expect, it } from 'vitest';
import { needsReview, reviewHint } from './triageDisplay';

it.each([null, 'Low', 'Medium', 'High'] as const)('matches the review hint for %s', (band) => {
  expect(needsReview(band)).toBe(band === null || band === 'Low');
  expect(reviewHint(band)?.color).toBe(band === 'High' ? undefined : band === 'Medium' ? 'default' : 'warning');
});

it('distinguishes a missing score from a low score', () => {
  expect(reviewHint(null)?.detail).not.toBe(reviewHint('Low')?.detail);
});
