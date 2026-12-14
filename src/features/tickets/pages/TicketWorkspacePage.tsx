import type { ReactNode } from 'react';
import { Alert, Col, Row, Space } from 'antd';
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
    <div style={{ maxWidth: 1380, margin: '0 auto' }}>
      <div style={{ marginBottom: 16 }}>
        {/* Returns to the queue with the filters the agent left it with. */}
        <Link to={backPath} style={{ fontWeight: 500 }}>
          <ArrowLeftOutlined /> Quay lại hàng đợi
        </Link>
      </div>

      {ticket.error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorState error={ticket.error} onRetry={reload} />
        </div>
      )}

      {isTerminalStatus(ticket.data.status) && (
        <Alert
          type="info"
          showIcon
          message="Ticket đã kết thúc: không còn chuyển trạng thái, phân công, phản hồi công khai hay đính kèm tệp. Vẫn ghi chú nội bộ được."
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[20, 20]} align="top">
        {/* Who and what: metadata the agent needs before acting. */}
        <Col xs={24} md={8} lg={6} xl={5}>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <TicketWorkspaceSidebar ticket={ticket.data} />
            <TicketSlaSection sla={ticket.data.sla} />
            <TicketAssignmentPanel ticket={ticket.data} onReload={reload} />
          </Space>
        </Col>

        {/* The ticket itself, then actions, then the conversation. */}
        <Col xs={24} md={16} lg={18} xl={13}>
          <Space direction="vertical" style={{ width: '100%' }} size={16}>
            <TicketWorkspaceHeader ticket={ticket.data} />
            <TicketCommandPanel ticket={ticket.data} onReload={reload} view="workspace" />
            <TicketTimeline ticketId={ticket.data.id} view="workspace" />
            <TicketCommentComposer key={`composer-${ticket.data.id}`} ticketId={ticket.data.id} status={ticket.data.status} view="workspace" />
            <TicketAttachmentSection key={ticket.data.id} ticketId={ticket.data.id} status={ticket.data.status} />
          </Space>
        </Col>

        {aiPanel && (
          <Col xs={24} xl={6}>
            {aiPanel({ ticket: ticket.data, reload })}
          </Col>
        )}
      </Row>
    </div>
  );
}
