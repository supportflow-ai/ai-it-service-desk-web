import { useEffect, useRef } from 'react';
import { Card, Space, Tag, Typography } from 'antd';
import { BookOutlined } from '@ant-design/icons';
import { StatusTag } from '@/shared/ui/StatusTag';
import type { RagClientState, RagSourceAdapter, RagSuggestionView } from '../../model/rag.types';
import { formatGeneratedAt, stripMarkdownHeadings } from '../../lib/formatEvidence';
import { ragPanelState } from '../../model/ragDisplay';
import { ConfidenceTag } from '../triage/ConfidenceTag';
import { RagCitationList } from './RagCitationList';
import { RagFallbackNotice } from './RagFallbackNotice';
import { ReviewHintTag } from '../review/ReviewHintTag';

interface Props {
  /** null means no RAG result is available for this ticket (not enabled). */
  result: RagSuggestionView | null;
  /** Optional typed client state from `useTicketRagSuggestions`; overrides `result`/`loading`. */
  clientState?: RagClientState;
  loading?: boolean;
  sources?: RagSourceAdapter;
  knowledgeSearchPath?: string;
  onRetry?: () => void;
}

const title = <Space size={6}><BookOutlined style={{ color: 'var(--action-primary)' }} />Gợi ý từ Kho tri thức</Space>;
const cardClassName = 'tk-ai-rag-card';

function AnswerMeta({ view }: { view: RagSuggestionView }) {
  return (
    <Space size={[6, 6]} wrap>
      {view.model && (
        <Tag style={{ margin: 0, maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
          Mô hình: {view.model}
        </Tag>
      )}
      <ConfidenceTag band={view.confidence} score={view.score} />
      <ReviewHintTag band={view.confidence} />
      {view.generatedAt && <span className="meta">Tạo lúc {formatGeneratedAt(view.generatedAt)}</span>}
    </Space>
  );
}

/**
 * What an agent sees of a RAG suggestion (TC-384, TC-385, TC-386): the suggested reply with the
 * model and confidence behind it, the sources it rests on, and a distinct state for each way
 * there is no answer. It only shows; the agent writes and sends the reply (auto-send is out of
 * scope), and the ticket never waits on it (PRD UX-06).
 */
export function RagEvidencePanel({ result, clientState, loading = false, sources, knowledgeSearchPath, onRetry }: Props) {
  const state = clientState ?? ragPanelState(result, loading);
  const panelRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const wasFocusedInPanelRef = useRef(false);
  const focusPendingRef = useRef(false);
  const prevKindRef = useRef(state.kind);

  useEffect(() => {
    const prevKind = prevKindRef.current;
    prevKindRef.current = state.kind;

    if (prevKind === state.kind) return;
    if (state.kind === 'loading' && (focusPendingRef.current || wasFocusedInPanelRef.current)) {
      statusRef.current?.focus();
    } else if (prevKind === 'loading' && focusPendingRef.current) {
      focusPendingRef.current = false;
      if (retryRef.current) retryRef.current.focus();
      else if (statusRef.current) statusRef.current.focus();
      else panelRef.current?.focus();
    }
  }, [state.kind]);

  const handleRetry = onRetry
    ? () => {
      focusPendingRef.current = true;
      onRetry();
    }
    : undefined;

  const focusHandlers = {
    onFocusCapture: () => {
      wasFocusedInPanelRef.current = true;
    },
    onBlurCapture: (event: React.FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        wasFocusedInPanelRef.current = false;
      }
    },
  };

  if (state.kind !== 'answer') {
    return (
      <div ref={panelRef} tabIndex={-1} style={{ outlineOffset: 2 }} {...focusHandlers}>
        <Card variant="outlined" className={cardClassName} size="small" title={title}>
          <RagFallbackNotice
            state={state}
            knowledgeSearchPath={knowledgeSearchPath}
            onRetry={handleRetry}
            statusRef={statusRef}
            retryRef={retryRef}
          />
        </Card>
      </div>
    );
  }

  return (
    <div ref={panelRef} tabIndex={-1} style={{ outlineOffset: 2 }} {...focusHandlers}>
      <Card
        variant="outlined"
        className={cardClassName}
        size="small"
        title={title}
        extra={<StatusTag tone="success" label="Có nguồn" />}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <AnswerMeta view={state.view} />
          {/* Plain text: strip heading markers without passing model output through Markdown or HTML renderers. */}
          <Typography.Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {stripMarkdownHeadings(state.answer)}
          </Typography.Paragraph>
          <RagCitationList citations={state.citations} sources={sources} />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            AI chỉ gợi ý và không tự gửi cho người yêu cầu. Hãy mở nguồn để kiểm tra trước khi dùng.
          </Typography.Text>
        </Space>
      </Card>
    </div>
  );
}
