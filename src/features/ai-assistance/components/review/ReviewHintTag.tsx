import { StatusTag } from '@/shared/ui/StatusTag';
import type { ConfidenceBand } from '../../model/ai.types';
import { reviewHint } from '../../model/triageDisplay';

/** How much checking a suggestion needs, with the reason in the tooltip; nothing for High. */
export function ReviewHintTag({ band }: { band: ConfidenceBand | null }) {
  const hint = reviewHint(band);
  if (!hint) return null;
  const tone = hint.color === 'warning' ? 'warning' : 'neutral';
  return <StatusTag tone={tone} label={hint.label} tooltip={hint.detail} />;
}
