import { useState } from 'react';
import { visibleData } from '@/shared/api/httpError';
import { TicketAssignmentView } from './TicketAssignmentView';
import { useAuth } from '@/features/auth';
import type { TicketDto } from '../../model/ticket.types';
import { agentName, assignmentLabel } from '../../model/queue/assignment';
import { canAssignTicket, canSelfAssignTicket, canTransferTicketTeam, canUnassignTicket } from '../../model/ticketPermissions';
import { useSupportTeamLabel } from '@/features/support-teams';
import { useAgentDirectory, useStaffDirectory } from '@/features/users';
import { useAssignTicket, useUnassignTicket } from '../../hooks/useTicketAssignment';
import { useTicketStateWritePending } from '../../hooks/useTicketWrite';
import { describeTicketError } from '../../lib/ticketErrorMessage';
import { TicketTransferDialog } from './TicketTransferDialog';

interface TicketAssignmentPanelProps {
  ticket: TicketDto;
  onReload: () => void;
}

const assignmentMessages = {
  400: 'Không thể thay đổi phân công: kỹ thuật viên không hợp lệ hoặc ticket đã được người khác cập nhật. Hãy tải lại để xem trạng thái mới nhất.',
};

export function TicketAssignmentPanel({ ticket, onReload }: TicketAssignmentPanelProps) {
  const { user } = useAuth();
  // Who can be chosen comes from the agents; the name shown for the current holder may be an Admin's.
  const agents = useAgentDirectory();
  const staff = useStaffDirectory();
  const [chosenAgentId, setChosenAgentId] = useState<string>();
  const [transferOpen, setTransferOpen] = useState(false);
  const assignMutation = useAssignTicket(ticket.id);
  const unassignMutation = useUnassignTicket(ticket.id);
  // Also covers status writes from the other panel, so two state changes never overlap.
  const isPending = useTicketStateWritePending(ticket.id);
  const failedError = assignMutation.isError ? assignMutation.error : unassignMutation.isError ? unassignMutation.error : null;
  const failure = failedError ? describeTicketError(failedError, assignmentMessages) : null;

  // Assign, unassign and transfer are one backend group (team lead or Admin), read from the ticket's allowedActions.
  const allowSelfAssign = canSelfAssignTicket(ticket);
  const allowUnassign = canUnassignTicket(ticket);
  const allowAssign = canAssignTicket(ticket);
  const allowTransfer = canTransferTicketTeam(ticket);
  const assigningTo = assignMutation.isPending ? assignMutation.variables?.agentId : undefined;
  const currentTeamName = useSupportTeamLabel(ticket.supportTeamId);
  const visibleAgents = visibleData(agents.data, agents.error) ?? [];
  const agentOptions = visibleAgents.map((entry) => ({
    value: entry.userId,
    label: agentName(entry),
    disabled: entry.userId === ticket.assignedToId,
  }));

  // Both carry the revision on screen, so a ticket changed by someone else meanwhile is rejected (409).
  const selfAssign = () => {
    if (!user) return;
    unassignMutation.reset();
    assignMutation.mutate({ agentId: user.userId, expectedRevision: ticket.revision });
  };
  const assignChosen = () => {
    if (!chosenAgentId) return;
    unassignMutation.reset();
    assignMutation.mutate(
      { agentId: chosenAgentId, expectedRevision: ticket.revision },
      { onSuccess: () => setChosenAgentId(undefined) },
    );
  };
  const unassign = () => {
    assignMutation.reset();
    unassignMutation.mutate(ticket.revision);
  };
  // Reloading shows the current ticket, so the error about the old copy no longer applies.
  const reload = () => {
    assignMutation.reset();
    unassignMutation.reset();
    onReload();
  };

  return (
    <>
      <TicketAssignmentView
        assignee={assignmentLabel(ticket, user?.userId, staff.data)}
        currentTeamName={currentTeamName}
        agentOptions={agentOptions}
        agentsLoading={agents.isPending}
        agentsFailed={!!agents.error}
        allowSelfAssign={allowSelfAssign}
        allowAssign={allowAssign}
        allowUnassign={allowUnassign}
        allowTransfer={allowTransfer}
        assigningSelf={!!user && assigningTo === user.userId}
        assigningTo={assigningTo}
        chosenAgentId={chosenAgentId}
        unassigning={unassignMutation.isPending}
        isPending={isPending}
        failure={failure}
        setChosenAgentId={setChosenAgentId}
        reload={reload}
        selfAssign={selfAssign}
        assignChosen={assignChosen}
        unassign={unassign}
        openTransfer={() => setTransferOpen(true)}
      />
      <TicketTransferDialog
        open={transferOpen}
        ticket={ticket}
        onClose={() => setTransferOpen(false)}
        onReload={reload}
      />
    </>
  );
}
