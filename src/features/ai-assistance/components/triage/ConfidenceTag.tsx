import { StatusTag } from '@/shared/ui/StatusTag';
import type { ConfidenceBand } from '../../model/ai.types';
import { confidenceLabels } from '../../model/triageDisplay';

const tones = { Low: 'warning', Medium: 'info', High: 'success' } as const;

/**
 * Displays a confidence band tag with tooltip explaining the score semantics.
 * IMPORTANT: Never displays "probability" or "accuracy" — this is a model score
 * used to help reviewers prioritize which suggestions to examine.
 */
export function ConfidenceTag({ band, score }: { band: ConfidenceBand | null; score?: number | null }) {
  if (!band) return null;

  const tooltipText = score != null
    ? `Điểm mô hình: ${score.toFixed(2)}. Dùng để ưu tiên xem xét, không phải xác suất đúng.`
    : 'Mức tin cậy để ưu tiên xem xét, không phải xác suất đúng.';

  return <StatusTag tone={tones[band]} label={`Độ tin cậy: ${confidenceLabels[band]}`} tooltip={tooltipText} />;
}
