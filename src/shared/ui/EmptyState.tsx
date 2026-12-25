import { Empty } from 'antd';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ description = 'Chưa có dữ liệu', action }: EmptyStateProps) {
  return (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={<span role="status">{description}</span>}
      style={{ margin: 0, padding: 'var(--space-6) var(--space-4)', overflowWrap: 'anywhere' }}
    >
      {action}
    </Empty>
  );
}
