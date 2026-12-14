import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { buildTicket } from '../../../../../tests/builders/ticketBuilder';
import { ticketCommands } from '../../model/ticketCommands';
import { TicketCommandView } from './TicketCommandView';

it('renders only available commands and blocks concurrent actions without a provider', async () => {
  const ticket = buildTicket();
  const allowed = ticketCommands(null, ticket, 'workspace');
  const props = { ticketId: ticket.id, allowed, reload: vi.fn(), failure: null, onExecute: vi.fn(), isPending: false };
  const { rerender } = render(<TicketCommandView {...props} />);
  expect(screen.queryByRole('button')).toBeNull();
  const claim = { ...props, allowed: { ...allowed, claim: true } };
  rerender(<TicketCommandView {...claim} />);
  await userEvent.setup().click(screen.getByRole('button', { name: /Nhận xử lý/ }));
  expect(props.onExecute).toHaveBeenCalledWith('claim');
  rerender(<TicketCommandView {...claim} isPending />);
  expect(screen.getByRole('button')).toBeDisabled();
});
