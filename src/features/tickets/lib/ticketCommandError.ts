import type { TicketCommand } from '../model/ticketCommands';
import { describeTicketError } from './ticketErrorMessage';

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

export function describeCommandError(command: TicketCommand, error: unknown) {
  const messages = command === 'resolve' ? resolveMessages
    : command === 'pend' || command === 'resume' ? pauseMessages : transitionMessages;
  return describeTicketError(error, messages, reloadableStatuses);
}
