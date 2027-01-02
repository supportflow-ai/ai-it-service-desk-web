import { Button, Input, Select, Space } from 'antd';
import { visibleData } from '@/shared/api/httpError';
import { useKnowledgeTags } from '../../hooks/usePublishedArticles';
import type { ArticleListFilters, ArticleVisibility } from '../../model/knowledge.types';
import { articleStatusTabs, articleVisibilityOptions } from '../../model/articleList';

interface KnowledgeToolbarProps {
  filters: ArticleListFilters;
  totalCount: number | undefined;
  onChange: (patch: Partial<Pick<ArticleListFilters, 'status' | 'visibility' | 'tag' | 'query'>>) => void;
}

const visibilitySelectOptions = articleVisibilityOptions.map(({ value, label }) => ({ value, label }));

export function KnowledgeToolbar({ filters, totalCount, onChange }: KnowledgeToolbarProps) {
  const tagsQuery = useKnowledgeTags();
  const suggestedTags = (visibleData(tagsQuery.data, tagsQuery.error) ?? []).slice(0, 12);

  return (
    <div className="kb-toolbar-band">
      <div role="tablist" aria-label="Trạng thái bài viết" className="kb-tablist">
        {articleStatusTabs.map(({ status, label }) => {
          const active = status === filters.status;
          return (
            <Button
              key={label}
              type="text"
              role="tab"
              aria-selected={active}
              onClick={() => onChange({ status })}
              className={active ? 'kb-tab kb-tab--active' : 'kb-tab'}
            >
              {label}{active && totalCount !== undefined ? ` (${totalCount})` : ''}
            </Button>
          );
        })}
      </div>

      {/* Remounted when the URL changes, so the boxes always show the filters in force. */}
      <div className="kb-filter-row">
        <Input.Search
          key={`q-${filters.query}`}
          aria-label="Tìm bài viết"
          allowClear
          defaultValue={filters.query}
          placeholder="Tìm theo tiêu đề hoặc nội dung"
          style={{ flex: '1 1 220px', width: '100%', maxWidth: 320, minWidth: 0 }}
          onSearch={(value) => onChange({ query: value.trim() })}
        />
        <Input.Search
          key={`tag-${filters.tag}`}
          aria-label="Lọc theo tag"
          allowClear
          defaultValue={filters.tag}
          placeholder="Lọc theo tag, ví dụ: vpn"
          style={{ flex: '1 1 180px', width: '100%', maxWidth: 240, minWidth: 0 }}
          onSearch={(value) => onChange({ tag: value.trim() })}
        />
        <Select<ArticleVisibility>
          aria-label="Phạm vi hiển thị"
          allowClear
          virtual={false}
          placeholder="Phạm vi: Tất cả"
          style={{ flex: '0 1 180px', width: '100%', maxWidth: 200, minWidth: 140 }}
          value={filters.visibility ?? undefined}
          options={visibilitySelectOptions}
          onChange={(value?: ArticleVisibility) => onChange({ visibility: value ?? null })}
        />
      </div>

      {suggestedTags.length > 0 && (
        <Space wrap size={[6, 6]} style={{ marginTop: 10 }} aria-label="Tag gợi ý">
          {suggestedTags.map((tag) => {
            const active = filters.tag === tag.name;
            return (
              <Button
                key={tag.name}
                size="small"
                type={active ? 'primary' : 'default'}
                onClick={() => onChange({ tag: active ? '' : tag.name })}
              >
                {tag.name} ({tag.articleCount})
              </Button>
            );
          })}
        </Space>
      )}
    </div>
  );
}
