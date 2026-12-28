import { Spin } from 'antd';

export function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Đang tải"
      style={{
        display: 'grid',
        justifyItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-6) var(--space-4)',
        color: 'var(--text-muted)',
        textAlign: 'center',
      }}
    >
      <span aria-hidden="true"><Spin size="small" /></span>
      <span>Đang tải</span>
    </div>
  );
}
