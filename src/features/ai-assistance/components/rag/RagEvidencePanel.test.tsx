import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import type { RagCitation, RagClientState, RagSourceAdapter, RagSuggestionView } from '../../model/rag.types';
import { RagEvidencePanel } from './RagEvidencePanel';
import { isSafeInternalPath, isValidArticleId } from './ragSafety';

const citation: RagCitation = {
  articleId: '40000000-0000-0000-0000-000000000001', title: 'Cấu hình VPN', section: 'Cài đặt',
  snippet: 'Mở ứng dụng VPN rồi chọn máy chủ.', score: 0.82, version: 3, publishedAt: '2026-11-04T08:00:00Z',
};
const second: RagCitation = {
  ...citation,
  articleId: '40000000-0000-0000-0000-000000000002',
  title: 'Mạng công ty',
  section: null,
  snippet: 'Kết nối mạng nội bộ.',
  score: null,
  version: null,
  publishedAt: null,
};
const answered: RagSuggestionView = {
  outcome: 'Answered',
  answer: 'Hãy cài lại VPN rồi đăng nhập.\nNếu vẫn lỗi, đổi máy chủ.',
  citations: [citation, second],
  model: 'model-x',
  confidence: 'Medium',
  score: 0.6,
  generatedAt: '2026-11-05T09:30:00Z',
};
const sources: RagSourceAdapter = {
  link: (item) => (item.articleId === second.articleId ? null : { to: `/knowledge/${item.articleId}`, state: { section: item.section } }),
  excerpt: (text) => `trích: ${text}`,
};

function Probe() {
  const location = useLocation();
  return <p>article page, state: {JSON.stringify(location.state)}</p>;
}

