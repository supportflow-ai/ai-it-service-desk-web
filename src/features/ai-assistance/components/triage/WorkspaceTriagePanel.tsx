import { AgentReviewPanel } from '../review/AgentReviewPanel';
import { useTicketAIAnalysis } from '../../hooks/useTicketAIAnalysis';
import { useTriageDecision } from '../../hooks/useSuggestionDecision';
import type { TriageDecisionRequest } from '../../model/ai.types';

interface WorkspaceTriagePanelProps {
  ticketId: string;
  /** The ticket's current revision, sent with a decision so a ticket changed meanwhile is rejected. */
  ticketRevision?: number | null;
  /** Refetches the ticket after a review decision changed its fields. */
  onTicketChanged: () => void;
  /** Session version used to scope cached triage data per authenticated session. */
  sessionVersion?: number;
  /** Returns false once the user has switched or ended the session. */
  isCurrentSession?: () => boolean;
  /**
   * Whether the AI triage endpoints are used. Off by default: until the backend contract is
   * confirmed against a running backend, no request is sent (AGENTS.md §13).
   */
  enabled?: boolean;
}

/** The AI slot of the agent workspace: the latest analysis of the ticket and the agent's decision on it. */
export function WorkspaceTriagePanel({
  ticketId,
  ticketRevision = null,
  onTicketChanged,
  sessionVersion,
  isCurrentSession,
  enabled = false,
}: WorkspaceTriagePanelProps) {
  const { data, isLoading, error, refetch, reanalyze, isReanalyzing, reanalyzeError } = useTicketAIAnalysis(ticketId, enabled, sessionVersion, isCurrentSession, ticketRevision);
  const decision = useTriageDecision(ticketId, onTicketChanged, sessionVersion, isCurrentSession, ticketRevision);

  if (!enabled) {
    return <AgentReviewPanel key={ticketId} result={null} ticketRevision={null} />;
  }

  return (
    <AgentReviewPanel
      key={ticketId}
      result={data ?? null}
      ticketRevision={ticketRevision}
      loading={isLoading}
      error={error}
      onRetry={() => { void refetch(); }}
      onDecision={(request: TriageDecisionRequest) => decision.mutateAsync(request)}
      decisionPending={decision.isPending}
      decisionError={decision.error}
      onReanalyze={() => reanalyze()}
      reanalyzing={isReanalyzing}
      reanalyzeError={reanalyzeError}
    />
  );
}
