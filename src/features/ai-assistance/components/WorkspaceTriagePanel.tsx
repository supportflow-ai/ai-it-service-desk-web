import { AgentReviewPanel } from './AgentReviewPanel';
import { useTicketAIAnalysis } from '../hooks/useTicketAIAnalysis';
import { useTriageDecision } from '../hooks/useSuggestionDecision';
import type { TriageDecisionRequest } from '../model/ai.types';

interface WorkspaceTriagePanelProps {
  ticketId: string;
  /** The ticket's current revision, sent with a decision so a ticket changed meanwhile is rejected. */
  ticketRevision?: number | null;
  /** Refetches the ticket after a review decision changed its fields. */
  onTicketChanged: () => void;
  /**
   * Whether the AI triage endpoints are used. Off by default: until the backend contract is
   * confirmed against a running backend, no request is sent (AGENTS.md §13).
   */
  enabled?: boolean;
}

/** The AI slot of the agent workspace: the latest analysis of the ticket and the agent's decision on it. */
export function WorkspaceTriagePanel({ ticketId, ticketRevision = null, onTicketChanged, enabled = false }: WorkspaceTriagePanelProps) {
  const { data, isLoading, reanalyze, isReanalyzing } = useTicketAIAnalysis(ticketId, enabled);
  const decision = useTriageDecision(ticketId, onTicketChanged);

  if (!enabled) {
    return <AgentReviewPanel key={ticketId} result={null} ticketRevision={null} />;
  }

  return (
    <AgentReviewPanel
      key={ticketId}
      result={data ?? null}
      ticketRevision={ticketRevision}
      loading={isLoading}
      onDecision={(request: TriageDecisionRequest) => decision.mutateAsync(request)}
      decisionPending={decision.isPending}
      decisionError={decision.error}
      onReanalyze={() => reanalyze()}
      reanalyzing={isReanalyzing}
    />
  );
}
