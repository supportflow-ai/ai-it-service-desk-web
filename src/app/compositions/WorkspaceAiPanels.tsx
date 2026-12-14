import { lazy, Suspense } from 'react';
import { Space } from 'antd';
import { hasAnyRole, sessionStore, useAuth } from '@/features/auth';
import { articleExcerpt, publishedSectionLink } from '@/features/knowledge';
import type { RagSourceAdapter } from '@/features/ai-assistance';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { routeConfig as routes } from '../router/routeConfig';

const WorkspaceTriagePanel = lazy(() => import('@/features/ai-assistance').then((feature) => ({ default: feature.WorkspaceTriagePanel })));
const WorkspaceRagPanel = lazy(() => import('@/features/ai-assistance').then((feature) => ({ default: feature.WorkspaceRagPanel })));

/** ai-assistance does not depend on knowledge, so the App hands it the two things it needs from it. */
const ragSources: RagSourceAdapter = {
  link: (citation) => publishedSectionLink(citation.articleId, citation.section),
  excerpt: articleExcerpt,
};

interface WorkspaceAiPanelsProps {
  ticketId: string;
  /** The revision of the ticket on screen, sent with a triage decision so a ticket changed meanwhile is rejected (409). */
  ticketRevision: number;
  onTicketChanged: () => void;
}

/**
 * The AI column of the agent workspace: triage suggestions, then the RAG evidence panel. The
 * evidence is for staff only; the route already admits only them, and the panel is checked again
 * here against the same role list, so it cannot appear anywhere else this is reused. Hiding is not
 * a security boundary: whatever the panel will read, the backend must authorise.
 */
export function WorkspaceAiPanels({ ticketId, ticketRevision, onTicketChanged }: WorkspaceAiPanelsProps) {
  const { user, sessionVersion } = useAuth();
  const agentTriageEnabled = import.meta.env.VITE_ENABLE_AGENT_AI_PANEL !== 'false';
  const showEvidence = hasAnyRole(user?.roles ?? [], routes.workspaceTicket.roles);
  return (
    <ErrorBoundary compact fallbackTitle="Không hiển thị được bảng AI">
      <Suspense fallback={null}>
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <WorkspaceTriagePanel
            ticketId={ticketId}
            ticketRevision={ticketRevision}
            sessionVersion={sessionVersion}
            isCurrentSession={() => sessionStore.getSnapshot().version === sessionVersion}
            onTicketChanged={onTicketChanged}
            enabled={agentTriageEnabled}
          />
          {showEvidence && <WorkspaceRagPanel ticketId={ticketId} sources={ragSources} knowledgeSearchPath={routes.knowledge.path} />}
        </Space>
      </Suspense>
    </ErrorBoundary>
  );
}
