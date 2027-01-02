import { proof } from '../../../../tests/proof';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { server } from '../../../../tests/mocks/server';
import { ownDraft, user } from '../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { NewArticlePage } from './NewArticlePage';

const content = ['## Bước 1', '', 'Mở ứng dụng VPN.'].join('\n');
let sent: unknown[] = [];
let createStatus = 201;

function ListProbe() {
  const location = useLocation();
  return <p>{`article list ${location.search}`}</p>;
}

function EditProbe() {
  const location = useLocation();
  return <output data-testid="opened">{`${location.pathname} ${JSON.stringify(location.state)}`}</output>;
}

function unloadPrevented() {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

function renderNew(state: unknown = null) {
  const { Wrapper } = createTestWrapper();
  const { container } = render(
    <MemoryRouter initialEntries={[{ pathname: '/knowledge/manage/new', state }]}>
      <Routes>
        <Route path="/knowledge/manage/new" element={<NewArticlePage />} />
        <Route path="/knowledge/manage/:id/edit" element={<EditProbe />} />
        <Route path="/knowledge/manage" element={<ListProbe />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper },
  );
  const form = container.querySelector('form');
  expect(form).toBeInstanceOf(HTMLFormElement);
  if (!(form instanceof HTMLFormElement)) {
    throw new Error('Expected article editor form to be rendered.');
  }
  return within(form);
}

// Pasting instead of typing: antd's auto-sizing text area makes per-key typing very slow in jsdom.
async function fill(editor: ReturnType<typeof within>, actor: ReturnType<typeof userEvent.setup>, label: string, text: string) {
  await actor.click(editor.getByLabelText(label));
  await actor.paste(text);
}

beforeEach(() => {
  sent = [];
  createStatus = 201;
  sessionStore.setToken(proof('C'));
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Agent'] })),
    http.post('http://localhost/api/knowledge/articles', async ({ request }) => {
      sent.push(await request.json());
      return createStatus === 201 ? HttpResponse.json(ownDraft, { status: 201 }) : new HttpResponse(null, { status: createStatus });
    }),
  );
});

it('checks the fields like the backend before sending anything', async () => {
  const actor = userEvent.setup();
  const editor = renderNew();
  await actor.click(editor.getByRole('button', { name: 'Lưu nháp' }));
  expect(await editor.findByText('Vui lòng nhập tiêu đề.')).toBeInTheDocument();
  expect(editor.getByText('Vui lòng nhập nội dung.')).toBeInTheDocument();
  await fill(editor, actor, 'Nội dung', 'Quá ngắn');
  expect(await editor.findByText('Nội dung cần ít nhất 10 ký tự.')).toBeInTheDocument();
  expect(sent).toEqual([]);
});

it('creates the draft with trimmed fields and normalized tags, then opens it for editing', async () => {
  const actor = userEvent.setup();
  const editor = renderNew({ listSearch: '?status=draft' });
  await fill(editor, actor, 'Tiêu đề', '  Kết nối VPN  ');
  // Commas split tags here; Enter is covered in the browser (e2e), where rc-select's popup renders.
  await actor.click(editor.getByRole('combobox', { name: 'Tags' }));
  await actor.paste('VPN,vpn,Mạng,');
  await fill(editor, actor, 'Nội dung', content);
  await actor.click(editor.getByRole('button', { name: 'Lưu nháp' }));
  await waitFor(() => expect(sent).toEqual([{ title: 'Kết nối VPN', content, tags: ['vpn', 'mạng'], visibility: 0 }]));
  expect(await screen.findByTestId('opened')).toHaveTextContent(
    `/knowledge/manage/${ownDraft.id}/edit {"listSearch":"?status=draft","createdAt":"${ownDraft.createdAt}"}`,
  );
});

it('keeps the form and explains a refusal', async () => {
  const actor = userEvent.setup();
  createStatus = 403;
  const editor = renderNew();
  await fill(editor, actor, 'Tiêu đề', 'Kết nối VPN');
  await fill(editor, actor, 'Nội dung', 'Mở ứng dụng VPN rồi đăng nhập.');
  await actor.click(editor.getByRole('button', { name: 'Lưu nháp' }));
  expect(await screen.findByText('Bạn không có quyền thực hiện thao tác này với bài viết.')).toBeInTheDocument();
  expect(editor.getByLabelText('Tiêu đề')).toHaveValue('Kết nối VPN');
});

it('goes back to the list it came from on cancel without sending anything', async () => {
  const actor = userEvent.setup();
  const editor = renderNew({ listSearch: '?tag=vpn' });
  await actor.click(editor.getByRole('button', { name: 'Hủy' }));
  expect(await screen.findByText('article list ?tag=vpn')).toBeInTheDocument();
  expect(sent).toEqual([]);
});

it('asks before the tab closes once something is typed, and not after the draft is created', async () => {
  const actor = userEvent.setup();
  const editor = renderNew();
  editor.getByLabelText('Tiêu đề');
  expect(unloadPrevented()).toBe(false);
  await fill(editor, actor, 'Tiêu đề', 'Kết nối VPN');
  await waitFor(() => expect(unloadPrevented()).toBe(true));
  await fill(editor, actor, 'Nội dung', 'Mở ứng dụng VPN rồi đăng nhập.');
  await actor.click(editor.getByRole('button', { name: 'Lưu nháp' }));
  expect(await screen.findByTestId('opened')).toBeInTheDocument();
  expect(unloadPrevented()).toBe(false);
});

it('previews the draft as readers will see it, showing HTML as text instead of running it', async () => {
  const actor = userEvent.setup();
  const editor = renderNew();
  await fill(editor, actor, 'Tiêu đề', 'Kết nối VPN');
  await actor.click(editor.getByRole('combobox', { name: 'Tags' }));
  await actor.paste('vpn,');
  await fill(editor, actor, 'Nội dung', ['## Bước 1', '', 'Mở **VPN**.', '', '<script>window.__xss = 1</script>'].join('\n'));
  await actor.click(editor.getByRole('tab', { name: 'Xem trước' }));
  const preview = await editor.findByRole('article', { name: 'Xem trước bài viết' });
  expect(within(preview).getByRole('heading', { level: 3, name: 'Kết nối VPN' })).toBeInTheDocument();
  expect(within(preview).getByRole('heading', { level: 2, name: 'Bước 1' })).toBeInTheDocument();
  expect(within(preview).getByText('VPN', { selector: 'strong' })).toBeInTheDocument();
  expect(within(preview).getByText('vpn')).toBeInTheDocument();
  expect(preview.querySelector('script')).toBeNull();
  expect(preview).toHaveTextContent('<script>window.__xss = 1</script>');
});

it('says there is nothing to preview yet, and returns to the write tab when a save fails its checks', async () => {
  const actor = userEvent.setup();
  const editor = renderNew();
  await actor.click(editor.getByRole('tab', { name: 'Xem trước' }));
  expect(await editor.findByText('Chưa có nội dung để xem trước.')).toBeInTheDocument();
  await actor.click(editor.getByRole('button', { name: 'Lưu nháp' }));
  expect(await editor.findByText('Vui lòng nhập nội dung.')).toBeVisible();
  expect(editor.getByRole('tab', { name: 'Viết' })).toHaveAttribute('aria-selected', 'true');
  expect(sent).toEqual([]);
});
