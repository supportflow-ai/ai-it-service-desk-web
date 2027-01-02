import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { AppError } from '@/shared/api/httpError';
import type { AgentTriageView } from '../../model/ai.types';
import { AgentReviewPanel } from './AgentReviewPanel';

const analysis: AgentTriageView = {
  outcome: 'Success', suggestedCategory: 'NET', suggestedImpact: 'Low', suggestedUrgency: 'Low',
  categoryScore: 0.8, impactScore: 0.7, urgencyScore: 0.7,
  categoryConfidence: 'High', impactConfidence: 'Medium', urgencyConfidence: 'Medium',
  requiresManualTriage: false, failureReason: null, validationErrors: [],
  analysisId: 'analysis-1', analyzedTicketRevision: 3, isStale: false, decisionStatus: 'Pending',
};

function renderPanel(props: Partial<React.ComponentProps<typeof AgentReviewPanel>> = {}) {
  const { Wrapper } = createTestWrapper();
  return render(<AgentReviewPanel result={analysis} ticketRevision={5} {...props} />, { wrapper: Wrapper });
}

it.each([
  { revision: null, stale: false, manual: false, reason: /Chưa có revision/ },
  { revision: 12, stale: true, manual: false, reason: /Gợi ý đã cũ/ },
  { revision: 12, stale: false, manual: true, reason: /cần phân loại thủ công nên/ },
])('disables decisions and says why without an eligible current revision: %j', async ({ revision, stale, manual, reason }) => {
  const onDecision = vi.fn(async () => {});
  renderPanel({ result: { ...analysis, isStale: stale, requiresManualTriage: manual }, ticketRevision: revision, onDecision });
  expect(screen.getByText(reason)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Chọn giá trị khác' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Chấp nhận' }));
  expect(onDecision).not.toHaveBeenCalled();
});

