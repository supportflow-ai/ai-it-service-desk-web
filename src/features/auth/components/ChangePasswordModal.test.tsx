import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { createTestWrapper } from '../../../../tests/render';
import { PASSWORD_POLICY_MESSAGE } from '../lib/registerErrorMessage';
import { ChangePasswordModal } from './ChangePasswordModal';

it('rejects a weak new password that does not meet policy and skips the API request', async () => {
  let requestCount = 0;
  server.use(
    http.post('http://localhost/api/auth/change-password', () => {
      requestCount += 1;
      return HttpResponse.json({ message: 'Đổi mật khẩu thành công.' });
    }),
  );

  const onClose = vi.fn();
  const { Wrapper } = createTestWrapper();
  render(<ChangePasswordModal open onClose={onClose} />, { wrapper: Wrapper });

  fireEvent.change(await screen.findByLabelText('Mật khẩu hiện tại'), { target: { value: 'OldPass123' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu mới'), { target: { value: 'weakpass' } });
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu mới'), { target: { value: 'weakpass' } });

  await userEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));

  expect(await screen.findByText(PASSWORD_POLICY_MESSAGE)).toBeInTheDocument();
  expect(requestCount).toBe(0);
  expect(onClose).not.toHaveBeenCalled();
});
