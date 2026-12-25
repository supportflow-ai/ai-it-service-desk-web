import { Button, Popconfirm, Space, Tooltip, Typography } from 'antd';
import { CloudUploadOutlined, DeleteOutlined, InboxOutlined, RollbackOutlined } from '@ant-design/icons';
import { useAuth } from '@/features/auth';
import type { ArticleDto } from '../../model/knowledge.types';
import { canArchiveArticle, canDeleteDraftArticle, canPublishArticle, canUnarchiveArticle } from '../../model/knowledgePermissions';
import { useArchiveArticle, useDeleteDraft, usePublishArticle, useUnarchiveArticle } from '../../hooks/useArticleWrite';
import { useArticleWritePending } from '../../hooks/useArticleWritePending';
import { describeArticleError } from '../../lib/articleErrorMessage';

interface ArticleLifecycleActionsProps {
  article: ArticleDto;
  /** The revision the caller shows: a change made meanwhile is refused (409), never overwritten. */
  expectedRevision: number;
  onReload: () => void;
  onPublished?: (article: ArticleDto) => void;
  onUnarchived?: (article: ArticleDto) => void;
  onDeleted?: () => void;
  /** Why publishing is held back right now, e.g. unsaved changes; null when it is allowed. */
  publishBlockedReason?: string | null;
  size?: 'small' | 'middle';
}

const lifecycleMessages = {
  403: 'Chỉ tác giả hoặc Admin được thực hiện thao tác vòng đời trên bài viết này.',
};

/** Publish (Draft → Published), delete (Draft), archive (Published → Archived) and unarchive (Archived → Draft). */
export function ArticleLifecycleActions({
  article, expectedRevision, onReload, onPublished, onUnarchived, onDeleted, publishBlockedReason = null, size = 'middle',
}: ArticleLifecycleActionsProps) {
  const { user } = useAuth();
  const publish = usePublishArticle(article.id);
  const archive = useArchiveArticle(article.id);
  const unarchive = useUnarchiveArticle(article.id);
  const deleteDraft = useDeleteDraft(article.id);
  const pending = useArticleWritePending(article.id);
  const failedWith = publish.isError ? publish.error
    : archive.isError ? archive.error
      : unarchive.isError ? unarchive.error
        : deleteDraft.isError ? deleteDraft.error
          : null;
  const failure = failedWith ? describeArticleError(failedWith, lifecycleMessages) : null;
  const allowPublish = canPublishArticle(user, article);
  const allowArchive = canArchiveArticle(user, article);
  const allowUnarchive = canUnarchiveArticle(user, article);
  const allowDelete = canDeleteDraftArticle(user, article);
  if (!allowPublish && !allowArchive && !allowUnarchive && !allowDelete) return null;

  const resetAll = () => {
    publish.reset();
    archive.reset();
    unarchive.reset();
    deleteDraft.reset();
  };

  // Only the latest action's outcome is shown, so the others' errors are cleared first.
  const runPublish = () => {
    resetAll();
    // mutateAsync, not mutate callbacks: the editor holding this button unmounts as soon as the
    // article reads Published, and the caller's follow-up (leaving the editor) must still run.
    publish.mutateAsync(expectedRevision).then((saved) => onPublished?.(saved), () => { /* Shown from the mutation state. */ });
  };
  const runArchive = () => {
    resetAll();
    archive.mutate(expectedRevision);
  };
  const runUnarchive = () => {
    resetAll();
    unarchive.mutateAsync(expectedRevision).then((saved) => onUnarchived?.(saved), () => { /* Shown from the mutation state. */ });
  };
  const runDelete = () => {
    resetAll();
    deleteDraft.mutateAsync(expectedRevision).then(() => onDeleted?.(), () => { /* Shown from the mutation state. */ });
  };
  const reload = () => {
    resetAll();
    onReload();
  };

  const publishButton = (
    <Button
      type="primary"
      size={size}
      icon={<CloudUploadOutlined />}
      loading={publish.isPending}
      disabled={pending || publishBlockedReason !== null}
    >
      Xuất bản
    </Button>
  );

  return (
    <Space direction="vertical" size={4} style={{ alignItems: 'flex-end' }}>
      <Space wrap>
        {allowPublish && (publishBlockedReason !== null
          ? <Tooltip title={publishBlockedReason}>{publishButton}</Tooltip>
          : (
            <Popconfirm
              title="Xuất bản bài viết này?"
              description="Người dùng sẽ đọc được ngay. Bài viết vẫn có thể tái xuất bản phiên bản mới sau này."
              okText="Xác nhận xuất bản"
              cancelText="Không"
              onConfirm={runPublish}
            >
              {publishButton}
            </Popconfirm>
          ))}
        {allowDelete && (
          <Popconfirm
            title="Xóa bản nháp này?"
            description="Thao tác này không thể hoàn tác. Chỉ xóa được bài viết ở trạng thái nháp."
            okText="Xác nhận xóa"
            okButtonProps={{ danger: true }}
            cancelText="Không"
            onConfirm={runDelete}
          >
            <Button size={size} danger icon={<DeleteOutlined />} loading={deleteDraft.isPending} disabled={pending}>
              Xóa nháp
            </Button>
          </Popconfirm>
        )}
        {allowArchive && (
          <Popconfirm
            title="Lưu trữ bài viết này?"
            description="Bài viết sẽ không còn hiện với người dùng. Bạn vẫn có thể khôi phục về bản nháp sau đó."
            okText="Xác nhận lưu trữ"
            cancelText="Không"
            onConfirm={runArchive}
          >
            <Button size={size} icon={<InboxOutlined />} loading={archive.isPending} disabled={pending}>
              Lưu trữ
            </Button>
          </Popconfirm>
        )}
        {allowUnarchive && (
          <Popconfirm
            title="Khôi phục bài viết về bản nháp?"
            description="Bài viết sẽ chuyển sang trạng thái Nháp để chỉnh sửa trước khi xuất bản lại."
            okText="Xác nhận khôi phục"
            cancelText="Không"
            onConfirm={runUnarchive}
          >
            <Button size={size} icon={<RollbackOutlined />} loading={unarchive.isPending} disabled={pending}>
              Khôi phục về nháp
            </Button>
          </Popconfirm>
        )}
      </Space>
      {failure && (
        <Typography.Text type="danger" role="alert" style={{ fontSize: 12, maxWidth: 'min(360px, 100%)', textAlign: 'right', overflowWrap: 'anywhere' }}>
          {failure.message}{' '}
          {failure.reloadable && <Button type="link" size="small" onClick={reload} style={{ padding: 0, height: 'auto' }}>Tải lại</Button>}
        </Typography.Text>
      )}
    </Space>
  );
}
