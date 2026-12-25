import type { RefObject } from 'react';
import { Alert, Button, Skeleton } from 'antd';
import { Link } from 'react-router-dom';
import type { RagClientState } from '../../model/rag.types';
import type { RagPanelState } from '../../model/ragDisplay';
import { ragNoEvidenceMessages, ragUnavailableMessages } from '../../model/ragDisplay';
import { isSafeInternalPath } from './ragSafety';

export type RagFallbackState =
  | Exclude<RagPanelState, { kind: 'answer' }>
  | Exclude<RagClientState, { kind: 'answer' }>;

interface Props {
  state: RagFallbackState;
  /** Where the agent can search the knowledge base by hand (must be a safe internal path). */
  knowledgeSearchPath?: string;
  /** Asks the AI again; offered only when the host can really run it. */
  onRetry?: () => void;
  /** Focus target used to preserve keyboard focus across loading/retry transitions. */
  statusRef?: RefObject<HTMLDivElement | null>;
  /** Ref to the retry button so focus can return after a failed retry finishes loading. */
  retryRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * The ways the panel has no answer (TC-386), each worded differently so an agent can tell them
 * apart: not enabled, running, unauthorized/forbidden/not-found, contract error, AI unavailable,
 * and no evidence. None of them blocks manual ticket handling.
 */
export function RagFallbackNotice({ state, knowledgeSearchPath, onRetry, statusRef, retryRef }: Props) {
  const safeSearchPath = isSafeInternalPath(knowledgeSearchPath) ? knowledgeSearchPath : null;

  switch (state.kind) {
    case 'not-enabled':
    case 'disabled':
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type="info"
            showIcon
            className="tk-ai-alert"
            message="Gợi ý trả lời từ tri thức chưa được bật cho ticket này."
            description="Bạn vẫn xử lý ticket như bình thường."
          />
        </div>
      );
    case 'loading':
      return (
        <div
          ref={statusRef}
          role="status"
          aria-live="polite"
          aria-busy="true"
          tabIndex={-1}
          style={{ minHeight: 96, outlineOffset: 2 }}
        >
          <span className="meta">AI đang tìm bằng chứng trong Kho tri thức…</span>
          <Skeleton active paragraph={{ rows: 3 }} title={false} style={{ marginTop: 8 }} />
        </div>
      );
    case 'unauthorized':
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type="warning"
            showIcon
            className="tk-ai-alert"
            message={state.message}
            description="Dữ liệu gợi ý cũ đã được ẩn. Vui lòng đăng nhập lại để tiếp tục."
          />
        </div>
      );
    case 'forbidden':
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type="warning"
            showIcon
            className="tk-ai-alert"
            message={state.message}
            description="Dữ liệu gợi ý cũ đã được ẩn. Bạn chỉ có thể xem gợi ý cho ticket trong phạm vi được phân quyền."
          />
        </div>
      );
    case 'not-found':
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type="warning"
            showIcon
            className="tk-ai-alert"
            message={state.message}
            description="Dữ liệu gợi ý cũ đã được ẩn. Vui lòng kiểm tra lại mã ticket hoặc quay về danh sách."
          />
        </div>
      );
    case 'error': {
      const isContractError = state.errorKind === 'invalid-ticket-id' || state.errorKind === 'invalid-response';
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type={isContractError ? 'error' : 'warning'}
            showIcon
            className="tk-ai-alert"
            message={state.message}
            description={
              isContractError
                ? 'Không có gợi ý hợp lệ lúc này; xử lý thủ công vẫn hoạt động bình thường.'
                : 'Không có gợi ý lúc này; xử lý thủ công vẫn hoạt động bình thường.'
            }
            action={
              state.canRetry && onRetry
                ? <Button ref={retryRef} size="small" onClick={onRetry}>Thử lại</Button>
                : undefined
            }
          />
        </div>
      );
    }
    case 'unavailable':
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type="warning"
            showIcon
            className="tk-ai-alert"
            message={ragUnavailableMessages[state.reason]}
            description="Không có gợi ý lúc này; xử lý thủ công vẫn hoạt động bình thường."
            action={onRetry ? <Button ref={retryRef} size="small" onClick={onRetry}>Thử lại</Button> : undefined}
          />
        </div>
      );
    case 'no-evidence': {
      const text = ragNoEvidenceMessages[state.reason];
      return (
        <div ref={statusRef} tabIndex={-1} style={{ outlineOffset: 2 }}>
          <Alert
            type="info"
            showIcon
            className="tk-ai-alert"
            message={text.message}
            description={
              <>
                {text.description}
                {safeSearchPath && <> <Link to={safeSearchPath}>Tìm trong Kho tri thức</Link></>}
              </>
            }
          />
        </div>
      );
    }
  }
}
