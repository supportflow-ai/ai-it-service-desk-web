import { useState } from 'react';
import { Alert, Button, Card, Divider, Space, Tabs, Tag, Typography } from 'antd';
import { CloudUploadOutlined, EditOutlined, HistoryOutlined } from '@ant-design/icons';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageLoader } from '@/shared/ui/PageLoader';
import { useArticle } from '../hooks/useArticle';
import { isArticleAccessLost } from '../lib/articleErrorMessage';
import { formatArticleDate } from '../lib/formatArticleDate';
import { editArticlePath, knowledgeListPath, listStateFrom } from '../lib/knowledgePaths';
import { isArticleId } from '../model/articleId';
import { ArticleStatus } from '../model/knowledge.types';
import type { ArticleDto } from '../model/knowledge.types';
import { canEditArticle, canRepublishArticle, isArticleAuthor } from '../model/knowledgePermissions';
import { ArticleLifecycleActions } from '../components/admin/ArticleLifecycleActions';
import { ArticleVersionHistory } from '../components/admin/ArticleVersionHistory';
import { RepublishArticleModal } from '../components/admin/RepublishArticleModal';
import { ArticlePageHeader } from '../components/reader/ArticlePageHeader';
import { ArticleStatusTag } from '../components/reader/ArticleStatusTag';
import { ArticleVisibilityTag } from '../components/reader/ArticleVisibilityTag';
import { ArticleVoteControl } from '../components/reader/ArticleVoteControl';
import { ArticleUnavailable } from '../components/reader/ArticleUnavailable';
import { MarkdownPreview } from '../components/editor/MarkdownPreview';

const statusNotes: Partial<Record<ArticleStatus, string>> = {
  [ArticleStatus.Draft]: 'Bản nháp: người dùng chưa đọc được bài này cho tới khi xuất bản.',
  [ArticleStatus.Archived]: 'Đã lưu trữ: người dùng không còn thấy bài này.',
};

function metaLine(article: ArticleDto, author: string) {
  return [
    `Tác giả: ${author}`,
    `Tạo lúc ${formatArticleDate(article.createdAt)}`,
    `Cập nhật ${formatArticleDate(article.updatedAt)}`,
    article.publishedAt && `Xuất bản ${formatArticleDate(article.publishedAt)}`,
    article.archivedAt && `Lưu trữ ${formatArticleDate(article.archivedAt)}`,
  ].filter(Boolean).join(' · ');
}

/** One article as staff read it (TC-341), with the edit and lifecycle actions the user may take. */
export function ArticleDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const article = useArticle(id ?? '');
  const [activeTab, setActiveTab] = useState<'content' | 'versions'>('content');
  const [republishOpen, setRepublishOpen] = useState(false);
  const reload = () => { void article.refetch(); };
  const listPath = knowledgeListPath(location.state);

  if (!isArticleId(id)) return <ArticleUnavailable error={null} backPath={listPath} onRetry={reload} />;
  if (article.isPending) return <PageLoader />;
  if (!article.data || isArticleAccessLost(article.error)) {
    return <ArticleUnavailable error={article.error} backPath={listPath} onRetry={reload} />;
  }

  const data = article.data;
  const note = statusNotes[data.status];
  const allowRepublish = canRepublishArticle(user, data);
  return (
    <div className="kb-page">
      <ArticlePageHeader
        title={data.title}
        backPath={listPath}
        backLabel="Quay lại danh sách"
        extra={(
          <>
            {canEditArticle(user, data) && (
              <Button icon={<EditOutlined />} onClick={() => navigate(editArticlePath(data.id), { state: listStateFrom(location.state) })}>
                Sửa
              </Button>
            )}
            {allowRepublish && (
              <Button type="primary" icon={<CloudUploadOutlined />} onClick={() => setRepublishOpen(true)}>
                Xuất bản phiên bản mới
              </Button>
            )}
            <ArticleLifecycleActions
              article={data}
              expectedRevision={data.revision}
              onReload={reload}
              onDeleted={() => navigate(listPath, { replace: true })}
            />
          </>
        )}
      />

      {/* A failed refetch keeps the article last read, with a way to try again. */}
      {article.error && <div><ErrorState error={article.error} onRetry={reload} /></div>}

      <Card className="kb-sheet">
        <Space wrap size={8} style={{ marginBottom: 8 }}>
          <ArticleStatusTag status={data.status} />
          <ArticleVisibilityTag visibility={data.visibility} />
          <span className="meta">v{data.version}</span>
          {data.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
        </Space>
        <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>
          {metaLine(data, isArticleAuthor(user, data) ? 'Bạn' : 'Người khác')}
        </Typography.Paragraph>
        {note && <Alert className="kb-soft-alert" type="info" showIcon message={note} style={{ marginTop: 12 }} />}
        <Divider style={{ marginBottom: 8 }} />
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as 'content' | 'versions')}
          items={[
            {
              key: 'content',
              label: 'Nội dung',
              children: (
                <>
                  <div className="kb-article-body"><MarkdownPreview markdown={data.content} /></div>
                  {data.status === ArticleStatus.Published && (
                    <div style={{ marginTop: 20 }}>
                      <ArticleVoteControl article={data} onReload={reload} />
                    </div>
                  )}
                </>
              ),
            },
            {
              key: 'versions',
              label: (
                <span>
                  <HistoryOutlined style={{ marginRight: 6 }} />
                  Lịch sử phiên bản
                </span>
              ),
              children: <ArticleVersionHistory articleId={data.id} active={activeTab === 'versions'} />,
            },
          ]}
        />
      </Card>

      {allowRepublish && (
        <RepublishArticleModal
          open={republishOpen}
          article={data}
          onClose={() => setRepublishOpen(false)}
          onReload={reload}
        />
      )}
    </div>
  );
}
