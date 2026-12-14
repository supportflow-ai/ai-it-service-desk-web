import { StatusTag } from '@/shared/ui/StatusTag';
import type { ArticleStatus } from '../../model/knowledge.types';
import { articleStatusMeta } from '../../model/articleStatus';

export function ArticleStatusTag({ status }: { status: ArticleStatus }) {
  const meta = articleStatusMeta[status];
  const tone = meta.tone === 'ok' ? 'success' : meta.tone === 'wn' ? 'warning' : 'neutral';
  return <StatusTag tone={tone} label={meta.label} />;
}
