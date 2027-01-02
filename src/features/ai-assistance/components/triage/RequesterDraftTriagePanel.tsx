import type { TicketCategory } from '@/features/tickets';
import { useRequesterDraftTriage } from '../../hooks/useRequesterDraftTriage';
import { RequesterAIPanel } from './RequesterAIPanel';

interface RequesterDraftTriagePanelProps {
  title?: string;
  description?: string;
  selectedCategory?: string;
  onApplyCategory?: (category: TicketCategory) => void;
  enabled?: boolean;
  sessionVersion?: number;
}

export function RequesterDraftTriagePanel({
  title = '',
  description = '',
  selectedCategory,
  onApplyCategory,
  enabled = true,
  sessionVersion,
}: RequesterDraftTriagePanelProps) {
  const { data, isLoading, isError, awaitingInput } = useRequesterDraftTriage({ title, description, enabled, sessionVersion });

  return (
    <RequesterAIPanel
      result={data ?? null}
      loading={isLoading}
      isError={isError}
      awaitingInput={awaitingInput}
      selectedCategory={selectedCategory}
      onApplyCategory={onApplyCategory}
    />
  );
}
