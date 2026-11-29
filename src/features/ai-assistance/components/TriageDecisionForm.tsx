import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Select, Space } from 'antd';
import { ticketCategoryLabels } from '@/features/tickets';
import type { TicketTriageAnalysis, TriageDecisionRequest } from '../model/ai.types';
import { levelOptions, suggestionDecisionLabels } from '../model/suggestionDecision';

interface Props {
  analysis: TicketTriageAnalysis;
  revision: number | null;
  disabled: boolean;
  pending: boolean;
  onDecision: (request: TriageDecisionRequest) => Promise<void>;
}

type DecisionValues = Pick<TriageDecisionRequest, 'impact' | 'urgency' | 'categoryId' | 'reason'>;
const categoryOptions = Object.entries(ticketCategoryLabels).map(([value, label]) => ({ value, label }));

export function TriageDecisionForm({ analysis, revision, disabled, pending, onDecision }: Props) {
  const [mode, setMode] = useState<'Override' | 'Reject' | null>(null);
  const decided = analysis.decisionStatus !== 'Pending';
  const blocked = disabled || pending || !analysis.analysisId || revision === null || !Number.isSafeInteger(revision) || revision <= 0
    || analysis.isStale || analysis.requiresManualTriage || decided;
  const incomplete = analysis.suggestedImpact === null || analysis.suggestedUrgency === null;

  const send = async (decision: TriageDecisionRequest['decision'], values: DecisionValues = {}) => {
    if (blocked || !analysis.analysisId || revision === null) return;
    try {
      await onDecision({ decision, analysisId: analysis.analysisId, expectedRevision: revision, ...values,
        ...(values.reason === undefined ? {} : { reason: values.reason.trim() }) });
      setMode(null);
    } catch { /* The workspace shows the failure and keeps the typed fields. */ }
  };

  return <Card title="Quyết định phân loại">
    <Space direction="vertical" style={{ width: '100%' }}>
      {decided && <Alert type="info" message={analysis.decisionStatus ? suggestionDecisionLabels[analysis.decisionStatus].label : 'Chưa có analysis để duyệt.'} />}
      {incomplete && !decided && <Alert type="warning" message="Chưa đủ gợi ý ảnh hưởng và khẩn cấp để chấp nhận; hãy ghi đè hoặc phân loại thủ công." />}
      {revision === null && <Alert type="warning" message="Tải lại phiếu để lấy revision hiện tại trước khi quyết định." />}
      <Space wrap>
        <Button type="primary" disabled={blocked || incomplete} loading={pending} onClick={() => { void send('Accept'); }}>Chấp nhận tất cả</Button>
        <Button disabled={blocked} onClick={() => setMode('Override')}>Ghi đè phân loại</Button>
        <Button danger disabled={blocked} onClick={() => setMode('Reject')}>Từ chối tất cả</Button>
      </Space>
      {mode && <Form<DecisionValues> layout="vertical" disabled={blocked} preserve={false}
        onFinish={(values) => { void send(mode, mode === 'Reject' ? { reason: values.reason } : values); }}>
        {mode === 'Override' && <>
          <Form.Item name="impact" label="Mức ảnh hưởng" rules={[{ required: true, message: 'Chọn mức ảnh hưởng.' }]}>
            <Select virtual={false} options={levelOptions} />
          </Form.Item>
          <Form.Item name="urgency" label="Mức khẩn cấp" rules={[{ required: true, message: 'Chọn mức khẩn cấp.' }]}>
            <Select virtual={false} options={levelOptions} />
          </Form.Item>
          <Form.Item name="categoryId" label="Danh mục thay thế">
            <Select virtual={false} options={categoryOptions} allowClear />
          </Form.Item>
        </>}
        <Form.Item name="reason" label="Lý do quyết định" rules={[{ required: true, whitespace: true, message: 'Nhập lý do quyết định.' }]}>
          <Input.TextArea rows={2} />
        </Form.Item>
        <Space>
          <Button type="primary" htmlType="submit" disabled={blocked} loading={pending}>
            {mode === 'Override' ? 'Áp dụng phân loại' : 'Xác nhận từ chối'}
          </Button>
          <Button disabled={pending} onClick={() => setMode(null)}>Hủy</Button>
        </Space>
      </Form>}
    </Space>
  </Card>;
}
