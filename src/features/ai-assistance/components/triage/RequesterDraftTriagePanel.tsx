import { Select, Space, Typography } from 'antd';
import { useState } from 'react';
import type { TicketCategory } from '@/features/tickets';
import type { AiClassifierProfile } from '../../model/ai.types';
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

const profileOptions: { label: string; value: AiClassifierProfile }[] = [
  { label: 'Rule', value: 'rule' },
  { label: 'ML (thử nghiệm)', value: 'ml' },
];

export function RequesterDraftTriagePanel({
  title = '',
  description = '',
  selectedCategory,
  onApplyCategory,
  enabled = true,
  sessionVersion,
}: RequesterDraftTriagePanelProps) {
  const [classifierProfile, setClassifierProfile] = useState<AiClassifierProfile>('rule');
  const { data, isLoading } = useRequesterDraftTriage({
    title, description, enabled, sessionVersion, classifierProfile,
  });

  return (
    <Space direction="vertical" size="small" style={{ width: '100%' }}>
      {enabled && (
        <Space size="small" align="center" wrap>
          <Typography.Text type="secondary">Bộ phân loại AI</Typography.Text>
          <Select
            aria-label="Bộ phân loại AI"
            size="small"
            value={classifierProfile}
            options={profileOptions}
            onChange={(value: AiClassifierProfile) => setClassifierProfile(value)}
            style={{ minWidth: 150 }}
          />
        </Space>
      )}
      <RequesterAIPanel
        result={data ?? null}
        loading={isLoading}
        selectedCategory={selectedCategory}
        onApplyCategory={onApplyCategory}
      />
    </Space>
  );
}
