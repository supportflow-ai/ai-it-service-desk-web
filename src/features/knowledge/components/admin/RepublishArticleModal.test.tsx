import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { othersPublished } from '../../../../../tests/fixtures';
import { RepublishArticleModal } from './RepublishArticleModal';

it('keeps edited values and submits the initial baseRevision when article.revision changes while open', async () => {
  const actor = userEvent.setup({ delay: null });
  let sentRevision: number | undefined;
  let sentTitle: string | undefined;

  server.use(
    http.post(`http://localhost/api/knowledge/articles/${othersPublished.id}/republish`, async ({ request }) => {
      const body = await request.json() as { expectedRevision: number; title: string };
      sentRevision = body.expectedRevision;
      sentTitle = body.title;
      return HttpResponse.json({ ...othersPublished, title: body.title, revision: body.expectedRevision + 1, version: othersPublished.version + 1 });
    }),
  );

  const { Wrapper } = createTestWrapper();
  const initialArticle = { ...othersPublished, revision: 5 };
  const { rerender } = render(
    <RepublishArticleModal open article={initialArticle} onClose={() => {}} onReload={() => {}} />,
    { wrapper: Wrapper },
  );

  const titleInput = await screen.findByLabelText('Tiêu đề');
  fireEvent.change(titleInput, { target: { value: 'Tiêu đề đang sửa' } });

  // Simulate background refetch advancing article.revision while modal stays open.
  rerender(
    <RepublishArticleModal
      open
      article={{ ...initialArticle, title: 'Bản mới từ server', revision: 9 }}
      onClose={() => {}}
      onReload={() => {}}
    />,
  );

  expect(screen.getByLabelText('Tiêu đề')).toHaveValue('Tiêu đề đang sửa');

  await actor.click(screen.getByRole('button', { name: 'Xuất bản phiên bản mới' }));
  await waitFor(() => {
    expect(sentRevision).toBe(5);
    expect(sentTitle).toBe('Tiêu đề đang sửa');
  });
});

it('updates baseRevision after user clicks Tải lại on 409 while keeping edited values', async () => {
  const actor = userEvent.setup({ delay: null });
  const sentRevisions: number[] = [];
  let status = 409;

  server.use(
    http.post(`http://localhost/api/knowledge/articles/${othersPublished.id}/republish`, async ({ request }) => {
      const body = await request.json() as { expectedRevision: number; title: string };
      sentRevisions.push(body.expectedRevision);
      if (status === 409) return HttpResponse.json({ error: 'conflict' }, { status: 409 });
      return HttpResponse.json({ ...othersPublished, title: body.title, revision: body.expectedRevision + 1, version: othersPublished.version + 1 });
    }),
  );

  const { Wrapper } = createTestWrapper();
  const initialArticle = { ...othersPublished, revision: 5 };
  const view = render(
    <RepublishArticleModal open article={initialArticle} onClose={() => {}} onReload={() => {}} />,
    { wrapper: Wrapper },
  );

  const titleInput = await screen.findByLabelText('Tiêu đề');
  fireEvent.change(titleInput, { target: { value: 'Bản nháp đã sửa' } });

  await actor.click(screen.getByRole('button', { name: 'Xuất bản phiên bản mới' }));
  await actor.click(await screen.findByRole('button', { name: 'Tải lại' }));

  status = 200;
  view.rerender(
    <RepublishArticleModal open article={{ ...initialArticle, title: 'Bản mới từ server', revision: 9 }} onClose={() => {}} onReload={() => {}} />,
  );

  expect(screen.getByLabelText('Tiêu đề')).toHaveValue('Bản nháp đã sửa');
  await actor.click(screen.getByRole('button', { name: 'Xuất bản phiên bản mới' }));
  await waitFor(() => expect(sentRevisions).toEqual([5, 9]));
});
