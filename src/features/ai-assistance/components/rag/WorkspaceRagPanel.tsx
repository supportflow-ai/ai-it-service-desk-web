import { useTicketRagSuggestions } from '../../hooks/useTicketRagSuggestions';
import type { RagClientState, RagSourceAdapter } from '../../model/rag.types';
import { RagEvidencePanel } from './RagEvidencePanel';
import { hasRagAccess } from './ragSafety';

export interface WorkspaceRagPanelProps {
  ticketId: string;
  /** Optional ticket revision so stale revisions do not reuse previous suggestions. */
  ticketRevision?: number | null;
  /** Monotonic session version from auth context (never a token or secret). */
  sessionVersion?: number;
  /** Optional role names from auth context used for cache isolation and Agent/Admin gating. */
  roles?: readonly string[] | null;
  /** Returns false once the caller's session has changed, expired, or logged out. */
  isCurrentSession?: () => boolean;
  /**
   * Caller-side feature gate. Defaults to false until the host composition opts in
   * with session and role context.
   */
  enabled?: boolean;
  sources?: RagSourceAdapter;
  knowledgeSearchPath?: string;
}

const forbiddenState: RagClientState = {
  kind: 'forbidden',
  canRetry: false,
  message: 'Bạn không có quyền xem gợi ý tri thức cho ticket này.',
};

const unauthorizedState: RagClientState = {
  kind: 'unauthorized',
  canRetry: false,
  message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
};

/**
 * Vị trí hiển thị gợi ý tri thức RAG trong Ticket Workspace.
 * Nối với `useTicketRagSuggestions` khi caller bật (`enabled`) và phiên/quyền hợp lệ.
 * Backend `origin/dev` hiện trả `NoEvidence` khi pgvector RAG chưa bật hoặc thiếu bằng chứng.
 */
export function WorkspaceRagPanel({
  ticketId,
  ticketRevision = null,
  sessionVersion = 0,
  roles,
  isCurrentSession,
  enabled = false,
  sources,
  knowledgeSearchPath,
}: WorkspaceRagPanelProps) {
  const sessionActive = isCurrentSession?.() ?? true;
  const authorized = hasRagAccess(roles);
  const canQuery = enabled && sessionActive && authorized;

  const { state, retryRequest } = useTicketRagSuggestions({
    ticketId,
    enabled: canQuery,
    sessionVersion,
    revision: ticketRevision,
    roles: roles ?? null,
    isCurrentSession,
  });

  let effectiveState: RagClientState = state;
  if (enabled && !sessionActive) effectiveState = unauthorizedState;
  else if (enabled && !authorized) effectiveState = forbiddenState;

  const canRetry = canQuery && effectiveState.kind === 'error' && effectiveState.canRetry;

  return (
    <RagEvidencePanel
      key={ticketId}
      result={null}
      clientState={effectiveState}
      sources={sources}
      knowledgeSearchPath={knowledgeSearchPath}
      onRetry={canRetry ? () => { void retryRequest(); } : undefined}
    />
  );
}
