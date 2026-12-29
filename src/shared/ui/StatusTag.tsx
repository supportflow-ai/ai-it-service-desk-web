import { Tooltip } from 'antd';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
const classes = { neutral: '', info: 'in', success: 'ok', warning: 'wn', danger: 'er' };

export function StatusTag({ tone, label, tooltip }: { tone: Tone; label: string; tooltip?: string }) {
  const modifier = classes[tone];
  const tag = (
    <span
      className={modifier ? `status-tag ${modifier}` : 'status-tag'}
      tabIndex={tooltip ? 0 : undefined}
    >
      {label}
    </span>
  );

  return tooltip
    ? <Tooltip title={tooltip} trigger={['hover', 'focus']}>{tag}</Tooltip>
    : tag;
}
