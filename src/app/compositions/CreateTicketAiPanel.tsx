import { lazy, Suspense } from 'react';
import { useAuth } from '@/features/auth';
import type { TicketCategory } from '@/features/tickets';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';

const RequesterDraftTriagePanel = lazy(() =>
  import('@/features/ai-assistance').then((feature) => ({ default: feature.RequesterDraftTriagePanel })),
);

interface CreateTicketAiPanelProps {
  title?: string;
  description?: string;
  selectedCategory?: string;
  onApplyCategory: (category: TicketCategory) => void;
}

export function CreateTicketAiPanel({
  title,
  description,
  selectedCategory,
  onApplyCategory,
}: CreateTicketAiPanelProps) {
  const { sessionVersion } = useAuth();
  const requesterAiEnabled = import.meta.env.VITE_ENABLE_REQUESTER_AI_PANEL !== 'false';
  return (
    <ErrorBoundary compact fallbackTitle="Không hiển thị được gợi ý AI">
      <Suspense fallback={null}>
        <RequesterDraftTriagePanel
          key={sessionVersion}
          sessionVersion={sessionVersion}
          title={title}
          description={description}
          selectedCategory={selectedCategory}
          onApplyCategory={onApplyCategory}
          enabled={requesterAiEnabled}
        />
      </Suspense>
    </ErrorBoundary>
  );
}
