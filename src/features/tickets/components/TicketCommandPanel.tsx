import { useState } from 'react';
import { Alert, Button, Card, Popconfirm, Space, Typography } from 'antd';
import { CheckOutlined, CloseOutlined, EditOutlined, PauseCircleOutlined, PlayCircleOutlined, RollbackOutlined, StopOutlined, UserAddOutlined } from '@ant-design/icons';
import { useAuth } from '@/features/auth';
import type { PendingTicketStatus, TicketDto } from '../model/ticket.types';
import {
  canCancelTicket,
  canClaimTicket,
  canCloseTicket,
  canEditTicket,
  canPendTicket,
  canReopenTicket,
  canResolveTicket,
  canResumeTicket,
} from '../model/ticketPermissions';
import type { TicketView } from '../model/ticketPermissions';
import { useCancelTicket } from '../hooks/useCancelTicket';
import { useClaimTicket } from '../hooks/useClaimTicket';
import { useCloseTicket } from '../hooks/useCloseTicket';
import { usePendTicket } from '../hooks/usePendTicket';
import { useReopenTicket } from '../hooks/useReopenTicket';
import { useResolveTicket } from '../hooks/useResolveTicket';
import { useResumeTicket } from '../hooks/useResumeTicket';
import { useTicketStateWritePending } from '../hooks/useTicketStateWritePending';
import { describeTicketError } from '../lib/ticketErrorMessage';
import { TicketEditDialog } from './TicketEditDialog';
import { TicketPendDialog } from './TicketPendDialog';
import { TicketResolveDialog } from './TicketResolveDialog';

interface TicketCommandPanelProps {
  ticket: TicketDto;
  onReload: () => void;
  /** The requester screen offers the owner's commands only; the workspace the staff commands. */
  view: TicketView;
}

const transitionMessages = {
  400: 'Không thể chuyển trạng thái: ticket có thể đã được người khác cập nhật. Hãy tải lại để xem trạng thái mới nhất.',
  // Staff only ever see staff commands here, so a 403 means the ticket was meanwhile assigned to
  // another agent (ClaimTicketUseCase), which a reload shows.
  403: 'Không thể nhận xử lý: ticket vừa được giao cho kỹ thuật viên khác. Hãy tải lại để xem người phụ trách mới.',
};
// ResolveTicketUseCase accepts only the assigned agent, the lead of the ticket's support team or an Admin (403 otherwise).
const resolveMessages = {
  ...transitionMessages,
  403: 'Bạn không thể giải quyết ticket này: chỉ kỹ thuật viên được phân công, Trưởng nhóm phụ trách hoặc Quản trị viên mới có quyền. Hãy tải lại để xem người phụ trách hiện tại.',
};
// PendingTicketUseCase and ResumeTicketUseCase follow the same rule as resolve.
const pauseMessages = {
  ...transitionMessages,
  403: 'Bạn không thể tạm dừng hoặc tiếp tục ticket này: chỉ kỹ thuật viên được phân công, Trưởng nhóm phụ trách hoặc Quản trị viên mới có quyền. Hãy tải lại để xem người phụ trách hiện tại.',
};
const reloadableStatuses = [400, 403, 409] as const;

