import { Collapse, Empty, Spin, Tag, Typography } from 'antd';
import { HistoryOutlined } from '@ant-design/icons';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useArticleVersions } from '../../hooks/useArticle';
import { formatArticleDate } from '../../lib/formatArticleDate';
import { MarkdownPreview } from '../editor/MarkdownPreview';

interface ArticleVersionHistoryProps {
  articleId: string;
  active: boolean;
}

/** Hiển thị danh sách lịch sử phiên bản (V1, V2, ...) của một bài viết từ GET /versions. */
export function ArticleVersionHistory({ articleId, active }: ArticleVersionHistoryProps) {
  const versions = useArticleVersions(articleId, active);

  if (versions.isPending) {
    return (
      <div style={{ textAlign: 'center', padding: '32px 0' }}>
        <Spin />
      </div>
    );
  }

  if (versions.isError) {
    return <ErrorState error={versions.error} onRetry={() => { void versions.refetch(); }} />;
  }

  const items = [...(versions.data ?? [])].sort((a, b) => b.versionNumber - a.versionNumber);
  const latest = items[0];
  if (!latest) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description="Chưa có lịch sử phiên bản được xuất bản cho bài viết này."
      />
    );
  }

  const highest = latest.versionNumber;

  return (
    <Collapse
      defaultActiveKey={[latest.id]}
      items={items.map((ver) => ({
        key: ver.id,
        label: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <HistoryOutlined />
            <Tag color={ver.versionNumber === highest ? 'blue' : 'default'} style={{ margin: 0 }}>
              V{ver.versionNumber}
            </Tag>
            <Typography.Text strong>{ver.title}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              · Xuất bản {formatArticleDate(ver.publishedAt)}
            </Typography.Text>
            {ver.versionNumber === highest && (
              <Tag color="green" style={{ margin: 0 }}>Mới nhất</Tag>
            )}
          </div>
        ),
        children: <MarkdownPreview markdown={ver.content} />,
      }))}
    />
  );
}