function renderPanel(props: Partial<Parameters<typeof RagEvidencePanel>[0]> & { result: RagSuggestionView | null }) {
  const { Wrapper } = createTestWrapper();
  return render(
    <MemoryRouter initialEntries={['/ticket']}>
      <Routes>
        <Route path="/ticket" element={<RagEvidencePanel sources={sources} {...props} />} />
        <Route path="/knowledge/:id" element={<Probe />} />
        <Route path="/knowledge" element={<p>knowledge search</p>} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
}

it('shows the suggestion with its model, confidence band and a no-auto-send note', () => {
  renderPanel({ result: answered });
  expect(screen.getByText(/Hãy cài lại VPN rồi đăng nhập\./)).toBeInTheDocument();
  expect(screen.getByText('Mô hình: model-x')).toBeInTheDocument();
  expect(screen.getByText('Độ tin cậy: Trung bình')).toBeInTheDocument();
  expect(screen.getByText('Nên rà soát')).toBeInTheDocument();
  expect(screen.getByText(/không tự gửi cho người yêu cầu/)).toBeInTheDocument();
  // A band and a plain score in a tooltip, never a percentage.
  expect(screen.queryByText(/%/)).not.toBeInTheDocument();
});

it('renders model output, title, section, snippet and model name as plain text, never as markup', () => {
  const xssCitation: RagCitation = {
    ...citation,
    title: '<script>alert("t")</script>VPN',
    section: '<svg onload=alert(2)>Mục',
    snippet: '<img src=x onerror=alert(3)> **đậm**',
  };
  renderPanel({
    result: {
      ...answered,
      model: '<b onmouseover=alert(4)>model</b>',
      answer: '<img src=x onerror=alert(1)> **đậm**',
      citations: [xssCitation],
    },
    sources: undefined,
  });
  expect(screen.getByText('<img src=x onerror=alert(1)> **đậm**')).toBeInTheDocument();
  expect(screen.getByText(/<script>alert\("t"\)<\/script>VPN/)).toBeInTheDocument();
  expect(screen.getByText('Mục: <svg onload=alert(2)>Mục')).toBeInTheDocument();
  expect(screen.getByText('<img src=x onerror=alert(3)> **đậm**')).toBeInTheDocument();
  expect(screen.getByText('Mô hình: <b onmouseover=alert(4)>model</b>')).toBeInTheDocument();
  expect(document.querySelector('img, script, svg[onload]')).toBeNull();
});

it('lists every source with article, section, version, date and score, and opens it at its section', async () => {
  renderPanel({ result: answered });
  const list = screen.getByRole('region', { name: 'Nguồn tham chiếu' });
  expect(within(list).getByText('Nguồn tham chiếu (2)')).toBeInTheDocument();
  expect(within(list).getByText('Mục: Cài đặt')).toBeInTheDocument();
  expect(within(list).getByText('trích: Mở ứng dụng VPN rồi chọn máy chủ.')).toBeInTheDocument();
  expect(within(list).getByText(/Phiên bản 3 · Xuất bản 04\/11\/2026/)).toBeInTheDocument();
  expect(within(list).getByText('Điểm mô hình: 0.82')).toBeInTheDocument();
  expect(within(list).getByText('Mục: Phần mở đầu')).toBeInTheDocument();

  await userEvent.click(within(list).getByRole('link', { name: 'Mở bài Cấu hình VPN tại mục Cài đặt' }));
  expect(screen.getByText('article page, state: {"section":"Cài đặt"}')).toBeInTheDocument();
});

it('supports keyboard Tab and Enter navigation to open a valid citation link', async () => {
  const user = userEvent.setup();
  renderPanel({ result: answered });
  const link = screen.getByRole('link', { name: 'Mở bài Cấu hình VPN tại mục Cài đặt' });
  // Tab order: ConfidenceTag tooltip -> ReviewHintTag tooltip -> first citation link.
  await user.tab();
  expect(screen.getByText('Độ tin cậy: Trung bình')).toHaveFocus();
  await user.tab();
  expect(screen.getByText('Nên rà soát')).toHaveFocus();
  await user.tab();
  expect(link).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(screen.getByText('article page, state: {"section":"Cài đặt"}')).toBeInTheDocument();
});

it('says so when a source cannot be opened, and shows its title without a link', () => {
  renderPanel({ result: answered });
  expect(screen.queryByRole('link', { name: /Mạng công ty/ })).not.toBeInTheDocument();
  expect(screen.getByText('Mạng công ty')).toBeInTheDocument();
  expect(screen.getByText('Không mở được bài viết nguồn này.')).toBeInTheDocument();
});

it('blocks links for invalid article IDs and unsafe destinations returned by the adapter', () => {
  const unsafeAdapter: RagSourceAdapter = {
    link: (item) => {
      if (item.title === 'JS') return { to: 'javascript:alert(1)' };
      if (item.title === 'Proto') return { to: '//evil.example/article' };
      if (item.title === 'Traversal') return { to: '/knowledge/../admin' };
      return { to: `/knowledge/${item.articleId}` };
    },
    excerpt: (text) => text,
  };
  const citations: RagCitation[] = [
    { ...citation, articleId: 'not-a-uuid', title: 'BadId' },
    { ...citation, articleId: '40000000-0000-0000-0000-000000000010', title: 'JS' },
    { ...citation, articleId: '40000000-0000-0000-0000-000000000011', title: 'Proto' },
    { ...citation, articleId: '40000000-0000-0000-0000-000000000012', title: 'Traversal' },
    { ...citation, articleId: '40000000-0000-0000-0000-000000000013', title: '   ', snippet: '' },
  ];
  renderPanel({ result: { ...answered, citations }, sources: unsafeAdapter });
  expect(screen.queryByRole('link', { name: /BadId|JS|Proto|Traversal/ })).not.toBeInTheDocument();
  expect(screen.getByText('Nguồn không có tiêu đề')).toBeInTheDocument();
  expect(screen.getAllByText('Không mở được bài viết nguồn này.')).toHaveLength(4);
});

it('works without a source adapter: plain titles and excerpts', () => {
  renderPanel({ result: answered, sources: undefined });
  expect(screen.queryByRole('link', { name: /Mở bài/ })).not.toBeInTheDocument();
  expect(screen.getByText('Mở ứng dụng VPN rồi chọn máy chủ.')).toBeInTheDocument();
});

it('shows abstention as no evidence, not as an error, and offers the knowledge base', async () => {
  renderPanel({ result: { ...answered, outcome: 'NoEvidence', answer: null, citations: [] }, knowledgeSearchPath: '/knowledge' });
  expect(screen.getByText('Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý.')).toBeInTheDocument();
  expect(screen.getByText(/Đây không phải lỗi hệ thống/)).toBeInTheDocument();
  expect(screen.queryByText(/không khả dụng|quá thời gian/)).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Nguồn tham chiếu' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Tìm trong Kho tri thức' }));
  expect(screen.getByText('knowledge search')).toBeInTheDocument();
});

it('hides unsafe knowledgeSearchPath values', () => {
  renderPanel({
    result: { ...answered, outcome: 'NoEvidence', answer: null, citations: [] },
    knowledgeSearchPath: 'javascript:alert(1)',
  });
  expect(screen.queryByRole('link', { name: 'Tìm trong Kho tri thức' })).not.toBeInTheDocument();
});

it('does not show an answer that has no source', () => {
  renderPanel({ result: { ...answered, citations: [] } });
  expect(screen.getByText(/không kèm nguồn nên không được hiển thị/)).toBeInTheDocument();
  expect(screen.queryByText(/Hãy cài lại VPN/)).not.toBeInTheDocument();
});

it.each([
  ['Unavailable', 'Dịch vụ AI tạm thời không khả dụng.'],
  ['Timeout', 'AI phản hồi quá thời gian cho phép.'],
] as const)('says the AI is unavailable on %s with fixed text, never a provider message', (outcome, message) => {
  renderPanel({ result: { ...answered, outcome, answer: 'secret provider text', citations: [] } });
  expect(screen.getByText(message)).toBeInTheDocument();
  expect(screen.getByText(/xử lý thủ công vẫn hoạt động/)).toBeInTheDocument();
  expect(screen.queryByText(/secret provider text/)).not.toBeInTheDocument();
  expect(screen.queryByText(/chưa có bằng chứng/i)).not.toBeInTheDocument();
});

