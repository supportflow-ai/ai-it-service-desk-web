import { Alert, Button, Card, Space, Tag, Typography } from 'antd';
import { ExclamationCircleOutlined, RobotOutlined } from '@ant-design/icons';
import { ticketCategoryLabels } from '@/features/tickets';
import { ErrorState } from '@/shared/ui/ErrorState';
import type { AgentTriageView, ConfidenceBand, TriageDecisionRequest } from '../../model/ai.types';
import { reviewBlockReason } from '../../model/reviewEligibility';
import { impactLabels, needsReview, triageOutcomeMessages, urgencyLabels } from '../../model/triageDisplay';
import { triageErrorMessage } from '../../lib/triageErrors';
import type { TriageAction } from '../../lib/triageErrors';
import { AnalysisDecisionCard } from './AnalysisDecisionCard';
import { ConfidenceTag } from '../triage/ConfidenceTag';
import { ReviewHintTag } from './ReviewHintTag';

export type DecisionHandler = (request: TriageDecisionRequest) => Promise<unknown>;

interface Props {
  /**
   * null means no triage result is available. With `onReanalyze` set, this means the AI feature is
   * enabled but the ticket has not been analyzed yet, so a "Phân tích bằng AI" action is offered.
   * Without it, the AI feature itself is off for this ticket and no action is offered.
   */
  result: AgentTriageView | null;
  /** The ticket's current revision, sent with the decision. */
  ticketRevision: number | null;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onDecision?: DecisionHandler;
  decisionPending?: boolean;
  decisionError?: unknown;
  onReanalyze?: () => void;
  reanalyzing?: boolean;
  reanalyzeError?: unknown;
  /** Called after a decision is recorded, so the host can refetch the ticket. */
  onDecided?: () => void;
}

function TriageActionError({ error, action }: { error: unknown; action: TriageAction }) {
  const message = triageErrorMessage(error, action);
  return message ? <Alert type="warning" showIcon message={message} /> : <ErrorState error={error} />;
}

const title = <Space size={6}><RobotOutlined style={{ color: 'var(--pr)' }} />Gợi ý AI</Space>;

function SuggestionRow({ label, value, band, score }: {
  label: string; value: string | null; band: ConfidenceBand | null; score: number | null;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '8px 0', borderBottom: '1px solid var(--bd)' }}>
      <Typography.Text type="secondary">{label}</Typography.Text>
      <Space size={4} wrap>
        {value === null ? <Typography.Text type="secondary">Không có gợi ý</Typography.Text> : <strong>{value}</strong>}
        <ConfidenceTag band={band} score={score} />
        {value !== null && <ReviewHintTag band={band} />}
      </Space>
    </div>
  );
}

export function AgentReviewPanel({ result, ticketRevision, loading, error, onRetry, onDecision, decisionPending = false, decisionError, onReanalyze, reanalyzing = false, reanalyzeError, onDecided }: Props) {
  if (loading) return <Card title={title} loading />;
  if (error) {
    return <Card title={title}>
      <ErrorState error={error} onRetry={onRetry} />
    </Card>;
  }
  if (!result || (result.outcome === 'Unavailable' && result.analysisId === null)) {
    return <Card title={title}>
      <Alert type="info" showIcon
        message={onReanalyze ? 'Chưa có gợi ý AI cho ticket này.' : 'Gợi ý AI chưa được bật cho ticket này.'}
        description="Bạn vẫn phân loại và xử lý thủ công như bình thường."
        action={onReanalyze && <Button size="small" loading={reanalyzing} onClick={onReanalyze}>Phân tích bằng AI</Button>} />
      {Boolean(reanalyzeError) && <TriageActionError error={reanalyzeError} action="reanalyze" />}
    </Card>;
  }
  if (result.outcome !== 'Success') {
    return <Card title={title}>
      <Alert type="warning" showIcon message={triageOutcomeMessages[result.outcome]}
        description="Không có gợi ý cho ticket này; xử lý thủ công vẫn hoạt động bình thường."
        action={onReanalyze && <Button size="small" loading={reanalyzing} onClick={onReanalyze}>Phân tích bằng AI</Button>} />
      {Boolean(reanalyzeError) && <TriageActionError error={reanalyzeError} action="reanalyze" />}
    </Card>;
  }
  const stale = result.isStale;
  const blockReason = reviewBlockReason(ticketRevision, stale, result.requiresManualTriage, !!onDecision);
  const suggested: [string | null, ConfidenceBand | null][] = [
    [result.suggestedCategory, result.categoryConfidence],
    [result.suggestedImpact, result.impactConfidence],
    [result.suggestedUrgency, result.urgencyConfidence],
  ];
  const careful = suggested.filter(([value, band]) => value !== null && needsReview(band)).length;
  const handleDecision: DecisionHandler = async (request) => {
    if (!onDecision) return;
    await onDecision(request);
    onDecided?.();
  };
  return <Card title={title} extra={stale && <Tag color="red">Gợi ý cũ</Tag>}>
    <Space direction="vertical" style={{ width: '100%' }}>
      {result.requiresManualTriage && <Alert type="warning" showIcon message="Cần phân loại thủ công"
        description="Ticket thuộc nhóm phải do người xem xét (ví dụ sự cố bảo mật); không áp dụng gợi ý AI." />}
      {stale && <Alert type="warning" showIcon
        message="Nội dung ticket đã thay đổi sau khi AI phân tích; gợi ý có thể không còn đúng."
        action={onReanalyze && <Button size="small" loading={reanalyzing} onClick={onReanalyze}>Phân tích lại</Button>} />}
      {Boolean(reanalyzeError) && <TriageActionError error={reanalyzeError} action="reanalyze" />}
      {careful > 0 && (
        <Typography.Text type="warning" style={{ fontSize: 12 }}><ExclamationCircleOutlined /> {careful} gợi ý cần xem xét kỹ trước khi áp dụng</Typography.Text>
      )}
      <div>
        <SuggestionRow label="Danh mục" value={result.suggestedCategory ? ticketCategoryLabels[result.suggestedCategory] : null}
          band={result.categoryConfidence} score={result.categoryScore} />
        <SuggestionRow label="Mức ảnh hưởng" value={result.suggestedImpact ? impactLabels[result.suggestedImpact] : null}
          band={result.impactConfidence} score={result.impactScore} />
        <SuggestionRow label="Mức khẩn cấp" value={result.suggestedUrgency ? urgencyLabels[result.suggestedUrgency] : null}
          band={result.urgencyConfidence} score={result.urgencyScore} />
      </div>
      {result.validationErrors.length > 0 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Một số gợi ý không hợp lệ đã bị loại bỏ.
      </Typography.Text>}
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        AI chỉ gợi ý; quyết định cuối cùng thuộc về kỹ thuật viên.
      </Typography.Text>
      {blockReason && <Alert type="warning" showIcon message={blockReason} />}
      {decisionError ? <TriageActionError error={decisionError} action="decision" /> : null}
      <AnalysisDecisionCard analysis={result} ticketRevision={ticketRevision} blockReason={blockReason}
        pending={decisionPending} onDecision={handleDecision} />
    </Space>
  </Card>;
}
