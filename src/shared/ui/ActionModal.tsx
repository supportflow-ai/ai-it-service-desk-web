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
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: onConfirm ? 0 : 16 }}>
      <Button onClick={onClose} disabled={!onConfirm && loading}>Hủy</Button>
      <Button type="primary" htmlType={onConfirm ? 'button' : 'submit'} icon={icon}
        loading={loading} onClick={onConfirm} style={{ borderRadius: 6 }}>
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
    <Modal title={title} open={open} width={width} onCancel={onClose} destroyOnHidden={!confirm}
      footer={confirm ? <DialogActions onClose={onClose} {...confirm} /> : null}>
      {children}
    </Modal>
  );
}

export function DialogError({ message, onReload }: { message: string; onReload?: () => void }) {
  return (
    <Alert type="error" showIcon message={message} style={{ marginBottom: 16 }}
      action={onReload ? <Button size="small" onClick={onReload}>Tải lại</Button> : undefined} />
  );
}
