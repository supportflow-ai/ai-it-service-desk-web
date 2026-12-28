import { Alert, Button, Modal } from 'antd';
import type { ReactNode } from 'react';

interface Actions {
  onClose: () => void;
  label: string;
  loading?: boolean;
  onConfirm?: () => void;
  icon?: ReactNode;
}

export function DialogActions({ onClose, label, loading, onConfirm, icon }: Actions) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
        gap: 'var(--space-2)',
        marginBlockStart: onConfirm ? 0 : 'var(--space-4)',
      }}
    >
      <Button onClick={onClose} disabled={!onConfirm && loading}>Hủy</Button>
      <Button
        type="primary"
        htmlType={onConfirm ? 'button' : 'submit'}
        icon={icon}
        aria-label={label}
        aria-busy={loading}
        loading={loading}
        onClick={onConfirm}
      >
        {label}
      </Button>
    </div>
  );
}

interface ModalProps {
  title: ReactNode;
  open: boolean;
  onClose: () => void;
  width?: number;
  children: ReactNode;
  confirm?: { label: string; loading?: boolean; onConfirm: () => void };
}

export function ActionModal({ title, open, onClose, width, children, confirm }: ModalProps) {
  return (
    <Modal
      title={title}
      open={open}
      width={width}
      onCancel={onClose}
      destroyOnHidden={!confirm}
      footer={confirm ? <DialogActions onClose={onClose} {...confirm} /> : null}
      styles={{
        content: { padding: 'clamp(var(--space-4), 4vw, var(--space-6))' },
        header: {
          marginBlockEnd: 'var(--space-3)',
          paddingInlineEnd: 'var(--space-8)',
          overflowWrap: 'anywhere',
        },
        footer: { marginBlockStart: 'var(--space-4)' },
      }}
    >
      {children}
    </Modal>
  );
}

export function DialogError({ message, onReload }: { message: string; onReload?: () => void }) {
  return (
    <Alert type="error" showIcon message={message} style={{ marginBlockEnd: 'var(--space-4)', overflowWrap: 'anywhere' }}
      action={onReload ? <Button size="small" onClick={onReload}>Tải lại</Button> : undefined} />
  );
}
