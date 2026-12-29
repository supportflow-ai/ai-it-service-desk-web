import type { ReactNode } from 'react';
import { Alert, Space } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageLoader } from '@/shared/ui/PageLoader';
import { useTicket } from '../hooks/useTicketQueries';
import { queueReturnPath } from '../lib/agentQueueSearch';
import { isAccessLostError } from '../lib/ticketErrorMessage';
import { isTicketId } from '../validation/ticketId';
import { isTerminalStatus } from '../model/ticketStatus';
import type { TicketDto } from '../model/ticket.types';
import { TicketWorkspaceHeader } from '../components/workspace/TicketWorkspaceHeader';
import { TicketWorkspaceSidebar } from '../components/workspace/TicketWorkspaceSidebar';
import { TicketSlaSection } from '../components/sla/TicketSlaSection';
import { TicketErrorState } from '../components/dialogs/TicketErrorState';
import { TicketAssignmentPanel } from '../components/assignment/TicketAssignmentPanel';
import { TicketTimeline } from '../components/workspace/TicketTimeline';
import { TicketCommentComposer } from '../components/workspace/TicketCommentComposer';
import { TicketCommandPanel } from '../components/workspace/TicketCommandPanel';
import { TicketSimilarPanel } from '../components/workspace/TicketSimilarPanel';
import { TicketAttachmentSection } from '../components/attachments/TicketAttachmentSection';

interface TicketWorkspacePageProps {
  /** Composed by the App: tickets must not depend on ai-assistance, so the AI panel is injected. */
  aiPanel?: (context: { ticket: TicketDto; reload: () => void }) => ReactNode;
}

export function TicketWorkspacePage({ aiPanel }: TicketWorkspacePageProps = {}) {
  const { id } = useParams();
  const location = useLocation();
  const ticket = useTicket(id ?? '');
  const backPath = queueReturnPath(location.state);
  const reload = () => { void ticket.refetch(); };

  if (!isTicketId(id)) return <TicketErrorState error={null} backPath={backPath} backLabel="Quay lại hàng đợi" onRetry={reload} />;
  if (ticket.isPending) return <PageLoader />;
  if (!ticket.data || isAccessLostError(ticket.error)) {
    return <TicketErrorState error={ticket.error} backPath={backPath} backLabel="Quay lại hàng đợi" onRetry={reload} />;
  }

  return (
    <div className="tk-workspace">
      <nav className="tk-ws-breadcrumb" aria-label="Điều hướng ticket">
        {/* Returns to the queue with the filters the agent left it with. */}
        <Link to={backPath} className="tk-ws-back-link">
          <ArrowLeftOutlined aria-hidden="true" />
          <span>Quay lại hàng đợi</span>
        </Link>
        <span className="tk-ws-breadcrumb-sep" aria-hidden="true">/</span>
        <span className="mono tk-ws-breadcrumb-id">{ticket.data.ticketNumber}</span>
      </nav>

      {ticket.error && (
        <div className="tk-ws-banner">
          <ErrorState error={ticket.error} onRetry={reload} />
        </div>
      )}

      {isTerminalStatus(ticket.data.status) && (
        <Alert
          type="info"
          showIcon
          className="tk-ws-banner tk-ws-alert"
          message="Ticket đã kết thúc: không còn chuyển trạng thái, phân công, phản hồi công khai hay đính kèm tệp. Vẫn ghi chú nội bộ được."
        />
      )}

      <TicketWorkspaceHeader ticket={ticket.data} />

      <div className="tk-ws-grid">
        {/* Main working column: actions, conversation, composer, attachments. */}
        <div className="tk-ws-main">
          <Space direction="vertical" className="tk-ws-stack" size={20}>
            <div className="tk-ws-command-band">
              <TicketCommandPanel ticket={ticket.data} onReload={reload} view="workspace" />
            </div>
            <div className="tk-ws-timeline-band">
              <TicketTimeline ticketId={ticket.data.id} view="workspace" />
            </div>
            <div className="tk-ws-composer-band">
              <TicketCommentComposer key={`composer-${ticket.data.id}`} ticketId={ticket.data.id} status={ticket.data.status} view="workspace" />
            </div>
            <div className="tk-ws-attachments-band">
              <TicketAttachmentSection key={ticket.data.id} ticketId={ticket.data.id} status={ticket.data.status} />
            </div>
          </Space>
        </div>

        {/* Context and AI copilot rail: generous width so alerts and citations stay readable. */}
        <aside className="tk-ws-rail" aria-label="Ngữ cảnh ticket và gợi ý AI">
          <Space direction="vertical" className="tk-ws-stack" size={20}>
            {aiPanel && (
              <div className="tk-ws-ai-slot">
                {aiPanel({ ticket: ticket.data, reload })}
              </div>
            )}
            <TicketWorkspaceSidebar ticket={ticket.data} onReload={reload} />
            <TicketSlaSection sla={ticket.data.sla} />
            <TicketAssignmentPanel ticket={ticket.data} onReload={reload} />
            <TicketSimilarPanel ticketId={ticket.data.id} />
          </Space>
        </aside>
      </div>
    </div>
  );
}
