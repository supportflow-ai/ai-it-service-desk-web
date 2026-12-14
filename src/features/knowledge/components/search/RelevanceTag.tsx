import { StatusTag } from '@/shared/ui/StatusTag';
import { formatModelScore } from '@/shared/lib/formatModelScore';
import { relevanceBand, relevanceLabels } from '../../model/semanticResults';

const tones = { high: 'success', medium: 'info', low: 'neutral' } as const;

export function RelevanceTag({ score }: { score: number }) {
  const band = relevanceBand(score);
  return (
    <StatusTag
      tone={tones[band]}
      label={`Độ liên quan: ${relevanceLabels[band]}`}
      tooltip={`Điểm mô hình ${formatModelScore(score)}: dùng để xếp hạng kết quả, không phải xác suất đúng.`}
    />
  );
}
