import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { articlePage, othersPublished, ownDraft } from '../../../../tests/fixtures';
import { ArticleStatus, ArticleVisibility } from '../model/knowledge.types';
import { knowledgeApi } from './knowledgeApi';

const listUrl = 'http://localhost/api/knowledge/articles';
const filters = { status: null, visibility: null, tag: '', query: '', page: 1, pageSize: 10 };

it('sends the list filters, trimmed, and omits the ones that are not set', async () => {
  const seen: Record<string, string>[] = [];
  server.use(http.get(listUrl, ({ request }) => {
    seen.push(Object.fromEntries(new URL(request.url).searchParams));
    return HttpResponse.json(articlePage([ownDraft]));
  }));
  await knowledgeApi.listArticles(filters);
  await knowledgeApi.listArticles({ status: ArticleStatus.Draft, visibility: ArticleVisibility.Internal, tag: ' vpn ', query: ' mật khẩu ', page: 2, pageSize: 20 });
  await knowledgeApi.listArticles({ ...filters, status: ArticleStatus.Published, visibility: ArticleVisibility.Public, tag: '   ' });
  expect(seen).toEqual([
    { page: '1', pageSize: '10' },
    { page: '2', pageSize: '20', status: '0', visibility: '1', tag: 'vpn', query: 'mật khẩu' },
    { page: '1', pageSize: '10', status: '1', visibility: '0' },
  ]);
});

it('reads the article page the backend returns', async () => {
  server.use(http.get(listUrl, () => HttpResponse.json(articlePage([ownDraft, othersPublished], 12))));
  const result = await knowledgeApi.listArticles(filters);
  expect(result.items.map((item) => item.id)).toEqual([ownDraft.id, othersPublished.id]);
  expect(result).toMatchObject({ page: 1, pageSize: 10, totalCount: 12, totalPages: 2 });
});

