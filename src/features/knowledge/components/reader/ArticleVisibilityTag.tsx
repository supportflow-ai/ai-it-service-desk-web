import { Tag } from 'antd';
import { GlobalOutlined, LockOutlined } from '@ant-design/icons';
import { ArticleVisibility } from '../../model/knowledge.types';
import { articleVisibilityLabels } from '../../model/articleList';

interface ArticleVisibilityTagProps {
  visibility?: ArticleVisibility;
}

/** Badge indicating whether an article is Public (all users) or Internal (Agent/Admin only). */
export function ArticleVisibilityTag({ visibility = ArticleVisibility.Public }: ArticleVisibilityTagProps) {
  const isInternal = visibility === ArticleVisibility.Internal;
  return (
    <Tag
      className={isInternal ? 'kb-visibility-tag kb-visibility-tag--internal' : 'kb-visibility-tag kb-visibility-tag--public'}
      icon={isInternal ? <LockOutlined /> : <GlobalOutlined />}
    >
      {articleVisibilityLabels[visibility]}
    </Tag>
  );
}