it('offers a retry for an unavailable AI only when the host can run it', async () => {
  const onRetry = vi.fn();
  const unavailable: RagSuggestionView = { ...answered, outcome: 'Unavailable', citations: [] };
  const { unmount } = renderPanel({ result: unavailable });
  expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  unmount();
  renderPanel({ result: unavailable, onRetry });
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

it('shows a running request as its own state, hiding an older answer', () => {
  renderPanel({ result: answered, loading: true });
  expect(screen.getByRole('status')).toHaveTextContent('AI đang tìm bằng chứng');
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText(/Hãy cài lại VPN/)).not.toBeInTheDocument();
  expect(screen.queryByText(/không khả dụng|chưa có bằng chứng|chưa được bật/i)).not.toBeInTheDocument();
});

it('says the feature is not enabled when there is no result', () => {
  renderPanel({ result: null });
  expect(screen.getByText('Gợi ý trả lời từ tri thức chưa được bật cho ticket này.')).toBeInTheDocument();
  expect(screen.getByText('Bạn vẫn xử lý ticket như bình thường.')).toBeInTheDocument();
});

it('omits the model and confidence the service did not report, instead of inventing them', () => {
  renderPanel({ result: { ...answered, model: null, confidence: null, score: null, generatedAt: null } });
  expect(screen.getByText(/Hãy cài lại VPN/)).toBeInTheDocument();
  expect(screen.queryByText(/Mô hình:/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Độ tin cậy/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Tạo lúc/)).not.toBeInTheDocument();
});

describe('clientState integration and focus retention', () => {
  it.each([
    {
      name: 'unauthorized',
      clientState: { kind: 'unauthorized', canRetry: false, message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' } as RagClientState,
      expected: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
    },
    {
      name: 'forbidden',
      clientState: { kind: 'forbidden', canRetry: false, message: 'Bạn không có quyền xem gợi ý tri thức cho ticket này.' } as RagClientState,
      expected: 'Bạn không có quyền xem gợi ý tri thức cho ticket này.',
    },
    {
      name: 'not-found',
      clientState: { kind: 'not-found', canRetry: false, message: 'Không tìm thấy ticket để tải gợi ý tri thức.' } as RagClientState,
      expected: 'Không tìm thấy ticket để tải gợi ý tri thức.',
    },
    {
      name: 'invalid-response',
      clientState: { kind: 'error', errorKind: 'invalid-response', canRetry: false, message: 'Phản hồi gợi ý tri thức không đúng định dạng.' } as RagClientState,
      expected: 'Phản hồi gợi ý tri thức không đúng định dạng.',
    },
  ])('renders $name without a retry button and hides any legacy answer', ({ clientState, expected }) => {
    renderPanel({ result: answered, clientState, onRetry: vi.fn() });
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText(/Hãy cài lại VPN/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('keeps focus inside the panel while retrying and restores focus to Retry if it fails again', async () => {
    const user = userEvent.setup();
    const errorState: RagClientState = {
      kind: 'error',
      errorKind: 'timeout',
      canRetry: true,
      message: 'AI phản hồi quá thời gian cho phép.',
    };
    const { Wrapper } = createTestWrapper();
    const onRetry = vi.fn();
    const ui = (state: RagClientState) => (
      <MemoryRouter>
        <RagEvidencePanel result={null} clientState={state} onRetry={onRetry} />
      </MemoryRouter>
    );

    const view = render(ui(errorState), { wrapper: Wrapper });
    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    retryBtn.focus();
    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(1);

    view.rerender(ui({ kind: 'loading' }));
    expect(screen.getByRole('status')).toHaveFocus();

    view.rerender(ui(errorState));
    expect(screen.getByRole('button', { name: 'Thử lại' })).toHaveFocus();
  });
});

describe('ragSafety helpers', () => {
  it('validates UUID article IDs and safe internal paths', () => {
    expect(isValidArticleId('40000000-0000-0000-0000-000000000001')).toBe(true);
    expect(isValidArticleId('../manage')).toBe(false);
    expect(isValidArticleId('')).toBe(false);

    expect(isSafeInternalPath('/knowledge')).toBe(true);
    expect(isSafeInternalPath('/knowledge/40000000-0000-0000-0000-000000000001')).toBe(true);
    expect(isSafeInternalPath('//evil.com')).toBe(false);
    expect(isSafeInternalPath('https://evil.com')).toBe(false);
    expect(isSafeInternalPath('javascript:alert(1)')).toBe(false);
    expect(isSafeInternalPath('/knowledge/../admin')).toBe(false);
    expect(isSafeInternalPath('/knowledge\\evil')).toBe(false);
    expect(isSafeInternalPath('/knowledge\n/evil')).toBe(false);
  });
});