it.each([
  ['an unknown status', { ...ownDraft, status: 5 }],
  ['a string status', { ...ownDraft, status: 'Draft' }],
  ['a missing revision', { ...ownDraft, revision: undefined }],
  ['tags that are not strings', { ...ownDraft, tags: [1] }],
  ['a version below 1', { ...ownDraft, version: 0 }],
  ['a missing publishedAt', { ...ownDraft, publishedAt: undefined }],
])('rejects an article with %s', async (_, article) => {
  server.use(http.get(listUrl, () => HttpResponse.json(articlePage([article]))));
  await expect(knowledgeApi.listArticles(filters)).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('rejects a page without paging metadata', async () => {
  server.use(http.get(listUrl, () => HttpResponse.json({ items: [ownDraft] })));
  await expect(knowledgeApi.listArticles(filters)).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('reads one article, and creates and updates drafts with the backend payloads', async () => {
  const sent: { method: string; path: string; body: unknown }[] = [];
  const record = async (request: Request) => {
    sent.push({ method: request.method, path: new URL(request.url).pathname, body: request.method === 'GET' ? null : await request.json() });
  };
  server.use(
    http.get(`${listUrl}/${ownDraft.id}`, async ({ request }) => { await record(request); return HttpResponse.json(ownDraft); }),
    http.post(listUrl, async ({ request }) => { await record(request); return HttpResponse.json(ownDraft, { status: 201 }); }),
    http.put(`${listUrl}/${ownDraft.id}/draft`, async ({ request }) => { await record(request); return HttpResponse.json({ ...ownDraft, revision: 22 }); }),
  );
  const payload = { title: 'Kết nối VPN', content: 'Mở ứng dụng VPN rồi đăng nhập.', tags: ['vpn'] };
  expect((await knowledgeApi.getArticle(ownDraft.id)).id).toBe(ownDraft.id);
  expect((await knowledgeApi.createDraft(payload)).status).toBe(ArticleStatus.Draft);
  expect((await knowledgeApi.updateDraft(ownDraft.id, payload, 21)).revision).toBe(22);
  expect(sent).toEqual([
    { method: 'GET', path: `/api/knowledge/articles/${ownDraft.id}`, body: null },
    { method: 'POST', path: '/api/knowledge/articles', body: payload },
    { method: 'PUT', path: `/api/knowledge/articles/${ownDraft.id}/draft`, body: { ...payload, expectedRevision: 21 } },
  ]);
});

it('publishes and archives with the revision in the body', async () => {
  const sent: { path: string; body: unknown }[] = [];
  server.use(http.post(`${listUrl}/:id/:action`, async ({ request }) => {
    sent.push({ path: new URL(request.url).pathname, body: await request.json() });
    return HttpResponse.json(othersPublished);
  }));
  await knowledgeApi.publishArticle(ownDraft.id, 21);
  await knowledgeApi.archiveArticle(othersPublished.id, 30);
  expect(sent).toEqual([
    { path: `/api/knowledge/articles/${ownDraft.id}/publish`, body: { expectedRevision: 21 } },
    { path: `/api/knowledge/articles/${othersPublished.id}/archive`, body: { expectedRevision: 30 } },
  ]);
});

it('republishes a published article with payload and expectedRevision', async () => {
  let seen: { path: string; body: unknown } | null = null;
  server.use(http.post(`${listUrl}/${othersPublished.id}/republish`, async ({ request }) => {
    seen = { path: new URL(request.url).pathname, body: await request.json() };
    return HttpResponse.json({ ...othersPublished, version: 2, revision: 31 });
  }));
  const payload = { title: 'Kết nối VPN v2', content: 'Hướng dẫn cập nhật mới nhất.', tags: ['vpn'] };
  const result = await knowledgeApi.republishArticle(othersPublished.id, payload, 30);
  expect(result.version).toBe(2);
  expect(result.revision).toBe(31);
  expect(seen).toEqual({
    path: `/api/knowledge/articles/${othersPublished.id}/republish`,
    body: { ...payload, expectedRevision: 30 },
  });
});

it('reads and validates article version history', async () => {
  const versions = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      articleId: othersPublished.id,
      versionNumber: 1,
      title: 'Kết nối VPN',
      content: 'Phiên bản đầu tiên.',
      publishedById: '22222222-2222-2222-2222-222222222222',
      publishedAt: '2026-11-03T10:00:00Z',
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      articleId: othersPublished.id,
      versionNumber: 2,
      title: 'Kết nối VPN v2',
      content: 'Phiên bản cập nhật.',
      publishedById: '22222222-2222-2222-2222-222222222222',
      publishedAt: '2026-11-05T10:00:00Z',
    },
  ];
  server.use(http.get(`${listUrl}/${othersPublished.id}/versions`, () => HttpResponse.json(versions)));
  const result = await knowledgeApi.getArticleVersions(othersPublished.id);
  expect(result).toHaveLength(2);
  expect(result[1]?.versionNumber).toBe(2);

  server.use(http.get(`${listUrl}/${othersPublished.id}/versions`, () => HttpResponse.json({ bad: true })));
  await expect(knowledgeApi.getArticleVersions(othersPublished.id)).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('validates optional visibility and vote fields on ArticleDto', async () => {
  server.use(http.get(listUrl, () => HttpResponse.json(articlePage([{ ...ownDraft, visibility: 9 }]))));
  await expect(knowledgeApi.listArticles(filters)).rejects.toMatchObject({ kind: 'invalid-response' });
  server.use(http.get(listUrl, () => HttpResponse.json(articlePage([{ ...ownDraft, helpfulCount: -1 }]))));
  await expect(knowledgeApi.listArticles(filters)).rejects.toMatchObject({ kind: 'invalid-response' });
  server.use(http.get(listUrl, () => HttpResponse.json(articlePage([{ ...ownDraft, myVote: 'yes' }]))));
  await expect(knowledgeApi.listArticles(filters)).rejects.toMatchObject({ kind: 'invalid-response' });
});

it('unarchives an archived article and deletes a draft with expectedRevision', async () => {
  const calls: string[] = [];
  server.use(
    http.post(`${listUrl}/${othersPublished.id}/unarchive`, async ({ request }) => {
      calls.push(`POST unarchive ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ ...othersPublished, status: ArticleStatus.Draft, archivedAt: null, revision: 31 });
    }),
    http.delete(`${listUrl}/${ownDraft.id}`, ({ request }) => {
      calls.push(`DELETE draft ?${new URL(request.url).searchParams.toString()}`);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const restored = await knowledgeApi.unarchiveArticle(othersPublished.id, 30);
  expect(restored.status).toBe(ArticleStatus.Draft);
  await knowledgeApi.deleteDraft(ownDraft.id, 21);
  expect(calls).toEqual([
    'POST unarchive {"expectedRevision":30}',
    'DELETE draft ?expectedRevision=21',
  ]);
});

it('votes and removes a vote on an article and validates the summary payload', async () => {
  const calls: string[] = [];
  server.use(
    http.put(`${listUrl}/${othersPublished.id}/vote`, async ({ request }) => {
      calls.push(`PUT ${JSON.stringify(await request.json())}`);
      return HttpResponse.json({ helpfulCount: 3, notHelpfulCount: 1, myVote: true });
    }),
    http.delete(`${listUrl}/${othersPublished.id}/vote`, () => {
      calls.push('DELETE');
      return HttpResponse.json({ helpfulCount: 2, notHelpfulCount: 1, myVote: null });
    }),
  );
  expect(await knowledgeApi.voteArticle(othersPublished.id, true)).toEqual({ helpfulCount: 3, notHelpfulCount: 1, myVote: true });
  expect(await knowledgeApi.removeArticleVote(othersPublished.id)).toEqual({ helpfulCount: 2, notHelpfulCount: 1, myVote: null });
  expect(calls).toEqual(['PUT {"isHelpful":true}', 'DELETE']);

  server.use(http.put(`${listUrl}/${othersPublished.id}/vote`, () => HttpResponse.json({ helpfulCount: 'bad', notHelpfulCount: 0, myVote: null })));
  await expect(knowledgeApi.voteArticle(othersPublished.id, true)).rejects.toMatchObject({ kind: 'invalid-response' });
});
