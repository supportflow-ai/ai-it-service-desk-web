import { newIdempotencyKey } from '@/shared/lib/idempotencyKey';
import { useRef, useState } from 'react';
import { Alert, Button, Card, Input, Space, Typography } from 'antd';
import { useAuth } from '@/features/auth';
import { useAddComment, useAddInternalNote } from '../../hooks/useTicketComments';
import type { TicketStatus } from '../../model/ticket.types';
import { canAddPublicComment, canSeeInternalNotes } from '../../model/ticketPermissions';
import type { TicketView } from '../../model/ticketPermissions';
import { describeTicketError } from '../../lib/ticketErrorMessage';
import { COMMENT_MAX_LENGTH, canSendComment, validateCommentContent } from '../../validation/commentRules';

interface TicketCommentComposerProps {
  ticketId: string;
  status: TicketStatus;
  /** Internal notes are written only from the workspace (PRD UX-05), never from the requester screen. */
  view: TicketView;
}

type ComposerTab = 'public' | 'internal';

const composerMessages = {
  400: 'Nội dung chưa hợp lệ. Vui lòng nhập từ 2 đến 4000 ký tự.',
};

function tabStyle(active: boolean) {
  return {
    borderRadius: 0,
    borderBottom: active ? '2px solid var(--action-primary)' : '2px solid transparent',
    color: active ? 'var(--action-primary)' : 'var(--text-muted)',
    fontWeight: 600,
    padding: '6px 14px',
    height: 'auto',
    flexShrink: 0,
  };
}

export function TicketCommentComposer({ ticketId, status, view }: TicketCommentComposerProps) {
  const { user, sessionVersion } = useAuth();
  const attempts = useRef<Partial<Record<ComposerTab, { ticketId: string; sessionVersion: number; key: string }>>>({});
  const allowInternal = canSeeInternalNotes(user, view);
  const allowPublic = canAddPublicComment({ status });
  const [selectedTab, setSelectedTab] = useState<ComposerTab>('public');
  const [drafts, setDrafts] = useState<Record<ComposerTab, string>>({ public: '', internal: '' });

  const addCommentMutation = useAddComment(ticketId);
  const addInternalNoteMutation = useAddInternalNote(ticketId);

  // A requester can never end up on the internal tab, even if the role changes mid-session; an
  // ended ticket only takes internal notes.
  const activeTab: ComposerTab = !allowInternal ? 'public' : !allowPublic ? 'internal' : selectedTab;
  const content = drafts[activeTab];
  const activeMutation = activeTab === 'public' ? addCommentMutation : addInternalNoteMutation;
  const isPending = addCommentMutation.isPending || addInternalNoteMutation.isPending;
  const failure = activeMutation.isError ? describeTicketError(activeMutation.error, composerMessages) : null;
  const validationMessage = validateCommentContent(content);

  const switchTab = (tab: ComposerTab) => {
    if (isPending) return;
    addCommentMutation.reset();
    addInternalNoteMutation.reset();
    setSelectedTab(tab);
  };

  const handleSubmit = () => {
    if (!canSendComment(content) || isPending) return;
    const submittedTab = activeTab;
    // Input is kept on failure so the user can retry without retyping.
    let attempt = attempts.current[submittedTab];
    if (!attempt || attempt.ticketId !== ticketId || attempt.sessionVersion !== sessionVersion) {
      attempt = { ticketId, sessionVersion, key: newIdempotencyKey() };
      attempts.current[submittedTab] = attempt;
    }
    activeMutation.mutate({ content: content.trim(), idempotencyKey: attempt.key }, {
      onSuccess: () => {
        delete attempts.current[submittedTab];
        setDrafts((prev) => ({ ...prev, [submittedTab]: '' }));
      },
    });
  };

  if (!allowPublic && !allowInternal) {
    return (
      <Card
        variant="outlined"
        title="Soạn phản hồi"
        style={{
          borderRadius: 'var(--radius-lg)',
          borderColor: 'var(--border-default)',
          background: 'var(--surface-raised)',
          boxShadow: 'var(--shadow-raised)',
        }}
      >
        <Typography.Text type="secondary">Yêu cầu đã kết thúc nên không thể gửi thêm phản hồi.</Typography.Text>
      </Card>
    );
  }

  return (
    <Card
      variant="outlined"
      title="Soạn phản hồi"
      style={{
        borderRadius: 'var(--radius-lg)',
        borderColor: 'var(--border-default)',
        background: 'var(--surface-raised)',
        boxShadow: 'var(--shadow-raised)',
      }}
    >
      {failure && (
        <Alert
          type="error"
          showIcon
          message={failure.message}
          style={{ marginBottom: 12 }}
        />
      )}

      {allowInternal && (
        <div role="group" aria-label="Loại phản hồi" style={{ display: 'flex', flexWrap: 'wrap', gap: 4, borderBottom: '1px solid var(--border-default)', marginBottom: 10 }}>
          <Button
            type="text"
            aria-pressed={activeTab === 'public'}
            disabled={!allowPublic}
            onClick={() => switchTab('public')}
            className="tk-queue-tab"
            style={tabStyle(activeTab === 'public')}
          >
            Phản hồi công khai
          </Button>
          <Button
            type="text"
            aria-pressed={activeTab === 'internal'}
            onClick={() => switchTab('internal')}
            className="tk-queue-tab"
            style={tabStyle(activeTab === 'internal')}
          >
            Ghi chú nội bộ
          </Button>
        </div>
      )}
      {!allowPublic && (
        <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
          Ticket đã kết thúc: không gửi được phản hồi công khai, chỉ còn ghi chú nội bộ.
        </Typography.Text>
      )}

      <Input.TextArea
        rows={4}
        value={content}
        onChange={(e) => {
          const nextValue = e.target.value;
          delete attempts.current[activeTab];
          setDrafts((prev) => ({ ...prev, [activeTab]: nextValue }));
        }}
        disabled={isPending}
        maxLength={COMMENT_MAX_LENGTH}
        showCount
        aria-label={activeTab === 'public' ? 'Nội dung bình luận' : 'Nội dung ghi chú nội bộ'}
        status={validationMessage ? 'error' : undefined}
        placeholder={
          activeTab === 'internal'
            ? 'Ghi chú chỉ hiển thị với các kỹ thuật viên IT'
            : view === 'requester'
              ? 'Phản hồi này đội hỗ trợ IT sẽ nhìn thấy'
              : 'Phản hồi này người yêu cầu sẽ nhìn thấy'
        }
      />
      {validationMessage && (
        <Typography.Text type="danger" style={{ display: 'block', fontSize: 12, marginTop: 4 }}>
          {validationMessage}
        </Typography.Text>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginTop: 20 }}>
        <Space>
          {activeTab === 'internal' ? (
            <Button
              type="primary"
              loading={isPending}
              disabled={!canSendComment(content)}
              onClick={handleSubmit}
              className="tk-btn-internal"
            >
              Lưu ghi chú nội bộ
            </Button>
          ) : (
            <Button
              type="primary"
              loading={isPending}
              disabled={!canSendComment(content)}
              onClick={handleSubmit}
            >
              Gửi bình luận
            </Button>
          )}
        </Space>
      </div>
    </Card>
  );
}
