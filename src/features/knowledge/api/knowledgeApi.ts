import { apiClient } from '@/shared/api/apiClient';
import { ArticleStatus } from '../model/knowledge.types';
import type { ArticleDraftPayload, ArticleListFilters, PublishedSearchFilters } from '../model/knowledge.types';
import { readArticle, readArticlePage, readArticleVersions, readArticleVoteSummary, readKnowledgeTags } from './knowledgeContract';

function listParams({ status, visibility, tag, query, page, pageSize }: ArticleListFilters) {
  const trimmedTag = tag.trim();
  const trimmedQuery = query.trim();
  return {
    page,
    pageSize,
    ...(status === null ? {} : { status }),
    ...(visibility === null ? {} : { visibility }),
    ...(trimmedTag ? { tag: trimmedTag } : {}),
    ...(trimmedQuery ? { query: trimmedQuery } : {}),
  };
}

/** Endpoints of backend 28a4e4b (KnowledgeEndpoints). */
export const knowledgeApi = {
  /** An Admin gets every article, an Agent Published ones and their own. */
  async listArticles(filters: ArticleListFilters, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/knowledge/articles', { params: listParams(filters), signal });
    return readArticlePage(response.data);
  },
  /**
   * The reader search (TC-342), newest published first. Staff would also get their own drafts here,
   * so the status is always sent; for a Requester the backend ignores it and serves Public Published only.
   */
  async searchPublished(filters: PublishedSearchFilters, signal?: AbortSignal) {
    const params = listParams({ ...filters, status: ArticleStatus.Published, visibility: null });
    const response = await apiClient.get<unknown>('/knowledge/articles/search', { params, signal });
    return readArticlePage(response.data);
  },
  /** Admin: any article; Agent: Published or their own; anyone else Public Published only (else 404). */
  async getArticle(id: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/knowledge/articles/${encodeURIComponent(id)}`, { signal });
    return readArticle(response.data);
  },
  /** A new Draft (201) authored by the caller; Agent or Admin only. */
  async createDraft(payload: ArticleDraftPayload) {
    const response = await apiClient.post<unknown>('/knowledge/articles', payload);
    return readArticle(response.data);
  },
  /** Author or Admin, Draft only (else 403/409). */
  async updateDraft(id: string, payload: ArticleDraftPayload, expectedRevision: number) {
    const response = await apiClient.put<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/draft`, { ...payload, expectedRevision });
    return readArticle(response.data);
  },
  /** Author or Admin, Draft only (204). Sends expectedRevision in query. */
  async deleteDraft(id: string, expectedRevision: number) {
    await apiClient.delete(`/knowledge/articles/${encodeURIComponent(id)}`, { params: { expectedRevision } });
  },
  // Publish, archive and unarchive take the revision in the body (the backend reads it before the query).
  /** Draft → Published; author or Admin (else 403); not a Draft → 409/422. */
  async publishArticle(id: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/publish`, { expectedRevision });
    return readArticle(response.data);
  },
  /** Published → Archived; author or Admin (else 403); not Published → 409/422. */
  async archiveArticle(id: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/archive`, { expectedRevision });
    return readArticle(response.data);
  },
  /** Archived → Draft; author or Admin (else 403); stale revision or wrong state → 409. */
  async unarchiveArticle(id: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/unarchive`, { expectedRevision });
    return readArticle(response.data);
  },
  /** Published → new published version (V2+); author or Admin (else 403); stale revision → 409. */
  async republishArticle(id: string, payload: ArticleDraftPayload, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/republish`, { ...payload, expectedRevision });
    return readArticle(response.data);
  },
  /** Published version history (V1, V2, ...) for an article. */
  async getArticleVersions(id: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/versions`, { signal });
    return readArticleVersions(response.data);
  },
  /** Upserts the caller's helpful/not-helpful vote on a Published article visible to them. */
  async voteArticle(id: string, isHelpful: boolean) {
    const response = await apiClient.put<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/vote`, { isHelpful });
    return readArticleVoteSummary(response.data);
  },
  /** Removes the caller's vote on a Published article visible to them. */
  async removeArticleVote(id: string) {
    const response = await apiClient.delete<unknown>(`/knowledge/articles/${encodeURIComponent(id)}/vote`);
    return readArticleVoteSummary(response.data);
  },
  /** Available tags with article counts visible to the current caller. */
  async getTags(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/knowledge/tags', { signal });
    return readKnowledgeTags(response.data);
  },
};
