import { formatEvidenceDate } from '../../lib/formatEvidence';
import { formatModelScore } from '@/shared/lib/formatModelScore';
import { Card, Space, Tooltip, Typography } from 'antd';
import { Link } from 'react-router-dom';
import type { RagCitation, RagSourceAdapter } from '../../model/rag.types';
import {
  citationSectionLabel,
  plainExcerpt,
  ragCitationLimits,
} from '../../model/ragDisplay';
import { isValidArticleId, sanitizeSourceLink } from './ragSafety';

interface Props {
  citations: readonly RagCitation[];
  sources?: RagSourceAdapter;
}

function CitationMeta({ citation }: { citation: RagCitation }) {
  const parts = [
    citation.version !== null && `Phiên bản ${citation.version}`,
    citation.publishedAt !== null && `Xuất bản ${formatEvidenceDate(citation.publishedAt)}`,
  ].filter(Boolean);
  return (
    <Space size={8} wrap className="meta">
      {parts.length > 0 && <span style={{ overflowWrap: 'anywhere' }}>{parts.join(' · ')}</span>}
      {citation.score !== null && Number.isFinite(citation.score) && (
        <Tooltip title="Điểm mô hình dùng để xếp hạng nguồn, không phải xác suất đúng.">
          <span tabIndex={0}>Điểm mô hình: {formatModelScore(citation.score)}</span>
        </Tooltip>
      )}
    </Space>
  );
}

/**
 * The evidence behind a suggestion (TC-385): each cited passage with its article, section and
 * version, and a way to open the article at that section. A passage is plain text, never rendered
 * as Markdown, so stored markup cannot run in the agent's browser.
 */
export function RagCitationList({ citations, sources }: Props) {
  return (
    <section aria-label="Nguồn tham chiếu">
      <Typography.Text strong>Nguồn tham chiếu ({citations.length})</Typography.Text>
      <ol style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 8 }}>
        {citations.map((citation, index) => {
          const title = citation.title?.trim() || 'Nguồn không có tiêu đề';
          const section = citationSectionLabel(citation.section);
          const link = isValidArticleId(citation.articleId)
            ? sanitizeSourceLink(sources?.link(citation) ?? null)
            : null;
          const rawSnippet = typeof citation.snippet === 'string' ? citation.snippet : '';
          const excerpt = (sources?.excerpt ?? plainExcerpt)(rawSnippet, ragCitationLimits.snippet);
          return (
            <li key={`${citation.articleId}-${citation.section ?? ''}-${index}`}>
              <Card
                variant="outlined"
                size="small"
                className="tk-ai-citation-card"
              >
                <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  <span aria-hidden="true">[{index + 1}] </span>
                  {link
                    ? (
                      <Link
                        to={link.to}
                        state={link.state}
                        style={{ overflowWrap: 'anywhere' }}
                        aria-label={`Mở bài ${title} tại mục ${section}`}
                      >
                        {title}
                      </Link>
                    )
                    : title}
                </div>
                <div className="meta" style={{ marginTop: 2, overflowWrap: 'anywhere' }}>Mục: {section}</div>
                {excerpt && (
                  <Typography.Paragraph style={{ margin: '6px 0 0', fontSize: 13, overflowWrap: 'anywhere' }}>
                    {excerpt}
                  </Typography.Paragraph>
                )}
                <div style={{ marginTop: 6 }}><CitationMeta citation={citation} /></div>
                {!link && (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Không mở được bài viết nguồn này.
                  </Typography.Text>
                )}
              </Card>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
