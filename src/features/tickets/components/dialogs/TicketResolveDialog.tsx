import { ActionModal } from '@/shared/ui/ActionModal';

export function TicketResolveDialog({
  open,
  onClose,
  onConfirm,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
}) {
  return (
    <ActionModal
      title="Giải quyết ticket"
      open={open}
      onClose={onClose}
      confirm={{ label: 'Xác nhận giải quyết', loading, onConfirm }}
    >
      <p>Bạn đã xử lý xong sự cố này và muốn chuyển ticket sang trạng thái <b>Đã giải quyết</b>?</p>
    </ActionModal>
  );
}
