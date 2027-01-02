import { formatSlaDuration, slaRemainingText, formatSlaDateTime } from '../../lib/formatSlaDateTime';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Card, Popover, Skeleton, Space, Typography } from 'antd';
import { visibleData } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useSlaPolicies } from '../../hooks/useTicketQueries';
import type { SlaClockDto, SlaSummaryDto } from '../../model/ticket.types';
import { isOpenSlaClock, slaClockStateLabel } from '../../model/sla';
import { ticketPriorityLabels } from '../../model/ticketPriority';
import { SlaStatusBadge } from './SlaStatusBadge';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="tk-sla-row">
      <span className="tk-sla-row-label">{label}</span>
      <span className="tk-sla-row-value">{children}</span>
    </div>
  );
}

function SlaClock({ title, clock }: { title: string; clock?: SlaClockDto }) {
  // A clock the backend does not send, or sends without a target, does not apply to this ticket.
  if (!clock || clock.targetMinutes === null) {
    return (
      <section aria-label={title} className="tk-sla-clock">
        <strong className="tk-sla-clock-title">{title}</strong>
        <Typography.Text type="secondary" className="tk-sla-clock-empty">Không áp dụng</Typography.Text>
      </section>
    );
  }
  const remaining = isOpenSlaClock(clock) ? slaRemainingText(clock) : null;
  return (
    <section
      aria-label={title}
      className={clock.isBreached ? 'tk-sla-clock tk-sla-clock--breached' : 'tk-sla-clock'}
    >
      <strong className="tk-sla-clock-title">{title}</strong>
      <Typography.Text
        type={clock.isBreached ? 'danger' : 'secondary'}
        className="tk-sla-clock-state"
      >
        {slaClockStateLabel(clock)}
      </Typography.Text>
      <div className="tk-sla-rows">
        <Row label="Mục tiêu">{formatSlaDuration(clock.targetMinutes)}</Row>
        {clock.elapsedMinutes !== null && <Row label="Đã dùng">{formatSlaDuration(clock.elapsedMinutes)}</Row>}
        {clock.deadline !== null && <Row label="Hạn">{formatSlaDateTime(clock.deadline)}</Row>}
        {remaining !== null && <Row label="Còn lại">{remaining}</Row>}
      </div>
    </section>
  );
}

function SlaPoliciesContent({ open }: { open: boolean }) {
  const policies = useSlaPolicies(open);
  const items = visibleData(policies.data, policies.error);

  if (policies.error) return <ErrorState error={policies.error} onRetry={() => { void policies.refetch(); }} />;
  if (policies.isPending || !items) return <Skeleton active paragraph={{ rows: 3 }} style={{ width: 260 }} />;
  if (items.length === 0) return <Typography.Text type="secondary">Chưa có chính sách SLA.</Typography.Text>;

  return (
    <div style={{ minWidth: 260 }}>
      {items.map((policy) => (
        <div key={policy.priority} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingBlock: 4, borderBottom: '1px solid var(--border-default)' }}>
          <strong>{ticketPriorityLabels[policy.priority]}</strong>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Phản hồi {formatSlaDuration(policy.firstResponseMinutes)} · Giải quyết {formatSlaDuration(policy.resolutionMinutes)}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * The SLA of one ticket, rendered from the backend evaluation. It has three edge states of its own:
 * no data (backend sent none), not applicable, and an applicable SLA with its two clocks.
 */
export function TicketSlaSection({ sla }: { sla: SlaSummaryDto | null | undefined }) {
  const [policyOpen, setPolicyOpen] = useState(false);
  let body: ReactNode;
  if (!sla) {
    body = <Typography.Text type="secondary">Backend chưa trả thông tin SLA cho ticket này.</Typography.Text>;
  } else if (!sla.isApplicable) {
    body = <Typography.Text type="secondary">Ticket này không thuộc cam kết SLA.</Typography.Text>;
  } else {
    body = (
      <>
        <div className="tk-sla-grid">
          <SlaClock title="Phản hồi đầu tiên" clock={sla.firstResponse} />
          <SlaClock title="Giải quyết" clock={sla.resolution} />
        </div>
        <Typography.Text type="secondary" className="tk-sla-evaluated">
          Đánh giá lúc {formatSlaDateTime(sla.evaluatedAt)}. Mở lại ticket để cập nhật.
        </Typography.Text>
      </>
    );
  }
  return (
    <Card
      variant="outlined"
      title="SLA"
      extra={(
        <Space size={6}>
          <Popover
            title="Chính sách SLA (P1–P4)"
            trigger="click"
            open={policyOpen}
            onOpenChange={setPolicyOpen}
            content={<SlaPoliciesContent open={policyOpen} />}
          >
            <Button size="small" type="link" style={{ paddingInline: 0 }}>
              Chính sách SLA
            </Button>
          </Popover>
          <SlaStatusBadge sla={sla} />
        </Space>
      )}
      size="small"
      className="tk-ws-sla-card"
    >
      {body}
    </Card>
  );
}
