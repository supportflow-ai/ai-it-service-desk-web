import { Button, Space } from 'antd';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useTicketAIAnalysis } from '../hooks/useTicketAIAnalysis';
import { AgentReviewPanel } from './AgentReviewPanel';
import { TriageDecisionForm } from './TriageDecisionForm';

interface WorkspaceTriagePanelProps {
  ticketId: string;
  onTicketChanged: () => void;
  /** Current ticket revision from the workspace, distinct from the analyzed revision. */
  ticketRevision?: number | null;
  /** The host supplies session scope and remounts this panel when the session changes. */
  sessionVersion?: number;
  /** Checked before applying a write response, including before React remounts after logout. */
  isCurrentSession?: () => boolean;
  enabled?: boolean;
}

/** Capability remains disabled in production composition until explicitly enabled. */
export function WorkspaceTriagePanel(props: WorkspaceTriagePanelProps) {
  return <WorkspaceTriage key={`${props.ticketId}:${props.sessionVersion}`} {...props} />;
}

function WorkspaceTriage({ ticketId, onTicketChanged, ticketRevision = null, sessionVersion, isCurrentSession, enabled = false }: WorkspaceTriagePanelProps) {
  const query = useTicketAIAnalysis(ticketId, enabled, sessionVersion, onTicketChanged, isCurrentSession);
  const { data, decision, reanalyze } = query;
  if (!enabled || sessionVersion === undefined) return <AgentReviewPanel result={null} ticketRevision={null} />;
  const error = decision.error ?? reanalyze.error ?? query.error;
  const blocked = query.isFetching || query.isError || decision.isError || reanalyze.isPending || reanalyze.isError;
  const reload = () => {
    decision.reset();
    reanalyze.reset();
    void query.refetch();
    onTicketChanged();
  };

  return <Space direction="vertical" style={{ width: '100%' }}>
    {error && <><ErrorState error={error} /><Button onClick={reload} disabled={query.isFetching}>Tải lại</Button></>}
    <AgentReviewPanel result={data ?? null} ticketRevision={ticketRevision} loading={query.isLoading}
      stale={data?.isStale ?? false} />
    <Button loading={reanalyze.isPending} disabled={query.isFetching || query.isError || decision.isPending || decision.isError || reanalyze.isError}
      onClick={() => reanalyze.mutate()}>Phân tích lại</Button>
    {data?.outcome === 'Success' && <TriageDecisionForm key={data.analysisId} analysis={data} revision={ticketRevision}
      disabled={blocked} pending={decision.isPending} onDecision={decision.mutateAsync} />}
  </Space>;
}
