import type { ReactNode } from 'react';
import { Space, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';

interface ArticlePageHeaderProps {
  title: string;
  backPath: string;
  backLabel: string;
  /** Router state for the back link, e.g. the list filters to return to. */
  backState?: unknown;
  /** Status, version or actions shown beside the title. */
  extra?: ReactNode;
}

export function ArticlePageHeader({ title, backPath, backLabel, backState, extra }: ArticlePageHeaderProps) {
  return (
    <div className="kb-article-header">
      <div>
        <Link to={backPath} state={backState} className="kb-back-link"><ArrowLeftOutlined /> {backLabel}</Link>
      </div>
      <div className="kb-hero">
        <div className="kb-article-header-row">
          <div className="kb-hero-title-wrap">
            <Typography.Title level={2} className="kb-hero-title">{title}</Typography.Title>
          </div>
          {extra && <Space wrap>{extra}</Space>}
        </div>
      </div>
    </div>
  );
}
