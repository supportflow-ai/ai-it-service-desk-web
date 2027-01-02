import { Card, Skeleton, Space, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { visibleData } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useSimilarTickets } from '../../hooks/useTicketQueries';
import { workspaceTicketPath } from '../../lib/agentQueueSearch';
import { TicketPriorityTag } from '../details/TicketPriorityTag';
import { TicketStatusTag } from '../details/TicketStatusTag';

interface TicketSimilarPanelProps {
  ticketId: string;
}

/** Shows up to 5 related tickets in the staff workspace (`GET /tickets/{id}/similar`). */
export function TicketSimilarPanel({ ticketId }: TicketSimilarPanelProps) {
  const similar = useSimilarTickets(ticketId, 5);
  const items = visibleData(similar.data, similar.error);

  return (
    <Card
      variant="outlined"
      title="Ticket tương tự"
      size="small"
      className="tk-ws-similar-card"
    >
      {similar.error && (
        <div style={{ marginBottom: items?.length ? 12 : 0 }}>
          <ErrorState error={similar.error} onRetry={() => { void similar.refetch(); }} />
        </div>
      )}

      {similar.isPending && !items && <Skeleton active paragraph={{ rows: 2 }} />}

      {!similar.isPending && items && items.length === 0 && (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Chưa có ticket tương tự.
        </Typography.Text>
      )}

      {items && items.length > 0 && (
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          {items.map((item) => (
            <div
              key={item.id}
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-base)',
                border: '1px solid var(--border-default)',
                background: 'var(--surface-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                <Link to={workspaceTicketPath(item.id)} className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                  {item.ticketNumber}
                </Link>
                <Space size={4} wrap>
                  <TicketStatusTag status={item.status} />
                  {item.priority && <TicketPriorityTag priority={item.priority} />}
                </Space>
              </div>
              <Link
                to={workspaceTicketPath(item.id)}
                style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 500, display: 'block', overflowWrap: 'anywhere' }}
              >
                {item.title}
              </Link>
            </div>
          ))}
        </Space>
      )}
    </Card>
  );
}
