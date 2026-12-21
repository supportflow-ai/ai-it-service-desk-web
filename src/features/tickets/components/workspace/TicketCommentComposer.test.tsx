import { proof } from '../../../../../tests/proof';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { ticketA, timelineItemA, user } from '../../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { TicketStatus } from '../../model/ticket.types';
import { TicketCommentComposer } from './TicketCommentComposer';

beforeEach(() => {
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Agent'] })),
  );
});

it('keeps public and internal drafts separate and scopes idempotency/reset per tab', async () => {
  const actor = userEvent.setup({ delay: null });
  const publicKeys: (string | null)[] = [];
  const internalKeys: (string | null)[] = [];

  server.use(
    http.post(`http://localhost/api/tickets/${ticketA.id}/comments`, ({ request }) => {
      publicKeys.push(request.headers.get('Idempotency-Key'));
      return HttpResponse.json(timelineItemA, { status: 201 });
    }),
    http.post(`http://localhost/api/tickets/${ticketA.id}/internal-notes`, ({ request }) => {
      internalKeys.push(request.headers.get('Idempotency-Key'));
      return internalKeys.length === 1
        ? HttpResponse.error()
        : HttpResponse.json({ ...timelineItemA, isInternal: true }, { status: 201 });
    }),
  );

  const { Wrapper } = createTestWrapper();
  render(<TicketCommentComposer ticketId={ticketA.id} status={TicketStatus.InProgress} view="workspace" />, { wrapper: Wrapper });

  const internalTab = await screen.findByRole('button', { name: 'Ghi chú nội bộ' });
  const publicInput = screen.getByRole('textbox', { name: 'Nội dung bình luận' });
  fireEvent.change(publicInput, { target: { value: 'Phản hồi công khai' } });

  await actor.click(internalTab);
  const internalInput = await screen.findByRole('textbox', { name: 'Nội dung ghi chú nội bộ' });
  expect(internalInput).toHaveValue('');
  fireEvent.change(internalInput, { target: { value: 'Ghi chú mật nội bộ' } });

  // First internal submit fails so its attempt key stays stored.
  await actor.click(screen.getByRole('button', { name: 'Lưu ghi chú nội bộ' }));
  await waitFor(() => expect(internalKeys).toHaveLength(1));

  // Switching to public preserves public draft and does not leak internal note.
  await actor.click(screen.getByRole('button', { name: 'Phản hồi công khai' }));
  expect(await screen.findByRole('textbox', { name: 'Nội dung bình luận' })).toHaveValue('Phản hồi công khai');

  // Submitting public clears only public draft and public attempt key.
  await actor.click(screen.getByRole('button', { name: 'Gửi bình luận' }));
  await waitFor(() => expect(publicKeys).toHaveLength(1));
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nội dung bình luận' })).toHaveValue(''));

  // Internal draft and retry idempotency key must still be intact.
  await actor.click(screen.getByRole('button', { name: 'Ghi chú nội bộ' }));
  expect(await screen.findByRole('textbox', { name: 'Nội dung ghi chú nội bộ' })).toHaveValue('Ghi chú mật nội bộ');
  await actor.click(screen.getByRole('button', { name: 'Lưu ghi chú nội bộ' }));
  await waitFor(() => expect(internalKeys).toHaveLength(2));
  expect(internalKeys[1]).toBe(internalKeys[0]);
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nội dung ghi chú nội bộ' })).toHaveValue(''));
});
