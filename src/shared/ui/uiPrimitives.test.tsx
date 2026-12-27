import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider } from 'antd';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { AppError } from '../api/httpError';
import { ActionModal, DialogActions, DialogError } from './ActionModal';
import { EmptyState } from './EmptyState';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorState } from './ErrorState';
import { PageLoader } from './PageLoader';
import { StatusTag } from './StatusTag';

// jsdom 28 exposes TransitionEvent, so rc-motion waits for an animationend that jsdom never fires.
// Turn motion off the same way tests/render.tsx does for the app wrapper.
const noMotion = (node: ReactNode) => <ConfigProvider theme={{ token: { motion: false } }}>{node}</ConfigProvider>;

it('hiển thị nhãn tải và công bố trạng thái một lần', () => {
  render(<PageLoader />);

  const status = screen.getByRole('status', { name: 'Đang tải' });
  expect(within(status).getByText('Đang tải')).toBeVisible();
  expect(screen.getAllByRole('status')).toHaveLength(1);
});

it('hiển thị trạng thái rỗng và giữ thao tác do caller cung cấp', async () => {
  const user = userEvent.setup();
  const onCreate = vi.fn();
  const view = render(<EmptyState />);

  expect(screen.getByRole('status')).toHaveTextContent('Chưa có dữ liệu');
  view.rerender(
    <EmptyState description="Chưa có kết quả" action={<button onClick={onCreate}>Tạo phiếu</button>} />,
  );
  expect(screen.getByRole('status')).toHaveTextContent('Chưa có kết quả');
  await user.click(screen.getByRole('button', { name: 'Tạo phiếu' }));
  expect(onCreate).toHaveBeenCalledOnce();
});

it('không hiện lỗi hủy yêu cầu và chỉ thử lại khi được kích hoạt', async () => {
  const user = userEvent.setup();
  const onRetry = vi.fn();
  const view = render(<ErrorState error={new AppError('Đã hủy', 'canceled')} onRetry={onRetry} />);

  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  view.rerender(<ErrorState error={new AppError('Mất kết nối', 'network')} onRetry={onRetry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Mất kết nối');
  expect(onRetry).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(onRetry).toHaveBeenCalledOnce();
});

it('cho đọc giải thích của nhãn trạng thái bằng bàn phím', async () => {
  const user = userEvent.setup();
  const explanation = 'Điểm dùng để xếp hạng kết quả.';
  render(
    <>
      <StatusTag tone="neutral" label="Chưa đánh giá" />
      <StatusTag tone="info" label="Độ tin cậy trung bình" tooltip={explanation} />
      <button>Tiếp tục</button>
    </>,
  );

  const neutral = screen.getByText('Chưa đánh giá');
  expect(neutral).toHaveClass('status-tag');
  expect(neutral.getAttribute('class')).toBe('status-tag');
  expect(neutral.style.whiteSpace).toBe('');

  const status = screen.getByText('Độ tin cậy trung bình');
  expect(status).toHaveClass('status-tag', 'in');
  await user.tab();
  expect(status).toHaveFocus();
  expect(await screen.findByRole('tooltip')).toHaveTextContent(explanation);
  expect(status).toHaveAccessibleDescription(explanation);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Tiếp tục' })).toHaveFocus();
  await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
});

it('đóng hộp thoại bằng Escape và trả focus về nút đã mở', async () => {
  function ModalExample() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Mở hộp thoại</button>
        <ActionModal title="Xác nhận thay đổi" open={open} onClose={() => setOpen(false)}>
          Nội dung xác nhận
        </ActionModal>
      </>
    );
  }

  const user = userEvent.setup();
  render(noMotion(<ModalExample />));
  const trigger = screen.getByRole('button', { name: 'Mở hộp thoại' });
  await user.tab();
  await user.keyboard('{Enter}');
  const dialog = await screen.findByRole('dialog', { name: 'Xác nhận thay đổi' });
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape', code: 'Escape', keyCode: 27 });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(trigger).toHaveFocus();
});

it('giữ xác nhận bằng callback tách khỏi gửi form và chặn xác nhận lặp khi đang lưu', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  const view = render(
    noMotion(
      <ActionModal title="Thay đổi" open onClose={onClose} confirm={{ label: 'Lưu', onConfirm }}>
        Nội dung
      </ActionModal>,
    ),
  );

  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(onConfirm).toHaveBeenCalledOnce();
  view.rerender(
    noMotion(
      <ActionModal title="Thay đổi" open onClose={onClose} confirm={{ label: 'Lưu', onConfirm, loading: true }}>
        Nội dung
      </ActionModal>,
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Lưu', busy: true })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
  expect(onClose).toHaveBeenCalledOnce();
});

it('gửi form qua nút lưu và khóa nút hủy của form khi đang lưu', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onSubmit = vi.fn();
  const view = render(
    <form onSubmit={event => { event.preventDefault(); onSubmit(); }}>
      <DialogActions onClose={onClose} label="Lưu" />
    </form>,
  );

  await user.click(screen.getByRole('button', { name: 'Lưu' }));
  expect(onSubmit).toHaveBeenCalledOnce();
  view.rerender(
    <form onSubmit={event => { event.preventDefault(); onSubmit(); }}>
      <DialogActions onClose={onClose} label="Lưu" loading />
    </form>,
  );
  expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
});

it('giữ thông báo lỗi hộp thoại và cho tải lại qua callback', async () => {
  const user = userEvent.setup();
  const onReload = vi.fn();
  render(<DialogError message="Phiên bản đã thay đổi" onReload={onReload} />);

  expect(screen.getByRole('alert')).toHaveTextContent('Phiên bản đã thay đổi');
  await user.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
});

it('công bố lỗi hiển thị và cho thử lại khi nội dung đã sẵn sàng', async () => {
  const user = userEvent.setup();
  let shouldThrow = true;
  function Content() {
    if (shouldThrow) throw new Error('Lỗi thử nghiệm');
    return <p>Nội dung đã khôi phục</p>;
  }

  render(
    <ErrorBoundary compact fallbackTitle="Không thể hiển thị báo cáo">
      <Content />
    </ErrorBoundary>,
    { onCaughtError: () => undefined },
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Không thể hiển thị báo cáo');
  shouldThrow = false;
  await user.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(screen.getByText('Nội dung đã khôi phục')).toBeVisible();
});
