import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionStore, useAuth } from '@/features/auth';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { knowledgeApi } from '../api/knowledgeApi';
import { knowledgeKeys } from '../api/knowledgeQueries';
import type { ArticleDraftPayload, ArticleDto, ArticleVoteSummaryDto } from '../model/knowledge.types';

interface ArticleWriteOptions<TVariables> {
  /** The article written to; `new` for a create. */
  articleId: string;
  action: string;
  write: (variables: TVariables) => Promise<ArticleDto>;
  /** Keep existing vote stats when mutation response comes from ArticleDtoMapper without vote projection. */
  preserveVotes?: boolean;
}

/**
 * The one write path for articles: never retried, a response from an ended session is discarded,
 * the article returned replaces its cached copy and every list is refreshed. A 404 refreshes the
 * article so its page shows that it is gone.
 */
export function useArticleWrite<TVariables>({ articleId, action, write, preserveVotes = false }: ArticleWriteOptions<TVariables>) {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...knowledgeKeys.writes(sessionVersion, articleId), action],
    mutationFn: async (variables: TVariables) => {
      const article = await write(variables);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return article;
    },
    retry: false,
    onSuccess: (article) => {
      const detailKey = knowledgeKeys.detail(sessionVersion, article.id);
      if (preserveVotes) {
        const previous = queryClient.getQueryData<ArticleDto>(detailKey);
        queryClient.setQueryData<ArticleDto>(detailKey, previous ? {
          ...article,
          helpfulCount: previous.helpfulCount ?? article.helpfulCount,
          notHelpfulCount: previous.notHelpfulCount ?? article.notHelpfulCount,
          myVote: previous.myVote !== undefined ? previous.myVote : article.myVote,
        } : article);
      } else {
        queryClient.setQueryData(detailKey, article);
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: knowledgeKeys.lists(sessionVersion) }),
        queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(sessionVersion, article.id) }),
      ]);
    },
    onError: (error) => {
      if (normalizeError(error).status !== 404) return;
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.detail(sessionVersion, articleId) });
    },
  });
}

export function useCreateArticle() {
  return useArticleWrite({ articleId: 'new', action: 'create', write: (payload: ArticleDraftPayload) => knowledgeApi.createDraft(payload) });
}

export function usePublishArticle(articleId: string) {
  return useArticleWrite({ articleId, action: 'publish', write: (expectedRevision: number) => knowledgeApi.publishArticle(articleId, expectedRevision) });
}

export function useArchiveArticle(articleId: string) {
  return useArticleWrite({
    articleId,
    action: 'archive',
    preserveVotes: true,
    write: (expectedRevision: number) => knowledgeApi.archiveArticle(articleId, expectedRevision),
  });
}

export function useUnarchiveArticle(articleId: string) {
  return useArticleWrite({
    articleId,
    action: 'unarchive',
    preserveVotes: true,
    write: (expectedRevision: number) => knowledgeApi.unarchiveArticle(articleId, expectedRevision),
  });
}

export function useDeleteDraft(articleId: string) {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...knowledgeKeys.writes(sessionVersion, articleId), 'delete-draft'],
    mutationFn: async (expectedRevision: number) => {
      await knowledgeApi.deleteDraft(articleId, expectedRevision);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
    },
    retry: false,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: knowledgeKeys.detail(sessionVersion, articleId) });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: knowledgeKeys.lists(sessionVersion) }),
        queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(sessionVersion, articleId) }),
      ]);
    },
    onError: (error) => {
      if (normalizeError(error).status !== 404) return;
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.detail(sessionVersion, articleId) });
    },
  });
}

interface UpdateDraftVariables {
  payload: ArticleDraftPayload;
  expectedRevision: number;
}

export function useUpdateDraft(articleId: string) {
  return useArticleWrite({
    articleId,
    action: 'update-draft',
    write: ({ payload, expectedRevision }: UpdateDraftVariables) => knowledgeApi.updateDraft(articleId, payload, expectedRevision),
  });
}

export function useRepublishArticle(articleId: string) {
  return useArticleWrite({
    articleId,
    action: 'republish',
    preserveVotes: true,
    write: ({ payload, expectedRevision }: UpdateDraftVariables) => knowledgeApi.republishArticle(articleId, payload, expectedRevision),
  });
}

/** Upsert (`boolean`) or remove (`null`) the caller's helpful vote on a Published article. */
export function useVoteArticle(articleId: string) {
  const { sessionVersion } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['knowledge', sessionVersion, 'vote', articleId],
    mutationFn: async (isHelpful: boolean | null): Promise<ArticleVoteSummaryDto> => {
      const summary = isHelpful === null
        ? await knowledgeApi.removeArticleVote(articleId)
        : await knowledgeApi.voteArticle(articleId, isHelpful);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return summary;
    },
    retry: false,
    onSuccess: (summary) => {
      queryClient.setQueryData<ArticleDto>(knowledgeKeys.detail(sessionVersion, articleId), (prev) => (
        prev ? { ...prev, ...summary } : prev
      ));
      return queryClient.invalidateQueries({ queryKey: knowledgeKeys.lists(sessionVersion) });
    },
    onError: (error) => {
      const status = normalizeError(error).status;
      if (status !== 404 && status !== 409) return;
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.detail(sessionVersion, articleId) });
    },
  });
}
