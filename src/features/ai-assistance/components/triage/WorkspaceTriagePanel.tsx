import { useState } from 'react';
import { Button, Select, Space, Typography } from 'antd';
import { AgentReviewPanel } from '../review/AgentReviewPanel';
import { useTicketAIAnalysis } from '../../hooks/useTicketAIAnalysis';
import { useTriageDecision } from '../../hooks/useSuggestionDecision';
import type { AiClassifierProfile, TriageDecisionRequest } from '../../model/ai.types';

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
  /** Whether the AI triage endpoints are used. Off by default. */
  enabled?: boolean;
}

const profileOptions: { label: string; value: AiClassifierProfile }[] = [
  { label: 'Rule', value: 'rule' },
  { label: 'ML (thử nghiệm)', value: 'ml' },
];

/** The AI slot of the agent workspace: the latest analysis of the ticket and the agent's decision on it. */
export function WorkspaceTriagePanel({
  ticketId,
  ticketRevision = null,
  onTicketChanged,
  sessionVersion,
  isCurrentSession,
  enabled = false,
}: WorkspaceTriagePanelProps) {
  const [classifierProfile, setClassifierProfile] = useState<AiClassifierProfile>('rule');
  const { data, isLoading, error, refetch, reanalyze, isReanalyzing, reanalyzeError } =
    useTicketAIAnalysis(ticketId, enabled, sessionVersion, isCurrentSession, ticketRevision, classifierProfile);
  const decision = useTriageDecision(ticketId, onTicketChanged, sessionVersion, isCurrentSession, ticketRevision);

  if (!enabled) {
    return <AgentReviewPanel key={ticketId} result={null} ticketRevision={null} />;
  }

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Space size="small" align="center" wrap>
        <Typography.Text type="secondary">Bộ phân loại AI</Typography.Text>
        <Select
          aria-label="Bộ phân loại AI"
          size="small"
          value={classifierProfile}
          options={profileOptions}
          onChange={(value: AiClassifierProfile) => setClassifierProfile(value)}
          style={{ minWidth: 150 }}
        />
        <Button size="small" type="primary" loading={isReanalyzing} onClick={() => reanalyze()}>
          Phân tích theo profile
        </Button>
      </Space>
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
        reanalyzeError={reanalyzeError}
      />
    </Space>
  );
}
