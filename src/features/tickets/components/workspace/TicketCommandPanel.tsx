import { useState } from 'react';
import { useAuth } from '@/features/auth';
import type { TicketDto } from '../../model/ticket.types';
import type { TicketView } from '../../model/ticketPermissions';
import { ticketCommands } from '../../model/ticketCommands';
import { TicketCommandView } from './TicketCommandView';
import { useTicketLifecycle } from '../../hooks/useTicketLifecycle';
import { TicketEditDialog } from '../dialogs/TicketEditDialog';
import { TicketPendDialog } from '../dialogs/TicketPendDialog';
import { TicketResolveDialog } from '../dialogs/TicketResolveDialog';

interface TicketCommandPanelProps {
  ticket: TicketDto;
  onReload: () => void;
  /** The requester screen offers the owner's commands only; the workspace the staff commands. */
  view: TicketView;
}

export function TicketCommandPanel({ ticket, onReload, view }: TicketCommandPanelProps) {
  const { user } = useAuth();
  const [dialog, setDialog] = useState<'resolve' | 'pend' | 'edit' | null>(null);
  const closeDialog = () => setDialog(null);
  const { pendingAction, isPending, failure, reset, run, resolve, pend } = useTicketLifecycle(ticket.id, ticket.revision);
  const allowed = ticketCommands(user, ticket, view);
  const reload = () => {
    reset();
    onReload();
  };

  return (
    <>
      <TicketCommandView
        ticketId={ticket.id}
        allowed={allowed}
        isPending={isPending}
        pendingAction={pendingAction}
        failure={failure}
        reload={reload}
        onExecute={(command) => {
          if (command === 'resolve' || command === 'pend' || command === 'edit') setDialog(command);
          else run(command);
        }}
      />
      {allowed.edit && (
        <TicketEditDialog ticket={ticket} open={dialog === 'edit'} onClose={closeDialog} onReload={reload} />
      )}
      <TicketResolveDialog
        open={dialog === 'resolve'}
        onClose={closeDialog}
        onConfirm={(resolutionNote) => resolve(resolutionNote, closeDialog)}
        loading={pendingAction === 'resolve'}
      />
      <TicketPendDialog
        open={dialog === 'pend'}
        onClose={closeDialog}
        onConfirm={(status) => pend(status, closeDialog)}
        loading={pendingAction === 'pend'}
      />
    </>
  );
}
