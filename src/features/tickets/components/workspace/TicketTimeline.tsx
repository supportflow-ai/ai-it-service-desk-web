import { Card, Empty, Skeleton, Space } from 'antd';
import { useAuth } from '@/features/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useTicketTimeline } from '../../hooks/useTicketQueries';
import { isAccessLostError } from '../../lib/ticketErrorMessage';
import { canSeeInternalNotes } from '../../model/ticketPermissions';
import type { TicketView } from '../../model/ticketPermissions';
import { timelineAuthorLabel, timelineRoleLabel, visibleTimelineItems } from '../../model/timeline';

interface TicketTimelineProps {
  ticketId: string;
  /** The requester screen shows only public entries, whoever is viewing. */
  view: TicketView;
}

function formatDate(isoString: string) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${date.toLocaleDateString('vi-VN')}`;
}

export function TicketTimeline({ ticketId, view }: TicketTimelineProps) {
  const { user } = useAuth();
  const timeline = useTicketTimeline(ticketId);
  const items = timeline.data && !isAccessLostError(timeline.error)
    ? visibleTimelineItems(timeline.data, canSeeInternalNotes(user, view))
    : [];

  return (
    <Card
      variant="outlined"
      title="Hoạt động & Trao đổi"
      style={{
        borderRadius: 'var(--radius-lg)',
        borderColor: 'var(--border-default)',
        background: 'var(--surface-raised)',
        boxShadow: 'var(--shadow-raised)',
      }}
    >
      {timeline.error && (
        <div style={{ marginBottom: 12 }}>
          <ErrorState error={timeline.error} onRetry={() => { void timeline.refetch(); }} />
        </div>
      )}

      {timeline.isPending && <Skeleton active paragraph={{ rows: 3 }} />}

      {!timeline.isPending && !timeline.error && items.length === 0 && (
        <Empty
          description="Chưa có trao đổi nào cho ticket này."
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      )}

      {items.length > 0 && (
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          {items.map((item) => {
            const author = timelineAuthorLabel(item, user?.userId);
            const role = timelineRoleLabel(item.authorRole);
            const byline = author === role ? author : `${author} · ${role}`;
            if (item.isInternal) {
              return (
                <div className="msg-card note" key={item.id} data-testid="timeline-internal-note">
                  <header>
                    <span style={{ fontWeight: 600, color: 'var(--status-warning-text)' }}>
                      Ghi chú nội bộ · {byline}
                    </span>
                    <span className="meta">{formatDate(item.createdAt)}</span>
                  </header>
                  <div style={{ fontSize: 13, color: 'var(--text-primary)', marginTop: 4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {item.content}
                  </div>
                </div>
              );
            }

            return (
              <div className="msg-card" key={item.id}>
                <header>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{byline}</span>
                  <span className="meta">{formatDate(item.createdAt)}</span>
                </header>
                <div style={{ fontSize: 13, color: 'var(--text-primary)', marginTop: 4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                  {item.content}
                </div>
              </div>
            );
          })}
        </Space>
      )}
    </Card>
  );
}
