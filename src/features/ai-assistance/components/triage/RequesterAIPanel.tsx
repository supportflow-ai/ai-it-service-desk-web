import { Alert, Button, Card, Empty, Space, Typography } from 'antd';
import { RobotOutlined, WarningOutlined } from '@ant-design/icons';
import type { TicketCategory } from '@/features/tickets';
import { ticketCategoryLabels } from '@/features/tickets';
import { StatusTag } from '@/shared/ui/StatusTag';
import type { RequesterTriageView } from '../../model/ai.types';
import { TriageOutcome } from '../../model/ai.types';
import { needsReview } from '../../model/triageDisplay';
import { ConfidenceTag } from './ConfidenceTag';

const { Text } = Typography;

interface Props {
  result: RequesterTriageView | null;
  loading?: boolean;
  /** True when the feature is enabled but title/description are not yet sufficient to classify. */
  awaitingInput?: boolean;
  /** A real failure (not AI-off) — must show as an error, never silently folded into
   * the "AI chưa được bật" empty state (AGENTS §13: only 501/503 mean AI is off). */
  isError?: boolean;
  selectedCategory?: string;
  onApplyCategory?: (category: TicketCategory) => void;
}

const title = <Space size={6}><RobotOutlined style={{ color: 'var(--action-primary)' }} />Gợi ý AI</Space>;
const cardClassName = 'tk-ai-draft-card';

/**
 * Requester-safe AI suggestion panel.
 * Shows ONLY category suggestion + confidence band.
 * Does NOT show: Impact, Urgency, raw scores, historical tickets, internal notes.
 *
 * Submit is NEVER disabled by AI unavailability (PRD UX-06).
 */
export function RequesterAIPanel({ result, loading, awaitingInput, isError, selectedCategory, onApplyCategory }: Props) {
  if (loading) {
    return <Card variant="outlined" className={cardClassName} size="small" title={title} loading />;
  }

  // A real error (e.g. backend rejected the request) is not "AI is off": show it as an error
  // so a genuine bug can never masquerade as the intentional disabled state.
  if (isError) {
    return (
      <Card variant="outlined" className={cardClassName} size="small" title={title}>
        <Alert
          type="error"
          showIcon
          className="tk-ai-alert"
          message="Không lấy được gợi ý AI do lỗi hệ thống. Bạn vẫn có thể gửi yêu cầu bình thường."
        />
      </Card>
    );
  }

  if (!result) {
    return (
      <Card variant="outlined" className={cardClassName} size="small" title={title}>
        <Empty
          description={awaitingInput
            ? 'Nhập tiêu đề và mô tả để AI gợi ý danh mục.'
            : 'Gợi ý AI chưa được bật. Bạn vẫn có thể gửi yêu cầu bình thường.'}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    );
  }

  // Fallback states — AI unavailable/timeout/error
  if (result.outcome !== TriageOutcome.Success) {
    return (
      <Card variant="outlined" className={cardClassName} size="small" title={title}>
        <Alert type="info" showIcon className="tk-ai-alert" message="Gợi ý AI tạm thời không khả dụng. Bạn vẫn có thể tiếp tục gửi yêu cầu." />
      </Card>
    );
  }

  return (
    <Card variant="outlined" className={cardClassName} size="small" title={title}>
      <Space direction="vertical" className="tk-ai-draft-stack" size={12}>
        {result.requiresManualTriage && (
          <Alert
            type="warning"
            showIcon
            className="tk-ai-alert"
            icon={<WarningOutlined />}
            message="Có thể là sự cố bảo mật: kỹ thuật viên sẽ phân loại thủ công."
          />
        )}

        {result.suggestedCategory && (
          <div className="tk-ai-draft-well">
            <div className="tk-ai-draft-row">
              <Text type="secondary" className="tk-ai-draft-label">Danh mục gợi ý: </Text>
              <Space size={[6, 6]} wrap>
                <StatusTag tone="info" label={ticketCategoryLabels[result.suggestedCategory]} />
                <ConfidenceTag band={result.categoryConfidence} />
              </Space>
            </div>
            {/* Requester-safe: a band, never the score (TriageViewProjections). */}
            {needsReview(result.categoryConfidence) && (
              <div className="tk-ai-draft-unsure">
                <Text type="secondary" className="tk-ai-draft-note">
                  AI chưa chắc chắn về danh mục này; kỹ thuật viên sẽ kiểm tra lại.
                </Text>
              </div>
            )}
            {onApplyCategory && (
              <div className="tk-ai-draft-action">
                {selectedCategory === result.suggestedCategory ? (
                  <StatusTag tone="success" label="Đã chọn danh mục này" />
                ) : (
                  <Button
                    size="small"
                    type="primary"
                    ghost
                    onClick={() => onApplyCategory(result.suggestedCategory!)}
                  >
                    Áp dụng danh mục này
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        <Text type="secondary" className="tk-ai-draft-note">
          Đây chỉ là gợi ý của AI. Kỹ thuật viên sẽ xem xét và chốt danh mục.
        </Text>
      </Space>
    </Card>
  );
}