export function TicketCommandPanel({ ticket, onReload, view }: TicketCommandPanelProps) {
  const { user } = useAuth();
  const [resolveOpen, setResolveOpen] = useState(false);
  const [pendOpen, setPendOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const claimMutation = useClaimTicket(ticket.id);
  const resolveMutation = useResolveTicket(ticket.id);
  const pendMutation = usePendTicket(ticket.id);
  const resumeMutation = useResumeTicket(ticket.id);
  const closeMutation = useCloseTicket(ticket.id);
  const reopenMutation = useReopenTicket(ticket.id);
  const cancelMutation = useCancelTicket(ticket.id);
  const mutations = [claimMutation, resolveMutation, pendMutation, resumeMutation, closeMutation, reopenMutation, cancelMutation];

  // Also covers assignment writes from the other panel, so two state changes never overlap.
  const isPending = useTicketStateWritePending(ticket.id);
  const failed = mutations.find((mutation) => mutation.isError);
  const failureMessages = failed === resolveMutation
    ? resolveMessages
    : failed === pendMutation || failed === resumeMutation
      ? pauseMessages
      : transitionMessages;
  const failure = failed ? describeTicketError(failed.error, failureMessages, reloadableStatuses) : null;

  // Only the latest command's outcome is shown, so earlier errors are cleared first. The command
  // carries the revision on screen, so a ticket changed by someone else meanwhile is rejected (409).
  const run = (target: typeof claimMutation, onSettled?: () => void) => {
    for (const mutation of mutations) if (mutation !== target) mutation.reset();
    target.mutate(ticket.revision, onSettled ? { onSettled } : undefined);
  };
  const pend = (status: PendingTicketStatus) => {
    for (const mutation of mutations) if (mutation !== pendMutation) mutation.reset();
    // Closing on failure too keeps the error alert in the panel visible.
    pendMutation.mutate({ status, expectedRevision: ticket.revision }, { onSettled: () => setPendOpen(false) });
  };
  // Reloading shows the current ticket, so the error about the old copy no longer applies.
  const reload = () => {
    for (const mutation of mutations) mutation.reset();
    onReload();
  };

  const allowed = {
    claim: canClaimTicket(ticket, view),
    resolve: canResolveTicket(ticket, view),
    pend: canPendTicket(ticket, view),
    resume: canResumeTicket(ticket, view),
    close: canCloseTicket(user, ticket, view),
    reopen: canReopenTicket(user, ticket, view),
    cancel: canCancelTicket(user, ticket, view),
    edit: canEditTicket(user, ticket, view),
  };
  const hasAction = Object.values(allowed).some(Boolean);

  return (
    <Card
      title="Thao tác xử lý"
      data-ticket-id={ticket.id}
      style={{ borderRadius: 8, borderColor: 'var(--bd)', background: 'var(--sf)' }}
    >
      {failure && (
        <Alert
          type="error"
          showIcon
          message={failure.message}
          action={failure.reloadable ? <Button size="small" onClick={reload}>Tải lại</Button> : undefined}
          style={{ marginBottom: 12 }}
        />
      )}

      {!hasAction && (
        <Typography.Text type="secondary">
          Không có thao tác nào khả dụng với trạng thái hiện tại và vai trò của bạn.
        </Typography.Text>
      )}

      <Space wrap>
        {allowed.claim && (
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            loading={claimMutation.isPending}
            disabled={isPending}
            onClick={() => run(claimMutation)}
            style={{ borderRadius: 6 }}
          >
            Nhận xử lý
          </Button>
        )}

        {allowed.resolve && (
          <Button
            type="primary"
            icon={<CheckOutlined />}
            loading={resolveMutation.isPending}
            disabled={isPending}
            onClick={() => setResolveOpen(true)}
            style={{ borderRadius: 6, background: 'var(--ok)', borderColor: 'var(--ok)' }}
          >
            Giải quyết
          </Button>
        )}

        {allowed.pend && (
          <Button
            icon={<PauseCircleOutlined />}
            loading={pendMutation.isPending}
            disabled={isPending}
            onClick={() => setPendOpen(true)}
            style={{ borderRadius: 6 }}
          >
            Tạm dừng
          </Button>
        )}

        {allowed.resume && (
          <Button
            type="primary"
            icon={<PlayCircleOutlined />}
            loading={resumeMutation.isPending}
            disabled={isPending}
            onClick={() => run(resumeMutation)}
            style={{ borderRadius: 6 }}
          >
            Tiếp tục xử lý
          </Button>
        )}

        {allowed.close && (
          <Popconfirm
            title="Đóng yêu cầu này?"
            description="Bạn có chắc chắn muốn đóng hoàn tất yêu cầu này?"
            onConfirm={() => run(closeMutation)}
            okText="Xác nhận đóng"
            cancelText="Không"
          >
            <Button
              loading={closeMutation.isPending}
              disabled={isPending}
              icon={<CloseOutlined />}
              style={{ borderRadius: 6 }}
            >
              Đóng vé
            </Button>
          </Popconfirm>
        )}

        {allowed.reopen && (
          <Button
            loading={reopenMutation.isPending}
            disabled={isPending}
            icon={<RollbackOutlined />}
            onClick={() => run(reopenMutation)}
            style={{ borderRadius: 6 }}
          >
            Mở lại vé
          </Button>
        )}

        {allowed.edit && (
          <Button
            icon={<EditOutlined />}
            disabled={isPending}
            onClick={() => setEditOpen(true)}
            style={{ borderRadius: 6 }}
          >
            Sửa yêu cầu
          </Button>
        )}

        {allowed.cancel && (
          <Popconfirm
            title="Hủy yêu cầu này?"
            description="Yêu cầu đã hủy sẽ không được xử lý tiếp."
            onConfirm={() => run(cancelMutation)}
            okText="Xác nhận hủy"
            cancelText="Không"
          >
            <Button
              danger
              loading={cancelMutation.isPending}
              disabled={isPending}
              icon={<StopOutlined />}
              style={{ borderRadius: 6 }}
            >
              Hủy vé
            </Button>
          </Popconfirm>
        )}
      </Space>

      {/* Unmounted once the ticket can no longer be edited, e.g. after a reload shows it was taken. */}
      {allowed.edit && (
        <TicketEditDialog ticket={ticket} open={editOpen} onClose={() => setEditOpen(false)} onReload={reload} />
      )}

      <TicketResolveDialog
        open={resolveOpen}
        onClose={() => setResolveOpen(false)}
        // Closing on failure too keeps the error alert in the panel visible.
        onConfirm={() => run(resolveMutation, () => setResolveOpen(false))}
        loading={resolveMutation.isPending}
      />

      <TicketPendDialog
        open={pendOpen}
        onClose={() => setPendOpen(false)}
        onConfirm={pend}
        loading={pendMutation.isPending}
      />
    </Card>
  );
}
