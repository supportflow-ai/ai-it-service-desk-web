import { useState } from 'react';
import { Alert, Button, Card, Input, Popconfirm, Select, Space, Typography } from 'antd';
import { TicketCategory, ticketCategoryLabels } from '@/features/tickets';
import { StatusTag } from '@/shared/ui/StatusTag';
import type { Tone } from '@/shared/ui/StatusTag';
import type { AgentTriageView, Impact, TriageDecision, TriageDecisionRequest, Urgency } from '../../model/ai.types';
import { OVERRIDE_REASON_MAX_LENGTH, acceptBlockReason, decisionStatusMeta, levelOptions, validateOverride } from '../../model/suggestionDecision';

const statusTones: Record<string, Tone> = {
  gold: 'warning',
  green: 'success',
  blue: 'info',
  red: 'danger',
};

const categoryOptions = Object.values(TicketCategory).map((value) => ({ value, label: ticketCategoryLabels[value] }));

interface Props {
  analysis: AgentTriageView;
  /** Current revision of the ticket; null blocks every decision. */
  ticketRevision: number | null;
  /** Why a decision cannot be sent right now, or null. */
  blockReason: string | null;
  pending: boolean;
  onDecision: (request: TriageDecisionRequest) => Promise<unknown>;
}

/** One decision for the whole analysis: accept, override with the agent's own values, or reject. */
export function AnalysisDecisionCard({ analysis, ticketRevision, blockReason, pending, onDecision }: Props) {
  const [overriding, setOverriding] = useState(false);
  const [category, setCategory] = useState<TicketCategory>();
  const [impact, setImpact] = useState<Impact>();
  const [urgency, setUrgency] = useState<Urgency>();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const status = decisionStatusMeta(analysis.decisionStatus);
  const decided = analysis.decisionStatus !== null && analysis.decisionStatus !== 'Pending';
  const disabled = blockReason !== null || pending || decided || analysis.analysisId === null || ticketRevision === null;
  const acceptBlocked = acceptBlockReason(analysis.suggestedImpact, analysis.suggestedUrgency);
  const acceptDisabled = disabled || acceptBlocked !== null;
  const overrideError = validateOverride(reason, !!(category || impact || urgency));

  const reset = () => { setOverriding(false); setCategory(undefined); setImpact(undefined); setUrgency(undefined); setReason(''); setTouched(false); };

  const decide = async (decision: TriageDecision) => {
    if (disabled || analysis.analysisId === null || ticketRevision === null) return;
    if (decision === 'Accept' && acceptBlocked !== null) return;
    if (decision === 'Override' && overrideError) { setTouched(true); return; }
    try {
      await onDecision({
        decision,
        expectedRevision: ticketRevision,
        analysisId: analysis.analysisId,
        ...(decision === 'Override' ? { categoryId: category, impact, urgency, reason: reason.trim() } : {}),
      });
      reset();
    } catch { /* The panel renders the error; inputs stay so the agent can retry. */ }
  };

  return <Card
    variant="outlined"
    size="small"
    className="tk-ai-decision-card"
  >
    <Space direction="vertical" className="tk-ws-stack" size={10}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Text strong>Quyết định của kỹ thuật viên</Typography.Text>
        <StatusTag tone={statusTones[status.color] ?? 'neutral'} label={status.label} />
      </Space>
      {!decided && !disabled && acceptBlocked && (
        <Alert type="info" showIcon className="tk-ws-alert" message={acceptBlocked} />
      )}
      {!decided && <Space wrap>
        <Button type="primary" disabled={acceptDisabled} loading={pending} onClick={() => { void decide('Accept'); }}>Chấp nhận</Button>
        <Button disabled={disabled} onClick={() => { setOverriding(true); setTouched(false); }}>Chọn giá trị khác</Button>
        <Popconfirm title="Từ chối gợi ý AI?" description="Không giá trị nào từ AI được áp dụng." okText="Xác nhận từ chối"
          cancelText="Không" disabled={disabled} onConfirm={() => { void decide('Reject'); }}>
          <Button danger disabled={disabled}>Từ chối</Button>
        </Popconfirm>
      </Space>}
      {overriding && !decided && <Space direction="vertical" style={{ width: '100%' }}>
        <Select aria-label="Danh mục thay thế" placeholder="Danh mục (tùy chọn)" allowClear virtual={false} disabled={disabled}
          value={category} options={categoryOptions} onChange={setCategory} style={{ width: '100%' }} />
        <Select aria-label="Mức ảnh hưởng thay thế" placeholder="Mức ảnh hưởng (tùy chọn)" allowClear virtual={false} disabled={disabled}
          value={impact} options={levelOptions} onChange={setImpact} style={{ width: '100%' }} />
        <Select aria-label="Mức khẩn cấp thay thế" placeholder="Mức khẩn cấp (tùy chọn)" allowClear virtual={false} disabled={disabled}
          value={urgency} options={levelOptions} onChange={setUrgency} style={{ width: '100%' }} />
        <Input.TextArea aria-label="Lý do điều chỉnh" placeholder="Vì sao giá trị gợi ý chưa đúng?" rows={2}
          maxLength={OVERRIDE_REASON_MAX_LENGTH} showCount disabled={disabled} value={reason} onChange={(event) => setReason(event.target.value)} />
        {touched && overrideError && <Typography.Text type="danger" style={{ fontSize: 12 }}>{overrideError}</Typography.Text>}
        <Space>
          <Button type="primary" disabled={disabled} loading={pending} onClick={() => { void decide('Override'); }}>Áp dụng</Button>
          <Button disabled={pending} onClick={reset}>Hủy</Button>
        </Space>
      </Space>}
    </Space>
  </Card>;
}
