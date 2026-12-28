import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Form, Input, Modal, Select } from 'antd';
import { ArticleVisibility } from '../../model/knowledge.types';
import type { ArticleDraftPayload, ArticleDto } from '../../model/knowledge.types';
import { articleVisibilityOptions } from '../../model/articleList';
import { useRepublishArticle } from '../../hooks/useArticleWrite';
import { describeArticleError } from '../../lib/articleErrorMessage';
import { ARTICLE_TITLE_MAX, articleRules, normalizeTags } from '../../validation/articleRules';

const visibilityOptions = articleVisibilityOptions.map(({ value, label, description }) => ({
  value,
  label: `${label} — ${description}`,
}));

interface RepublishArticleModalProps {
  open: boolean;
  article: ArticleDto;
  onClose: () => void;
  onReload: () => void;
  onRepublished?: (article: ArticleDto) => void;
}

const republishMessages = {
  403: 'Chỉ tác giả hoặc Admin được xuất bản phiên bản mới cho bài viết này.',
  409: 'Bài viết đã bị thay đổi bởi người khác (xung đột phiên bản). Hãy tải lại để lấy nội dung mới nhất trước khi xuất bản phiên bản mới.',
};

/** Modal để sửa tiêu đề/nội dung/tags và xuất bản phiên bản mới (V2+) cho bài viết đã Published. */
export function RepublishArticleModal({
  open,
  article,
  onClose,
  onReload,
  onRepublished,
}: RepublishArticleModalProps) {
  const [form] = Form.useForm<ArticleDraftPayload>();
  const [baseRevision, setBaseRevision] = useState(article.revision);
  const wasOpenRef = useRef(false);
  const acceptNextRevisionRef = useRef(false);
  const republish = useRepublishArticle(article.id);
  const failure = republish.isError ? describeArticleError(republish.error, republishMessages) : null;

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (justOpened) {
      acceptNextRevisionRef.current = false;
      republish.reset();
      setBaseRevision(article.revision);
      form.setFieldsValue({
        title: article.title,
        content: article.content,
        tags: article.tags,
        visibility: article.visibility ?? ArticleVisibility.Public,
      });
      return;
    }
    if (open && acceptNextRevisionRef.current && article.revision !== baseRevision) {
      acceptNextRevisionRef.current = false;
      setBaseRevision(article.revision);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, article.id, article.revision]);

  const handleSubmit = async () => {
    let values: ArticleDraftPayload;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const payload: ArticleDraftPayload = {
      title: values.title.trim(),
      content: values.content,
      tags: normalizeTags(values.tags ?? []),
      visibility: values.visibility ?? article.visibility ?? ArticleVisibility.Public,
    };
    republish
      .mutateAsync({ payload, expectedRevision: baseRevision })
      .then((saved) => {
        onRepublished?.(saved);
        onClose();
      }, () => {
        /* Lỗi được hiển thị từ trạng thái mutation bên dưới. */
      });
  };

  const handleReload = () => {
    acceptNextRevisionRef.current = true;
    republish.reset();
    onReload();
  };

  return (
    <Modal
      rootClassName="kb-modal"
      open={open}
      title={`Xuất bản phiên bản mới (v${article.version + 1})`}
      okText="Xuất bản phiên bản mới"
      cancelText="Hủy"
      confirmLoading={republish.isPending}
      onOk={() => { void handleSubmit(); }}
      onCancel={onClose}
      width={720}
      style={{ maxWidth: 'calc(100vw - 24px)' }}
      destroyOnHidden
    >
      {failure && (
        <Alert
          type="error"
          showIcon
          role="alert"
          style={{ marginBottom: 16 }}
          message={failure.message}
          action={failure.reloadable ? (
            <Button size="small" onClick={handleReload}>Tải lại</Button>
          ) : undefined}
        />
      )}
      <Form form={form} layout="vertical" disabled={republish.isPending}>
        <Form.Item name="title" label="Tiêu đề" rules={articleRules.title}>
          <Input maxLength={ARTICLE_TITLE_MAX} showCount placeholder="Nhập tiêu đề bài viết" />
        </Form.Item>
        <Form.Item name="visibility" label="Phạm vi hiển thị">
          <Select<ArticleVisibility> aria-label="Phạm vi hiển thị" virtual={false} options={visibilityOptions} />
        </Form.Item>
        <Form.Item name="content" label="Nội dung (Markdown)" rules={articleRules.content}>
          <Input.TextArea rows={10} placeholder="Nhập nội dung bài viết bằng Markdown..." style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }} />
        </Form.Item>
        <Form.Item name="tags" label="Tags" rules={articleRules.tags}>
          <Select mode="tags" tokenSeparators={[',']} placeholder="Nhập tag và nhấn Enter" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
