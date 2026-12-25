import { Alert, Card, Space } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageLoader } from '@/shared/ui/PageLoader';
import { useTicket } from '../hooks/useTicketQueries';
import { workspaceTicketPath } from '../lib/agentQueueSearch';
import { readFailedUploads } from '../lib/createdTicketState';
import { isAccessLostError } from '../lib/ticketErrorMessage';
import { isTicketId } from '../validation/ticketId';
import { canOpenWorkspace } from '../model/ticketPermissions';
import { TicketHeader } from '../components/details/TicketHeader';
import { TicketMetadata } from '../components/details/TicketMetadata';
import { TicketCommandPanel } from '../components/workspace/TicketCommandPanel';
import { TicketAttachmentSection } from '../components/attachments/TicketAttachmentSection';
import { TicketTimeline } from '../components/workspace/TicketTimeline';
import { TicketCommentComposer } from '../components/workspace/TicketCommentComposer';
import { TicketErrorState } from '../components/dialogs/TicketErrorState';

const listPath = '/requester-dashboard/tickets';

export function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const failedUploads = readFailedUploads(location.state);
  const ticket = useTicket(id ?? '');
  const reload = () => { void ticket.refetch(); };
  if (!isTicketId(id)) return <TicketErrorState error={null} backPath={listPath} backLabel="Quay lại danh sách" onRetry={reload} />;
  if (ticket.isPending) return <PageLoader />;
  if (!ticket.data || isAccessLostError(ticket.error)) {
    return <TicketErrorState error={ticket.error} backPath={listPath} backLabel="Quay lại danh sách" onRetry={reload} />;
  }
  // Staff can read every ticket, but this screen is the requester's own view: anyone else's
  // ticket is worked on from the workspace, never answered as if they had asked for it.
  if (user && canOpenWorkspace(user) && ticket.data.requesterId !== user.userId) {
    return <Navigate to={workspaceTicketPath(ticket.data.id)} replace />;
  }
  return (
    <div className="tk-page tk-detail-page">
      <nav className="tk-breadcrumb" aria-label="Điều hướng yêu cầu">
        <Link to={listPath} className="tk-back-link">
          <ArrowLeftOutlined aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Link>
        <span className="tk-breadcrumb-sep" aria-hidden="true">/</span>
        <span className="mono tk-breadcrumb-id">{ticket.data.ticketNumber}</span>
      </nav>

      <Space direction="vertical" className="tk-detail-stack" size={20}>
        {ticket.error && (
          <div className="tk-detail-banner">
            <ErrorState error={ticket.error} onRetry={reload} />
          </div>
        )}

        <Card variant="outlined" className="tk-detail-header-card">
          <TicketHeader ticket={ticket.data} />
          <TicketMetadata ticket={ticket.data} />
        </Card>

        {/* The requester's own view (PRD US-021): owner commands and public data only, whoever is viewing. */}
        <div className="tk-detail-command-band">
          <TicketCommandPanel ticket={ticket.data} onReload={reload} view="requester" />
        </div>

        {failedUploads.length > 0 && (
          <Alert
            type="warning"
            showIcon
            className="tk-alert tk-detail-banner"
            closable={{ closeIcon: true, 'aria-label': 'Đóng thông báo' }}
            // Dropping the state keeps the notice from coming back on a reload.
            onClose={() => navigate(location.pathname, { replace: true, state: null })}
            message="Yêu cầu đã được gửi, nhưng chưa đính kèm được một số tệp"
            description={`${failedUploads.join(', ')}. Hãy đính kèm lại ở mục Tệp đính kèm bên dưới.`}
          />
        )}

        <div className="tk-detail-attachments-band">
          <TicketAttachmentSection key={ticket.data.id} ticketId={ticket.data.id} status={ticket.data.status} />
        </div>

        <div className="tk-detail-timeline-band">
          <TicketTimeline ticketId={ticket.data.id} view="requester" />
        </div>

        <div className="tk-detail-composer-band">
          <TicketCommentComposer key={`composer-${ticket.data.id}`} ticketId={ticket.data.id} status={ticket.data.status} view="requester" />
        </div>
      </Space>
    </div>
  );
}
