import { proof } from '../../../../../tests/proof';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import { createTestWrapper } from '../../../../../tests/render';
import { server } from '../../../../../tests/mocks/server';
import { othersPublished, ownDraft, user } from '../../../../../tests/fixtures';
import { sessionStore } from '@/features/auth';
import { ArticleVisibility } from '../../model/knowledge.types';
import type { ArticleDto } from '../../model/knowledge.types';
import { useArticle } from '../../hooks/useArticle';
import { ArticleVoteControl } from './ArticleVoteControl';

const base = 'http://localhost/api/knowledge/articles';

function ArticleVoteHarness({ articleId, onReload }: { articleId: string; onReload?: () => void }) {
  const query = useArticle(articleId);
  if (!query.data) return null;
  return <ArticleVoteControl article={query.data} onReload={onReload} />;
}

function renderVoteWithArticle(roles: string[], article: ArticleDto, onReload?: () => void) {
  server.use(
    http.get('http://localhost/api/auth/me', () => HttpResponse.json({ ...user, roles })),
    http.get(`${base}/${article.id}`, () => HttpResponse.json(article)),
  );
  const { Wrapper } = createTestWrapper();
  render(<ArticleVoteHarness articleId={article.id} onReload={onReload} />, { wrapper: Wrapper });
}

beforeEach(() => {
  sessionStore.setToken(proof('C'));
});

it('casts a helpful vote and updates the displayed counts from the cache', async () => {
  const sent: unknown[] = [];
  server.use(http.put(`${base}/${othersPublished.id}/vote`, async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({ helpfulCount: 4, notHelpfulCount: 1, myVote: true });
  }));
  const article = { ...othersPublished, helpfulCount: 3, notHelpfulCount: 1, myVote: null } as ArticleDto;
  renderVoteWithArticle(['Requester'], article);
  await userEvent.click(await screen.findByRole('button', { name: /Hữu ích \(3\)/ }));
  await waitFor(() => expect(sent).toEqual([{ isHelpful: true }]));
  expect(await screen.findByRole('button', { name: /Hữu ích \(4\)/ })).toHaveAttribute('aria-pressed', 'true');
});

it('removes an existing vote when clicking the active choice', async () => {
  let deleted = false;
  server.use(http.delete(`${base}/${othersPublished.id}/vote`, () => {
    deleted = true;
    return HttpResponse.json({ helpfulCount: 0, notHelpfulCount: 1, myVote: null });
  }));
  const article = { ...othersPublished, helpfulCount: 0, notHelpfulCount: 2, myVote: false } as ArticleDto;
  renderVoteWithArticle(['Requester'], article);
  const btn = await screen.findByRole('button', { name: /Chưa hữu ích \(2\)/ });
  expect(btn).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(btn);
  await waitFor(() => expect(deleted).toBe(true));
  expect(await screen.findByRole('button', { name: /Chưa hữu ích \(1\)/ })).toHaveAttribute('aria-pressed', 'false');
});

it('hides voting on drafts and hides Internal article voting from requesters', async () => {
  renderVoteWithArticle(['Agent'], ownDraft as ArticleDto);
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Đánh giá mức độ hữu ích' })).not.toBeInTheDocument());

  renderVoteWithArticle(['Requester'], { ...othersPublished, visibility: ArticleVisibility.Internal } as ArticleDto);
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Đánh giá mức độ hữu ích' })).not.toBeInTheDocument());
});

it('shows a clear alert and reload action when vote returns 409', async () => {
  const onReload = vi.fn();
  server.use(http.put(`${base}/${othersPublished.id}/vote`, () => HttpResponse.json({ error: 'conflict' }, { status: 409 })));
  renderVoteWithArticle(['Requester'], { ...othersPublished, helpfulCount: 0, notHelpfulCount: 0, myVote: null } as ArticleDto, onReload);
  await userEvent.click(await screen.findByRole('button', { name: /Hữu ích \(0\)/ }));
  expect(await screen.findByText(/Chỉ có thể bình chọn bài viết đang ở trạng thái đã xuất bản/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
  expect(onReload).toHaveBeenCalledOnce();
});
