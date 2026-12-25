import { Alert, Button, Space, Typography } from 'antd';
import { DislikeFilled, DislikeOutlined, LikeFilled, LikeOutlined } from '@ant-design/icons';
import { useAuth } from '@/features/auth';
import type { ArticleDto } from '../../model/knowledge.types';
import { canVoteArticle } from '../../model/knowledgePermissions';
import { useVoteArticle } from '../../hooks/useArticleWrite';
import { describeArticleError } from '../../lib/articleErrorMessage';

interface ArticleVoteControlProps {
  article: ArticleDto;
  onReload?: () => void;
}

const voteMessages = {
  404: 'Không tìm thấy bài viết hoặc bạn không còn quyền bình chọn bài viết này.',
  409: 'Chỉ có thể bình chọn bài viết đang ở trạng thái đã xuất bản.',
};

/** Helpful / Not helpful toggle backed by PUT and DELETE /api/knowledge/articles/{id}/vote. */
export function ArticleVoteControl({ article, onReload }: ArticleVoteControlProps) {
  const { user } = useAuth();
  const vote = useVoteArticle(article.id);
  if (!canVoteArticle(user, article)) return null;

  const helpfulCount = article.helpfulCount ?? 0;
  const notHelpfulCount = article.notHelpfulCount ?? 0;
  const myVote = article.myVote ?? null;
  const failure = vote.isError ? describeArticleError(vote.error, voteMessages) : null;

  const toggleVote = (target: boolean) => {
    vote.reset();
    // Clicking the already active choice removes the caller's vote.
    vote.mutate(myVote === target ? null : target);
  };

  return (
    <div className="kb-vote-band" role="region" aria-label="Đánh giá mức độ hữu ích">
      <div className="kb-vote-row">
        <Typography.Text className="kb-vote-label">Bài viết này có hữu ích với bạn không?</Typography.Text>
        <Space wrap size={8}>
          <Button
            className={myVote === true ? 'kb-vote-btn kb-vote-btn--active' : 'kb-vote-btn'}
            type={myVote === true ? 'primary' : 'default'}
            icon={myVote === true ? <LikeFilled /> : <LikeOutlined />}
            aria-pressed={myVote === true}
            loading={vote.isPending && (vote.variables === true || (vote.variables === null && myVote === true))}
            disabled={vote.isPending}
            onClick={() => toggleVote(true)}
          >
            Hữu ích ({helpfulCount})
          </Button>
          <Button
            className={myVote === false ? 'kb-vote-btn kb-vote-btn--down-active' : 'kb-vote-btn'}
            danger={myVote === false}
            icon={myVote === false ? <DislikeFilled /> : <DislikeOutlined />}
            aria-pressed={myVote === false}
            loading={vote.isPending && (vote.variables === false || (vote.variables === null && myVote === false))}
            disabled={vote.isPending}
            onClick={() => toggleVote(false)}
          >
            Chưa hữu ích ({notHelpfulCount})
          </Button>
        </Space>
      </div>
      {myVote !== null && (
        <Typography.Text type="secondary" className="kb-vote-hint">
          Bạn đã chọn “{myVote ? 'Hữu ích' : 'Chưa hữu ích'}”. Nhấn lại để bỏ đánh giá.
        </Typography.Text>
      )}
      {failure && (
        <Alert
          type="error"
          showIcon
          role="alert"
          className="kb-vote-error"
          message={failure.message}
          action={failure.reloadable && onReload ? (
            <Button size="small" onClick={() => { vote.reset(); onReload(); }}>Tải lại</Button>
          ) : undefined}
        />
      )}
    </div>
  );
}
