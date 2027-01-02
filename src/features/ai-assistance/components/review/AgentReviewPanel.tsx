import { Alert, Button, Card, Space, Typography } from 'antd';
import { ExclamationCircleOutlined, RobotOutlined } from '@ant-design/icons';
import { ticketCategoryLabels } from '@/features/tickets';
import { ErrorState } from '@/shared/ui/ErrorState';
import { StatusTag } from '@/shared/ui/StatusTag';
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

const title = <Space size={6}><RobotOutlined style={{ color: 'var(--action-primary)' }} />Gợi ý AI</Space>;
const cardClassName = 'tk-ai-review-card';

function SuggestionRow({ label, value, band, score }: {
  label: string; value: string | null; band: ConfidenceBand | null; score: number | null;
}) {
  return (
    <div className="tk-ai-suggestion-row">
      <Typography.Text type="secondary" className="tk-ai-suggestion-label">{label}</Typography.Text>
      <Space size={[6, 4]} wrap className="tk-ai-suggestion-value">
        {value === null ? <Typography.Text type="secondary">Không có gợi ý</Typography.Text> : <strong>{value}</strong>}
        <ConfidenceTag band={band} score={score} />
        {value !== null && <ReviewHintTag band={band} />}
      </Space>
    </div>
  );
}

export function AgentReviewPanel({ result, ticketRevision, loading, error, onRetry, onDecision, decisionPending = false, decisionError, onReanalyze, reanalyzing = false, reanalyzeError, onDecided }: Props) {
  if (loading) return <Card variant="outlined" className={cardClassName} title={title} loading />;
  if (error) {
    return <Card variant="outlined" className={cardClassName} title={title}>
      <ErrorState error={error} onRetry={onRetry} />
    </Card>;
  }
  if (!result || (result.outcome === 'Unavailable' && result.analysisId === null)) {
    return <Card variant="outlined" className={cardClassName} title={title}>
      <Alert type="info" showIcon className="tk-ws-alert"
        message={onReanalyze ? 'Chưa có gợi ý AI cho ticket này.' : 'Gợi ý AI chưa được bật cho ticket này.'}
        description="Bạn vẫn phân loại và xử lý thủ công như bình thường."
        action={onReanalyze && <Button size="small" loading={reanalyzing} onClick={onReanalyze}>Phân tích bằng AI</Button>} />
      {Boolean(reanalyzeError) && <TriageActionError error={reanalyzeError} action="reanalyze" />}
    </Card>;
  }
  if (result.outcome !== 'Success') {
    return <Card variant="outlined" className={cardClassName} title={title}>
      <Alert type="warning" showIcon className="tk-ws-alert" message={triageOutcomeMessages[result.outcome]}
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
  return <Card variant="outlined" className={cardClassName} title={title} extra={stale && <StatusTag tone="danger" label="Gợi ý cũ" />}>
    <Space direction="vertical" className="tk-ws-stack" size={12}>
      {result.requiresManualTriage && <Alert type="warning" showIcon className="tk-ws-alert" message="Cần phân loại thủ công"
        description="Ticket thuộc nhóm phải do người xem xét (ví dụ sự cố bảo mật); không áp dụng gợi ý AI." />}
      {stale && <Alert type="warning" showIcon className="tk-ws-alert"
        message="Nội dung ticket đã thay đổi sau khi AI phân tích; gợi ý có thể không còn đúng."
        action={onReanalyze && <Button size="small" loading={reanalyzing} onClick={onReanalyze}>Phân tích lại</Button>} />}
      {Boolean(reanalyzeError) && <TriageActionError error={reanalyzeError} action="reanalyze" />}
      {careful > 0 && (
        <Typography.Text type="warning" className="tk-ai-note">
          <ExclamationCircleOutlined aria-hidden="true" /> {careful} gợi ý cần xem xét kỹ trước khi áp dụng
        </Typography.Text>
      )}
      <div className="tk-ai-suggestion-list">
        <SuggestionRow label="Danh mục" value={result.suggestedCategory ? ticketCategoryLabels[result.suggestedCategory] : null}
          band={result.categoryConfidence} score={result.categoryScore} />
        <SuggestionRow label="Mức ảnh hưởng" value={result.suggestedImpact ? impactLabels[result.suggestedImpact] : null}
          band={result.impactConfidence} score={result.impactScore} />
        <SuggestionRow label="Mức khẩn cấp" value={result.suggestedUrgency ? urgencyLabels[result.suggestedUrgency] : null}
          band={result.urgencyConfidence} score={result.urgencyScore} />
      </div>
      {result.validationErrors.length > 0 && <Typography.Text type="secondary" className="tk-ai-note">
        Một số gợi ý không hợp lệ đã bị loại bỏ.
      </Typography.Text>}
      <Typography.Text type="secondary" className="tk-ai-note">
        AI chỉ gợi ý; quyết định cuối cùng thuộc về kỹ thuật viên.
      </Typography.Text>
      {blockReason && <Alert type="warning" showIcon className="tk-ws-alert" message={blockReason} />}
      {decisionError ? <TriageActionError error={decisionError} action="decision" /> : null}
      <AnalysisDecisionCard analysis={result} ticketRevision={ticketRevision} blockReason={blockReason}
        pending={decisionPending} onDecision={handleDecision} />
    </Space>
  </Card>;
}
