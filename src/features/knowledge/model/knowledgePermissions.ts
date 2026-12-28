import { hasAnyRole } from '@/features/auth';
import type { User } from '@/features/auth';
import { ArticleStatus, ArticleVisibility } from './knowledge.types';
import type { ArticleDto } from './knowledge.types';

// UI eligibility only: the backend checks every request (KnowledgeEndpoints and the Knowledge use
// cases at 28a4e4b). The rules are mapped in docs/architecture/knowledge-ui-access-map.md.

type ArticleFacts = Pick<ArticleDto, 'status' | 'authorId' | 'visibility'>;

function isAdmin(user: User) {
  return hasAnyRole(user.roles, ['Admin']);
}

/** The admin list, create and the editorial actions need Agent or Admin (RequireAgent). */
export function canManageKnowledge(user: User | null) {
  return !!user && hasAnyRole(user.roles, ['Agent', 'Admin']);
}

export function isArticleAuthor(user: User | null, article: Pick<ArticleDto, 'authorId'>) {
  return !!user && article.authorId === user.userId;
}

/**
 * UpdateDraftArticleUseCase: the author (an Agent) or an Admin, and only while the article is a
 * Draft; anything else is refused with 403 or 422.
 */
export function canEditArticle(user: User | null, article: ArticleFacts) {
  if (!canManageKnowledge(user) || article.status !== ArticleStatus.Draft) return false;
  return !!user && (isAdmin(user) || isArticleAuthor(user, article));
}

function mayChangeLifecycle(user: User | null, article: ArticleFacts) {
  return canManageKnowledge(user) && !!user && (isAdmin(user) || isArticleAuthor(user, article));
}

/**
 * PublishArticleUseCase: the author (an Agent) or an Admin, from Draft only. The team contract
 * (KB-05) would leave this to Admin by default; TC-330 has not decided, so the UI follows the code.
 */
export function canPublishArticle(user: User | null, article: ArticleFacts) {
  return article.status === ArticleStatus.Draft && mayChangeLifecycle(user, article);
}

/** ArchiveArticleUseCase: the author (an Agent) or an Admin, from Published only (KB-06, same open question). */
export function canArchiveArticle(user: User | null, article: ArticleFacts) {
  return article.status === ArticleStatus.Published && mayChangeLifecycle(user, article);
}

/** RepublishArticleUseCase: the author (an Agent) or an Admin, from Published only. */
export function canRepublishArticle(user: User | null, article: ArticleFacts) {
  return article.status === ArticleStatus.Published && mayChangeLifecycle(user, article);
}

/** UnarchiveArticleUseCase: the author (an Agent) or an Admin, from Archived only (restores to Draft). */
export function canUnarchiveArticle(user: User | null, article: ArticleFacts) {
  return article.status === ArticleStatus.Archived && mayChangeLifecycle(user, article);
}

/** DeleteDraftArticleUseCase: the author (an Agent) or an Admin, from Draft only. */
export function canDeleteDraftArticle(user: User | null, article: ArticleFacts) {
  return article.status === ArticleStatus.Draft && mayChangeLifecycle(user, article);
}

/** VoteArticleUseCase: any signed-in user may vote on Published articles they can read (Internal is staff-only). */
export function canVoteArticle(user: User | null, article: ArticleFacts) {
  if (!user || article.status !== ArticleStatus.Published) return false;
  if (article.visibility === ArticleVisibility.Internal && !canManageKnowledge(user)) return false;
  return true;
}

/**
 * GetArticleDetail: an Admin reads every article; an Agent reads Published ones and their own;
 * anyone else Public Published ones only.
 */
export function canOpenArticle(user: User | null, article: ArticleFacts) {
  if (!user) return false;
  if (isAdmin(user)) return true;
  if (canManageKnowledge(user) && isArticleAuthor(user, article)) return true;
  if (article.status !== ArticleStatus.Published) return false;
  return article.visibility !== ArticleVisibility.Internal || canManageKnowledge(user);
}
