import { Tag, Tooltip } from 'antd';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
const classes = { neutral: '', info: 'in', success: 'ok', warning: 'wn', danger: 'er' };
const colors = { neutral: 'default', info: 'blue', success: 'green', warning: 'orange', danger: 'red' };

export function StatusTag({ tone, label, tooltip }: { tone: Tone; label: string; tooltip?: string }) {
  if (tooltip) {
    return (
      <Tooltip title={tooltip}>
        <Tag color={colors[tone]} style={{ margin: 0 }} tabIndex={0}>{label}</Tag>
      </Tooltip>
    );
  }
  return <span className={`status-tag ${classes[tone]}`} style={{ verticalAlign: 'middle' }}>{label}</span>;
}
