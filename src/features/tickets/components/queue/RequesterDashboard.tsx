import type { ReactNode } from 'react';
import { Button, Card, Col, Empty, Row, Skeleton, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useTickets } from '../../hooks/useTicketQueries';
import { isAccessLostError } from '../../lib/ticketErrorMessage';
import { TicketStatusTag } from '../details/TicketStatusTag';
import { TicketStatus } from '../../model/ticket.types';
import type { TicketDto } from '../../model/ticket.types';
import { isTerminalStatus } from '../../model/ticketStatus';

const { Title, Text } = Typography;

// The largest page GET /tickets/me accepts: the counts cover at most this many recent tickets.
const COUNTED_TICKETS = 100;
const RECENT_TICKETS = 5;

/**
 * Three disjoint groups. "Waiting for you" (PendingUser) is not one of them: the backend has no
 * request-information step yet, so such a ticket never exists and the card would always read 0.
 */
function countByStatus(tickets: readonly TicketDto[]) {
  const resolved = (t: TicketDto) => t.status === TicketStatus.Resolved || t.status === TicketStatus.Closed;
  return {
    waiting: tickets.filter((t) => t.status === TicketStatus.Submitted).length,
    inProgress: tickets.filter((t) => t.status !== TicketStatus.Submitted && !isTerminalStatus(t.status) && !resolved(t)).length,
    resolved: tickets.filter(resolved).length,
  };
}

function StatCard({
  value,
  label,
  tone,
}: {
  value: number;
  label: string;
  tone: 'waiting' | 'progress' | 'resolved';
}) {
  return (
    <Card variant="outlined" className={`tk-stat-card tk-stat-card--${tone}`}>
      <div className="tk-stat-value">{value}</div>
      <div className="tk-stat-label">{label}</div>
    </Card>
  );
}

interface RequesterDashboardProps {
  /** The knowledge base card, hosted here without this feature depending on knowledge. */
  knowledgePanel: ReactNode;
}

/** Only the signed-in account's own tickets are shown; nothing is filled in while they load or fail. */
export function RequesterDashboard({ knowledgePanel }: RequesterDashboardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const ticketsQuery = useTickets(1, COUNTED_TICKETS);

  const now = new Date();
  const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dateFormatted = `${daysOfWeek[now.getDay()]}, ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  // 401/403/404 on a refetch means cached tickets and summary counts must not stay visible.
  const ticketData = isAccessLostError(ticketsQuery.error) ? undefined : ticketsQuery.data;
  const tickets = ticketData?.items ?? [];
  const totalCount = ticketData?.totalCount ?? 0;
  const counts = countByStatus(tickets);
  const recent = tickets.slice(0, RECENT_TICKETS);

  return (
    <div className="tk-page tk-dashboard">
      {/* Top Header */}
      <div className="tk-page-header tk-dashboard-hero">
        <div className="tk-page-header-copy">
          <span className="tk-page-kicker" aria-hidden="true" />
          <Title level={2} className="tk-page-title tk-dashboard-greeting">
            Xin chào, {user?.fullName ?? user?.email ?? 'Bạn'}
          </Title>
          <Text className="tk-dashboard-date">
            {dateFormatted}
          </Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="large"
          onClick={() => navigate('/tickets/new')}
          className="tk-dashboard-cta"
        >
          Tạo yêu cầu
        </Button>
      </div>

      {ticketsQuery.error && (
        <div className="tk-section-gap">
          <ErrorState error={ticketsQuery.error} onRetry={() => { void ticketsQuery.refetch(); }} />
        </div>
      )}

      {/* Stats Cards */}
      {ticketsQuery.isPending ? (
        <Skeleton active paragraph={{ rows: 2 }} className="tk-dashboard-stats" />
      ) : ticketData && (
        <div className="tk-dashboard-stats">
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}><StatCard value={counts.waiting} label="Chờ tiếp nhận" tone="waiting" /></Col>
            <Col xs={24} sm={8}><StatCard value={counts.inProgress} label="Đang được xử lý" tone="progress" /></Col>
            <Col xs={24} sm={8}><StatCard value={counts.resolved} label="Đã giải quyết gần đây" tone="resolved" /></Col>
          </Row>
          {totalCount > tickets.length && (
            <Text type="secondary" className="tk-dashboard-note">
              Tính trên {tickets.length} yêu cầu gần nhất trong tổng số {totalCount}.
            </Text>
          )}
        </div>
      )}

      {/* 2 Columns: Recent Tickets & Knowledge Base */}
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={15}>
          <div className="tk-section-head">
            <Title level={4} className="tk-section-title">
              Yêu cầu gần đây
            </Title>
            <Button type="link" onClick={() => navigate('/requester-dashboard/tickets')} className="tk-section-link">
              Xem tất cả
            </Button>
          </div>

          <Card
            variant="outlined"
            styles={{ body: { padding: recent.length > 0 ? 0 : undefined } }}
            className="tk-sheet-card tk-sheet-card--table"
          >
            {ticketsQuery.isPending && <Skeleton active paragraph={{ rows: 4 }} />}

            {ticketData && recent.length === 0 && (
              <Empty description="Bạn chưa có yêu cầu nào." image={Empty.PRESENTED_IMAGE_SIMPLE}>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/tickets/new')}>
                  Tạo yêu cầu đầu tiên
                </Button>
              </Empty>
            )}

            {recent.length > 0 && (
              <div className="tk-recent-scroll">
                <table className="tk-recent-table">
                  <thead>
                    <tr>
                      <th className="tk-recent-th-nowrap">Mã</th>
                      <th>Tiêu đề</th>
                      <th className="tk-recent-th-nowrap">Trạng thái</th>
                      <th className="tk-recent-th-right">Tạo lúc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => navigate(`/requester-dashboard/tickets/${t.id}`)}
                        className="tk-recent-row"
                      >
                        <td className="tk-recent-td-nowrap mono">
                          {/* The row also opens on click; this link is what keyboard and screen-reader users reach. */}
                          <Link
                            to={`/requester-dashboard/tickets/${t.id}`}
                            className="tk-ticket-link"
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`Mở ticket ${t.ticketNumber}`}
                          >
                            {t.ticketNumber}
                          </Link>
                        </td>
                        <td className="tk-recent-td-title">
                          {t.title}
                        </td>
                        <td className="tk-status-cell tk-recent-td-nowrap">
                          <TicketStatusTag status={t.status} />
                        </td>
                        <td className="tk-recent-td-date tk-tabular">
                          {new Date(t.createdAt).toLocaleDateString('vi-VN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </Col>

        {/* Right Column: Knowledge Base */}
        <Col xs={24} lg={9}>
          <div className="tk-section-head">
            <Title level={4} className="tk-section-title">
              Kho tri thức
            </Title>
          </div>

          {knowledgePanel}
        </Col>
      </Row>
    </div>
  );
}
