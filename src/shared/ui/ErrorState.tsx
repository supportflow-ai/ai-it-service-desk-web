import { Alert, Button } from 'antd';
import { normalizeError } from '../api/httpError';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const normalized = normalizeError(error);
  if (normalized.kind === 'canceled') return null;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 'var(--space-2)',
      }}
    >
      <Alert
        type="error"
        showIcon
        message={normalized.message}
        style={{ alignSelf: 'stretch', overflowWrap: 'anywhere' }}
      />
      {onRetry && <Button onClick={onRetry}>Thử lại</Button>}
    </div>
  );
}
