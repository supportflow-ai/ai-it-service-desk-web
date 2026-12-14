/** A score as a plain number, never as a percentage (Spec §11.3). */
export function formatModelScore(score: number) {
  return score.toFixed(2);
}
