import {
  apiLogin,
  apiUrl,
  authHeaders,
  e2eLabel,
  expect,
  RUN_ID,
  test,
} from './fixtures.live';

interface ArticleDto {
  id: string;
  title: string;
  content: string;
  status: number;
  authorId: string;
  version: number;
  revision: number;
  tags: string[];
  publishedAt: string | null;
  archivedAt: string | null;
}

interface PagedArticleResult {
  items: ArticleDto[];
  page: number;
  pageSize: number;
  totalCount: number;
}

interface ArticleVersionDto {
  id: string;
  articleId: string;
  versionNumber: number;
  title: string;
  content: string;
  publishedById: string;
  publishedAt: string;
}

interface TagSummaryDto {
  name: string;
  articleCount: number;
}

test.describe('GĐ 2 — Live Full-Stack: Knowledge Base', () => {
  test('01. live-kb-draft-crud: tạo nháp, sửa nháp kiểm expectedRevision và chặn stale 409', async ({ request }) => {
    const agent = await apiLogin(request, 'agent');
    const title = e2eLabel('Bản nháp hướng dẫn VPN');

    const createRes = await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(agent.token),
      data: {
        title,
        content: 'Nội dung bản nháp V1 cho hướng dẫn kết nối VPN.',
        tags: [`kb-${RUN_ID}`.toLowerCase()],
      },
    });
    expect(createRes.status()).toBe(201);
    const draft = (await createRes.json()) as ArticleDto;
    expect(draft.status).toBe(0);
    expect(draft.revision).toBeGreaterThanOrEqual(1);

    const updatedTitle = e2eLabel('Bản nháp hướng dẫn VPN (đã sửa)');
    const updateRes = await request.put(apiUrl(`/api/knowledge/articles/${draft.id}/draft`), {
      headers: authHeaders(agent.token),
      data: {
        title: updatedTitle,
        content: 'Nội dung đã cập nhật với revision hợp lệ.',
        tags: [`kb-${RUN_ID}`.toLowerCase()],
        expectedRevision: draft.revision,
      },
    });
    expect(updateRes.status()).toBe(200);
    const updated = (await updateRes.json()) as ArticleDto;
    expect(updated.title).toBe(updatedTitle);
    expect(updated.revision).toBeGreaterThan(draft.revision);

    // Gửi lại revision cũ -> 409 Conflict
    const staleRes = await request.put(apiUrl(`/api/knowledge/articles/${draft.id}/draft`), {
      headers: authHeaders(agent.token),
      data: {
        title: 'Ghi đè cũ',
        content: 'Không được ghi đè.',
        tags: [],
        expectedRevision: draft.revision,
      },
    });
    expect(staleRes.status()).toBe(409);
  });

  test('02. live-kb-publish-read: xuất bản V1 rồi Requester tìm thấy và đọc được chi tiết', async ({ request }) => {
    const agent = await apiLogin(request, 'agent');
    const requester = await apiLogin(request, 'requester');
    const keyword = `VPNGUIDE_${RUN_ID}`;
    const title = e2eLabel(`Hướng dẫn ${keyword}`);

    const draft = (await (await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(agent.token),
      data: {
        title,
        content: `Các bước khắc phục sự cố ${keyword} trên Windows 11.`,
        tags: [`pub-${RUN_ID}`.toLowerCase()],
      },
    })).json()) as ArticleDto;

    const pubRes = await request.post(apiUrl(`/api/knowledge/articles/${draft.id}/publish`), {
      headers: authHeaders(agent.token),
      data: { expectedRevision: draft.revision },
    });
    expect(pubRes.status()).toBe(200);
    const published = (await pubRes.json()) as ArticleDto;
    expect(published.status).toBe(1);
    expect(published.version).toBe(1);

    const searchRes = await request.get(
      apiUrl(`/api/knowledge/articles/search?query=${encodeURIComponent(keyword)}&page=1&pageSize=10`),
      { headers: authHeaders(requester.token) },
    );
    expect(searchRes.status()).toBe(200);
    const search = (await searchRes.json()) as PagedArticleResult;
    expect(search.items.some((a) => a.id === draft.id)).toBe(true);

    const detailRes = await request.get(apiUrl(`/api/knowledge/articles/${draft.id}`), {
      headers: authHeaders(requester.token),
    });
    expect(detailRes.status()).toBe(200);
    const detail = (await detailRes.json()) as ArticleDto;
    expect(detail.title).toBe(title);
  });

  test('03. live-kb-republish-versions: tái xuất bản V2 giữ nguyên snapshot V1 trong /versions', async ({ request }) => {
    const agent = await apiLogin(request, 'agent');
    const v1Title = e2eLabel('KB Phiên bản 1');
    const v2Title = e2eLabel('KB Phiên bản 2');

    const draft = (await (await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(agent.token),
      data: {
        title: v1Title,
        content: 'Nội dung gốc phiên bản 1.',
        tags: [`ver-${RUN_ID}`.toLowerCase()],
      },
    })).json()) as ArticleDto;

    const published = (await (await request.post(apiUrl(`/api/knowledge/articles/${draft.id}/publish`), {
      headers: authHeaders(agent.token),
      data: { expectedRevision: draft.revision },
    })).json()) as ArticleDto;

    const repubRes = await request.post(apiUrl(`/api/knowledge/articles/${draft.id}/republish`), {
      headers: authHeaders(agent.token),
      data: {
        title: v2Title,
        content: 'Nội dung cập nhật phiên bản 2.',
        tags: [`ver-${RUN_ID}`.toLowerCase()],
        expectedRevision: published.revision,
      },
    });
    expect(repubRes.status()).toBe(200);
    const v2 = (await repubRes.json()) as ArticleDto;
    expect(v2.version).toBe(2);
    expect(v2.title).toBe(v2Title);

    const versionsRes = await request.get(apiUrl(`/api/knowledge/articles/${draft.id}/versions`), {
      headers: authHeaders(agent.token),
    });
    expect(versionsRes.status()).toBe(200);
    const versions = (await versionsRes.json()) as ArticleVersionDto[];
    expect(versions.length).toBeGreaterThanOrEqual(2);
    expect(versions.some((v) => v.versionNumber === 1 && v.title === v1Title)).toBe(true);
    expect(versions.some((v) => v.versionNumber === 2 && v.title === v2Title)).toBe(true);
  });

  test('04. live-kb-archive-hide: lưu trữ bài viết ẩn khỏi Requester nhưng Admin/Agent vẫn xem được', async ({ request }) => {
    const agent = await apiLogin(request, 'agent');
    const admin = await apiLogin(request, 'admin');
    const requester = await apiLogin(request, 'requester');
    const keyword = `ARCHKEY_${RUN_ID}`;

    const draft = (await (await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(agent.token),
      data: {
        title: e2eLabel(`Bài viết lưu trữ ${keyword}`),
        content: `Nội dung sẽ lưu trữ ${keyword}.`,
        tags: [`arch-${RUN_ID}`.toLowerCase()],
      },
    })).json()) as ArticleDto;

    const published = (await (await request.post(apiUrl(`/api/knowledge/articles/${draft.id}/publish`), {
      headers: authHeaders(agent.token),
      data: { expectedRevision: draft.revision },
    })).json()) as ArticleDto;

    const archiveRes = await request.post(apiUrl(`/api/knowledge/articles/${draft.id}/archive`), {
      headers: authHeaders(agent.token),
      data: { expectedRevision: published.revision },
    });
    expect(archiveRes.status()).toBe(200);
    const archived = (await archiveRes.json()) as ArticleDto;
    expect(archived.status).toBe(2);

    // Biến mất khỏi search công khai của Requester
    const reqSearch = (await (await request.get(
      apiUrl(`/api/knowledge/articles/search?query=${encodeURIComponent(keyword)}&page=1&pageSize=10`),
      { headers: authHeaders(requester.token) },
    )).json()) as PagedArticleResult;
    expect(reqSearch.items.some((a) => a.id === draft.id)).toBe(false);

    // Admin vẫn đọc được chi tiết lịch sử
    const adminDetail = await request.get(apiUrl(`/api/knowledge/articles/${draft.id}`), {
      headers: authHeaders(admin.token),
    });
    expect(adminDetail.status()).toBe(200);
  });

  test('05. live-kb-draft-isolation: Requester không thể đọc bài nháp qua ID hoặc search', async ({ request }) => {
    const agent = await apiLogin(request, 'agent');
    const requester = await apiLogin(request, 'requester');
    const keyword = `SECRET_DRAFT_${RUN_ID}`;

    const draft = (await (await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(agent.token),
      data: {
        title: e2eLabel(`Nháp riêng ${keyword}`),
        content: 'Nội dung chưa xuất bản.',
        tags: [],
      },
    })).json()) as ArticleDto;

    const directRead = await request.get(apiUrl(`/api/knowledge/articles/${draft.id}`), {
      headers: authHeaders(requester.token),
    });
    expect([403, 404]).toContain(directRead.status());

    const search = (await (await request.get(
      apiUrl(`/api/knowledge/articles/search?query=${encodeURIComponent(keyword)}&page=1&pageSize=10`),
      { headers: authHeaders(requester.token) },
    )).json()) as PagedArticleResult;
    expect(search.items.some((a) => a.id === draft.id)).toBe(false);
  });

  test('06. live-kb-escape-search-tags: ký tự SQL (%, _) không làm bung kết quả và lọc đúng tag', async ({ request }) => {
    const agent = await apiLogin(request, 'agent');
    const requester = await apiLogin(request, 'requester');
    const uniqueTag = `e2etag-${RUN_ID}`.toLowerCase();

    const draft = (await (await request.post(apiUrl('/api/knowledge/articles'), {
      headers: authHeaders(agent.token),
      data: {
        title: e2eLabel('Bài kiểm tra tag và escape'),
        content: 'Bài viết chỉ chứa ký tự thường không có dấu phần trăm.',
        tags: [uniqueTag],
      },
    })).json()) as ArticleDto;

    expect((await request.post(apiUrl(`/api/knowledge/articles/${draft.id}/publish`), {
      headers: authHeaders(agent.token),
      data: { expectedRevision: draft.revision },
    })).status()).toBe(200);

    // Ký tự wildcard SQL % và _ không được match bài viết thường
    const pctSearch = (await (await request.get(
      apiUrl(`/api/knowledge/articles/search?query=${encodeURIComponent('%_%')}&page=1&pageSize=10`),
      { headers: authHeaders(requester.token) },
    )).json()) as PagedArticleResult;
    expect(pctSearch.items.some((a) => a.id === draft.id)).toBe(false);

    // Lọc đúng theo tag
    const tagSearch = (await (await request.get(
      apiUrl(`/api/knowledge/articles/search?tag=${encodeURIComponent(uniqueTag)}&page=1&pageSize=10`),
      { headers: authHeaders(requester.token) },
    )).json()) as PagedArticleResult;
    expect(tagSearch.items.some((a) => a.id === draft.id)).toBe(true);

    // Tag xuất hiện trong /api/knowledge/tags
    const tagsRes = await request.get(apiUrl('/api/knowledge/tags'), {
      headers: authHeaders(requester.token),
    });
    expect(tagsRes.status()).toBe(200);
    const tags = (await tagsRes.json()) as TagSummaryDto[];
    expect(tags.some((t) => t.name.toLowerCase() === uniqueTag)).toBe(true);
  });
});