it('locks decisions while there is no decision handler', () => {
  renderPanel();
  expect(screen.getByText(/chưa có API review gợi ý AI/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
});

it('locks decisions when the analysis has no id', () => {
  renderPanel({ result: { ...analysis, analysisId: null }, onDecision: vi.fn(async () => {}) });
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
});

it('sends the real revision and analysis id once, then refetches the ticket', async () => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const onDecision = vi.fn(() => gate);
  const onDecided = vi.fn();
  renderPanel({ ticketRevision: 17, onDecision, onDecided });
  await userEvent.click(screen.getByRole('button', { name: 'Chấp nhận' }));
  expect(onDecision).toHaveBeenCalledExactlyOnceWith({ decision: 'Accept', expectedRevision: 17, analysisId: 'analysis-1' });
  expect(onDecided).not.toHaveBeenCalled();
  await act(async () => { release(); await gate; });
  await waitFor(() => expect(onDecided).toHaveBeenCalledOnce());
});

it('does not allow another decision while one is pending', () => {
  renderPanel({ onDecision: vi.fn(async () => {}), decisionPending: true });
  expect(screen.getByRole('button', { name: 'Từ chối' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Chọn giá trị khác' })).toBeDisabled();
});

it('requires a replacement value and a reason before overriding', async () => {
  const onDecision = vi.fn(async () => {});
  renderPanel({ ticketRevision: 5, onDecision });
  await userEvent.click(screen.getByRole('button', { name: 'Chọn giá trị khác' }));
  await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  expect(screen.getByText('Chọn ít nhất một giá trị thay thế.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('combobox', { name: 'Mức ảnh hưởng thay thế' }));
  await userEvent.click(await screen.findByTitle('Cao'));
  await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  expect(screen.getByText('Nhập lý do điều chỉnh.')).toBeInTheDocument();
  expect(onDecision).not.toHaveBeenCalled();
});

it('keeps override input when the async decision fails, and shows a generic error', async () => {
  const onDecision = vi.fn(async () => { throw new Error('private server detail'); });
  renderPanel({ ticketRevision: 23, onDecision, decisionError: new Error('private server detail') });
  await userEvent.click(screen.getByRole('button', { name: 'Chọn giá trị khác' }));
  await userEvent.click(screen.getByRole('combobox', { name: 'Mức ảnh hưởng thay thế' }));
  await userEvent.click(await screen.findByTitle('Cao'));
  await userEvent.click(screen.getByRole('textbox', { name: 'Lý do điều chỉnh' }));
  await userEvent.paste('Ảnh hưởng cả phòng ban');
  await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  expect(onDecision).toHaveBeenCalledExactlyOnceWith({
    decision: 'Override', expectedRevision: 23, analysisId: 'analysis-1', impact: 'High', reason: 'Ảnh hưởng cả phòng ban',
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('Có lỗi xảy ra');
  expect(screen.getByRole('textbox', { name: 'Lý do điều chỉnh' })).toHaveValue('Ảnh hưởng cả phòng ban');
  expect(screen.queryByText('private server detail')).not.toBeInTheDocument();
});

it('rejects only after confirmation', async () => {
  const onDecision = vi.fn(async () => {});
  renderPanel({ ticketRevision: 8, onDecision });
  await userEvent.click(screen.getByRole('button', { name: 'Từ chối' }));
  expect(onDecision).not.toHaveBeenCalled();
  await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận từ chối' }));
  await waitFor(() => expect(onDecision).toHaveBeenCalledExactlyOnceWith({ decision: 'Reject', expectedRevision: 8, analysisId: 'analysis-1' }));
});

it('shows a decided analysis and offers no action on it', () => {
  renderPanel({ result: { ...analysis, decisionStatus: 'Overridden' }, onDecision: vi.fn(async () => {}) });
  expect(screen.getByText('Đã điều chỉnh')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Chấp nhận' })).not.toBeInTheDocument();
});

it('marks a pending analysis as awaiting a decision', () => {
  renderPanel({ onDecision: vi.fn(async () => {}) });
  expect(screen.getByText('Chờ quyết định')).toBeInTheDocument();
});

it('says when AI is not enabled for the ticket, and that manual work continues', () => {
  renderPanel({ result: null, ticketRevision: null });
  expect(screen.getByText('Gợi ý AI chưa được bật cho ticket này.')).toBeInTheDocument();
  expect(screen.getByText(/xử lý thủ công như bình thường/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Phân tích bằng AI' })).not.toBeInTheDocument();
});

it('offers to run the first analysis when AI is enabled but the ticket has no result yet', async () => {
  const onReanalyze = vi.fn();
  renderPanel({ result: null, ticketRevision: null, onReanalyze });
  expect(screen.getByText('Chưa có gợi ý AI cho ticket này.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích bằng AI' }));
  expect(onReanalyze).toHaveBeenCalledOnce();
});

it('ignores a click on the first-analysis button while it is running', async () => {
  const onReanalyze = vi.fn();
  renderPanel({ result: null, ticketRevision: null, onReanalyze, reanalyzing: true });
  await userEvent.click(screen.getByRole('button', { name: /Phân tích bằng AI/ }));
  expect(onReanalyze).not.toHaveBeenCalled();
});

it('shows a fixed error and keeps the first-analysis button usable to retry after a failure', () => {
  renderPanel({
    result: null, ticketRevision: null, onReanalyze: vi.fn(),
    reanalyzeError: new AppError('Dịch vụ tạm thời chưa sẵn sàng.', 'http', 503),
  });
  expect(screen.getByText('Dịch vụ AI tạm thời không khả dụng. Hãy thử lại sau.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Phân tích bằng AI' })).toBeEnabled();
});

it('also offers the first-analysis action on a non-Success outcome once AI is enabled', async () => {
  const onReanalyze = vi.fn();
  renderPanel({ result: { ...analysis, outcome: 'Unavailable' }, ticketRevision: 1, onReanalyze });
  expect(screen.getByText('Dịch vụ AI tạm thời không khả dụng.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích bằng AI' }));
  expect(onReanalyze).toHaveBeenCalledOnce();
});

it.each([
  ['Unavailable', 'Dịch vụ AI tạm thời không khả dụng.'],
  ['Timeout', 'AI phản hồi quá thời gian cho phép.'],
  ['InvalidResponse', 'Kết quả AI không hợp lệ nên đã bị loại.'],
  ['ValidationFailed', 'Kết quả AI không qua được kiểm tra nên đã bị loại.'],
] as const)('shows a fixed message for the %s outcome and never the provider reason', (outcome, message) => {
  renderPanel({ result: { ...analysis, outcome, failureReason: 'provider stack trace' }, ticketRevision: 1 });
  expect(screen.getByText(message)).toBeInTheDocument();
  expect(screen.queryByText(/provider stack trace/)).not.toBeInTheDocument();
  expect(screen.queryByText('Danh mục')).not.toBeInTheDocument();
});

it('shows each suggestion with its confidence band and flags the ones that need review', () => {
  renderPanel({ result: { ...analysis, suggestedUrgency: 'High', urgencyConfidence: 'Low', urgencyScore: 0.3 }, ticketRevision: 1 });
  expect(screen.getByText('Mạng & Wi-Fi')).toBeInTheDocument();
  expect(screen.getByText('Độ tin cậy: Cao')).toBeInTheDocument();
  expect(screen.getByText('Độ tin cậy: Thấp')).toBeInTheDocument();
  expect(screen.getAllByText('Cần xem xét kỹ')).toHaveLength(1);
  expect(screen.getAllByText('Nên rà soát')).toHaveLength(1);
  expect(screen.getByText('1 gợi ý cần xem xét kỹ trước khi áp dụng')).toBeInTheDocument();
  expect(screen.queryByText(/%/)).not.toBeInTheDocument();
});

it('treats a suggestion without a confidence band like a low one, and says why', async () => {
  renderPanel({ result: { ...analysis, categoryConfidence: null, categoryScore: null }, ticketRevision: 1 });
  await userEvent.hover(screen.getByText('Cần xem xét kỹ'));
  expect(await screen.findByText('AI không có điểm tin cậy cho gợi ý này.')).toBeInTheDocument();
});

it('warns about manual-only and stale results, and offers a new analysis', async () => {
  const onReanalyze = vi.fn();
  renderPanel({ result: { ...analysis, requiresManualTriage: true, isStale: true }, ticketRevision: 1, onReanalyze });
  expect(screen.getByText('Cần phân loại thủ công')).toBeInTheDocument();
  expect(screen.getByText('Gợi ý cũ')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Phân tích lại' }));
  expect(onReanalyze).toHaveBeenCalledOnce();
});

it.each([
  { suggestedImpact: null, suggestedUrgency: 'High' as const, missingText: /AI chưa có gợi ý Mức ảnh hưởng nên/ },
  { suggestedImpact: 'Low' as const, suggestedUrgency: null, missingText: /AI chưa có gợi ý Mức khẩn cấp nên/ },
  { suggestedImpact: null, suggestedUrgency: null, missingText: /AI chưa có gợi ý Mức ảnh hưởng và Mức khẩn cấp nên/ },
])('disables Accept when Impact or Urgency is missing while keeping Override and Reject usable: %j', async ({ suggestedImpact, suggestedUrgency, missingText }) => {
  const onDecision = vi.fn(async () => {});
  renderPanel({
    result: { ...analysis, suggestedImpact, suggestedUrgency, impactConfidence: null, impactScore: null },
    ticketRevision: 9,
    onDecision,
  });
  expect(screen.getByText(missingText)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Chấp nhận' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Chọn giá trị khác' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Từ chối' })).toBeEnabled();
  await userEvent.click(screen.getByRole('button', { name: 'Chấp nhận' }));
  expect(onDecision).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole('button', { name: 'Chọn giá trị khác' }));
  await userEvent.click(screen.getByRole('combobox', { name: 'Mức ảnh hưởng thay thế' }));
  await userEvent.click(await screen.findByTitle('Trung bình'));
  await userEvent.click(screen.getByRole('textbox', { name: 'Lý do điều chỉnh' }));
  await userEvent.paste('Bổ sung mức ảnh hưởng');
  await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  await waitFor(() => expect(onDecision).toHaveBeenCalledExactlyOnceWith({
    decision: 'Override', expectedRevision: 9, analysisId: 'analysis-1', impact: 'Medium', reason: 'Bổ sung mức ảnh hưởng',
  }));
});

it('hides the missing Impact/Urgency notice when the whole card is already blocked or decided', () => {
  const incomplete = { ...analysis, suggestedImpact: null, suggestedUrgency: null };
  const { unmount } = renderPanel({ result: { ...incomplete, isStale: true }, ticketRevision: 5, onDecision: vi.fn(async () => {}) });
  expect(screen.queryByText(/không thể chấp nhận trực tiếp/)).not.toBeInTheDocument();
  unmount();

  renderPanel({ result: { ...incomplete, decisionStatus: 'Rejected' }, ticketRevision: 5, onDecision: vi.fn(async () => {}) });
  expect(screen.queryByText(/không thể chấp nhận trực tiếp/)).not.toBeInTheDocument();
});
