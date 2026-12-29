import { Button, Card, Empty, Input, Pagination, Skeleton, Space, Spin, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/shared/ui/ErrorState';
import { visibleData } from '@/shared/api/httpError';
import { useKnowledgeTags, usePublishedArticles } from '../hooks/usePublishedArticles';
import { usePublishedSearch } from '../hooks/usePublishedSearch';
import type { KnowledgeResultsState } from '../lib/knowledgePaths';
import { ARTICLE_PAGE_SIZES, articleListEmptyKind, defaultArticleListFilters } from '../model/articleList';
import type { PagedArticleResult, PublishedSearchFilters } from '../model/knowledge.types';
import { PublishedArticleCard } from '../components/reader/PublishedArticleCard';

interface KnowledgeSearchPageProps {
  /** Where a reader who found no answer asks for help; the app passes the create-request route. */
  /** Where a reader who found no answer goes on; absent for staff, who do not raise requests. */
  helpPath?: string;
}

function summary(result: PagedArticleResult, { query, tag }: PublishedSearchFilters) {
  if (!query && !tag) return `${result.totalCount} bài viết`;
  return [`${result.totalCount} kết quả`, query && `cho “${query}”`, tag && `với tag “${tag}”`].filter(Boolean).join(' ');
}

/** Published articles for everyone signed in (TC-342): keyword search, tag filter and paging. */
export function KnowledgeSearchPage({ helpPath }: KnowledgeSearchPageProps) {
  const navigate = useNavigate();
  const { filters, setFilters, search } = usePublishedSearch();
  const articles = usePublishedArticles(filters);
  const tagsQuery = useKnowledgeTags();
  const availableTags = (visibleData(tagsQuery.data, tagsQuery.error) ?? []).slice(0, 12);
  // 403/404 hides a cached page; network and 5xx keep it on screen.
  const result = visibleData(articles.data, articles.error);
  const resultsState: KnowledgeResultsState = { resultsSearch: search };
  const reload = () => { void articles.refetch(); };
  const askForHelp = helpPath ? <Button type="primary" onClick={() => navigate(helpPath)}>Tạo yêu cầu hỗ trợ</Button> : null;

  const empty = {
    loading: (
      <Space direction="vertical" size={12} style={{ width: '100%' }} aria-busy="true" aria-label="Đang tải bài viết">
        {[0, 1, 2].map((key) => <Card key={key} size="small" className="kb-result-card"><Skeleton active paragraph={{ rows: 2 }} /></Card>)}
      </Space>
    ),
    // The error above says what failed and offers a retry.
    failed: null,
    pageGone: (
      <Empty description={`Trang ${filters.page} không còn bài viết nào.`}>
        <Button onClick={() => setFilters({ ...filters, page: 1 })}>Về trang đầu</Button>
      </Empty>
    ),
    noMatch: (
      <Empty description="Không tìm thấy bài viết nào phù hợp. Thử từ khóa khác, hoặc gửi yêu cầu để kỹ thuật viên hỗ trợ.">
        <Space wrap style={{ justifyContent: 'center' }}>
          <Button onClick={() => setFilters({ ...defaultArticleListFilters, pageSize: filters.pageSize })}>Xóa tìm kiếm</Button>
          {askForHelp}
        </Space>
      </Empty>
    ),
    noArticles: <Empty description="Kho tri thức chưa có bài viết nào được xuất bản.">{askForHelp}</Empty>,
  }[articleListEmptyKind({ ...filters, status: null, visibility: null }, result !== undefined, articles.isError)];

  return (
    <div className="kb-page">
      <div className="kb-hero">
        <div className="kb-hero-title-wrap">
          <Typography.Title level={2} className="kb-hero-title">Kho tri thức</Typography.Title>
        </div>
        <Typography.Paragraph type="secondary" className="kb-hero-desc">
          Tìm hướng dẫn tự xử lý các sự cố thường gặp.
        </Typography.Paragraph>

        {/* Remounted when the URL changes, so the box always shows the search in force. */}
        <div className="kb-search-box-wrap">
          <Input.Search
            key={`q-${filters.query}`}
            aria-label="Tìm bài viết"
            allowClear
            size="large"
            enterButton="Tìm kiếm"
            maxLength={200}
            defaultValue={filters.query}
            placeholder="Nhập từ khóa, ví dụ: VPN, mật khẩu, máy in"
            style={{ width: '100%' }}
            onSearch={(value) => setFilters({ ...filters, query: value.trim(), page: 1 })}
          />
        </div>
      </div>

      <div className="kb-search-meta">
        <span role="status" className="meta">{result ? summary(result, filters) : ''}</span>
        {filters.tag && (
          <>
            <Tag style={{ margin: 0 }}>{filters.tag}</Tag>
            <Button type="link" size="small" onClick={() => setFilters({ ...filters, tag: '', page: 1 })}>Bỏ lọc tag</Button>
          </>
        )}
      </div>

      {availableTags.length > 0 && (
        <Space wrap size={[6, 6]} style={{ marginBottom: 16 }} aria-label="Tag phổ biến">
          {availableTags.map((tag) => {
            const active = filters.tag === tag.name;
            return (
              <Button
                key={tag.name}
                size="small"
                type={active ? 'primary' : 'default'}
                onClick={() => setFilters({ ...filters, tag: active ? '' : tag.name, page: 1 })}
              >
                {tag.name} ({tag.articleCount})
              </Button>
            );
          })}
        </Space>
      )}

      {articles.error && <div><ErrorState error={articles.error} onRetry={reload} /></div>}

      {result && result.items.length > 0 ? (
        <Spin spinning={articles.isFetching}>
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            {result.items.map((article) => <PublishedArticleCard key={article.id} article={article} resultsState={resultsState} />)}
          </Space>
          <Pagination
            style={{ marginTop: 16 }}
            align="center"
            current={filters.page}
            pageSize={filters.pageSize}
            total={result.totalCount}
            hideOnSinglePage
            showSizeChanger
            pageSizeOptions={[...ARTICLE_PAGE_SIZES]}
            onChange={(page, pageSize) => setFilters({ ...filters, page: pageSize === filters.pageSize ? page : 1, pageSize })}
          />
        </Spin>
      ) : empty}
    </div>
  );
}
