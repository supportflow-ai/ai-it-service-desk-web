import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Form, Input, Select, Space, Tabs, Typography } from 'antd';
import type { FormInstance } from 'antd';
import { visibleData } from '@/shared/api/httpError';
import { useKnowledgeTags } from '../../hooks/usePublishedArticles';
import { ArticleVisibility } from '../../model/knowledge.types';
import type { ArticleDraftPayload } from '../../model/knowledge.types';
import { articleVisibilityOptions } from '../../model/articleList';
import { ARTICLE_TAGS_MAX, ARTICLE_TITLE_MAX, articleRules, normalizeTags } from '../../validation/articleRules';
import { ArticlePreview } from './ArticlePreview';

const visibilityOptions = articleVisibilityOptions.map(({ value, label, description }) => ({
  value,
  label: `${label} — ${description}`,
}));

interface ArticleEditorFormProps {
  form: FormInstance<ArticleDraftPayload>;
  initialValues: ArticleDraftPayload;
  pending: boolean;
  onSubmit: (payload: ArticleDraftPayload) => void;
  onCancel: () => void;
  /** Shown beside the buttons, e.g. when the draft was last saved. */
  status?: ReactNode;
  /** Further actions after the save button, e.g. publish. */
  actions?: ReactNode;
}

/** Title, visibility, tags and Markdown content of a draft, checked like the backend Article domain. */
type EditorTab = 'write' | 'preview';

function ArticlePreviewPane({ form }: { form: FormInstance<ArticleDraftPayload> }) {
  const title = Form.useWatch('title', form) ?? '';
  const tags = Form.useWatch('tags', form) ?? [];
  const content = Form.useWatch('content', form) ?? '';
  return (
    <div style={{ marginBottom: 24 }}>
      <ArticlePreview title={title} tags={tags} content={content} />
    </div>
  );
}

export function ArticleEditorForm({ form, initialValues, pending, onSubmit, onCancel, status, actions }: ArticleEditorFormProps) {
  const [tab, setTab] = useState<EditorTab>('write');
  const tagsQuery = useKnowledgeTags();
  const tagOptions = (visibleData(tagsQuery.data, tagsQuery.error) ?? []).map((tag) => ({
    value: tag.name,
    label: `${tag.name} (${tag.articleCount})`,
  }));

  return (
    <Form<ArticleDraftPayload>
      form={form}
      layout="vertical"
      scrollToFirstError={{ focus: true }}
      initialValues={initialValues}
      disabled={pending}
      onFinish={(values) => onSubmit({
        title: values.title.trim(),
        content: values.content.trim(),
        tags: normalizeTags(values.tags),
        visibility: values.visibility ?? ArticleVisibility.Public,
      })}
      // The content's errors are on the write tab, so a failed save shows that tab.
      onFinishFailed={() => setTab('write')}
    >
      <Form.Item name="title" label={<span style={{ fontWeight: 600 }}>Tiêu đề</span>} rules={articleRules.title}>
        <Input placeholder="Ví dụ: Cách kết nối VPN khi làm việc từ xa" maxLength={ARTICLE_TITLE_MAX} showCount />
      </Form.Item>

      <Form.Item
        name="visibility"
        label={<span style={{ fontWeight: 600 }}>Phạm vi hiển thị</span>}
        extra="Chọn “Nội bộ” cho runbook/SOP chỉ dành cho Agent và Admin."
      >
        <Select<ArticleVisibility> aria-label="Phạm vi hiển thị" virtual={false} options={visibilityOptions} />
      </Form.Item>

      {/* Shown as the backend will store them: lower case, without duplicates. */}
      <Form.Item
        name="tags"
        label={<span style={{ fontWeight: 600 }}>Tags</span>}
        rules={articleRules.tags}
        normalize={(value: unknown) => (Array.isArray(value) ? normalizeTags(value.filter((tag): tag is string => typeof tag === 'string')) : [])}
        extra={`Nhập tag rồi nhấn Enter hoặc dấu phẩy; tối đa ${ARTICLE_TAGS_MAX} tag, mỗi tag tối đa 50 ký tự.`}
      >
        <Select mode="tags" aria-label="Tags" virtual={false} tokenSeparators={[',']} options={tagOptions} suffixIcon={null} notFoundContent={null} placeholder="vpn, mat-khau" />
      </Form.Item>

      <div style={{ fontWeight: 600, marginBottom: 4 }}>Nội dung (Markdown)</div>
      <Tabs
        activeKey={tab}
        onChange={(key) => setTab(key === 'preview' ? 'preview' : 'write')}
        items={[
          {
            key: 'write',
            label: 'Viết',
            children: (
              <Form.Item
                name="content"
                rules={articleRules.content}
                extra="Markdown: # tiêu đề, **đậm**, - danh sách, | bảng |, [liên kết](https://…). HTML được hiện như chữ, không chạy; chỉ giữ liên kết http(s) và mailto."
              >
                <Input.TextArea
                  aria-label="Nội dung"
                  autoSize={{ minRows: 12, maxRows: 30 }}
                  placeholder="## Triệu chứng&#10;&#10;Mô tả lỗi người dùng gặp...&#10;&#10;## Cách xử lý&#10;&#10;1. ..."
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
                />
              </Form.Item>
            ),
          },
          {
            key: 'preview',
            label: 'Xem trước',
            children: tab === 'preview' ? <ArticlePreviewPane form={form} /> : null,
          },
        ]}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>{status}</Typography.Text>
        <Space wrap>
          <Button onClick={onCancel}>Hủy</Button>
          <Button type={actions ? 'default' : 'primary'} htmlType="submit" loading={pending} style={{ minWidth: 120 }}>
            Lưu nháp
          </Button>
          {actions}
        </Space>
      </div>
    </Form>
  );
}
