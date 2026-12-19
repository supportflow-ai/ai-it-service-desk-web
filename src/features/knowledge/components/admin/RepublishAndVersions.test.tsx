import { proof } from '../../../../../tests/proof';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { othersPublished, user } from '../../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import type { ArticleDto } from '../../model/knowledge.types';
import { RepublishArticleModal } from './RepublishArticleModal';
import { ArticleVersionHistory } from './ArticleVersionHistory';

const base = 'http://localhost/api/knowledge/articles';

beforeEach(() => {
  sessionStore.setToken(proof('C'));
  server.use(http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles: ['Admin'] })));
});

it('republishes a published article and handles 409 stale revision conflict', async () => {
  let status = 409;
  const onReload = vi.fn();
  const onClose = vi.fn();
  server.use(http.post(`${base}/${othersPublished.id}/republish`, () => {
    if (status === 409) return HttpResponse.json({ error: 'conflict' }, { status: 409 });
    return HttpResponse.json({ ...othersPublished, version: 2, revision: othersPublished.revision + 1 });
  }));

  const { Wrapper } = createTestWrapper();
  render(
    <RepublishArticleModal
      open
      article={othersPublished as ArticleDto}
      onClose={onClose}
      onReload={onReload}
    />,
    { wrapper: Wrapper },
  );

  await userEvent.click(await screen.findByRole('button', { name: 'Xuất bản phiên bản mới' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/xung đột phiên bản/i);
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();

  status = 200;
  await userEvent.click(screen.getByRole('button', { name: 'Xuất bản phiên bản mới' }));
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});

it('renders version history entries V1 and V2', async () => {
  server.use(http.get(`${base}/${othersPublished.id}/versions`, () => HttpResponse.json([
    {
      id: '11111111-1111-1111-1111-111111111111',
      articleId: othersPublished.id,
      versionNumber: 1,
      title: 'Bản đầu tiên',
      content: 'Nội dung bản V1.',
      publishedById: user.userId,
      publishedAt: '2026-11-01T10:00:00Z',
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      articleId: othersPublished.id,
      versionNumber: 2,
      title: 'Bản cập nhật V2',
      content: 'Nội dung bản V2 mới.',
      publishedById: user.userId,
      publishedAt: '2026-11-05T10:00:00Z',
    },
  ])));

  const { Wrapper } = createTestWrapper();
  render(<ArticleVersionHistory articleId={othersPublished.id} active />, { wrapper: Wrapper });
  expect(await screen.findByText('V2')).toBeInTheDocument();
  expect(screen.getByText('V1')).toBeInTheDocument();
  expect(screen.getByText('Bản cập nhật V2')).toBeInTheDocument();
  expect(screen.getByText('Mới nhất')).toBeInTheDocument();
});
