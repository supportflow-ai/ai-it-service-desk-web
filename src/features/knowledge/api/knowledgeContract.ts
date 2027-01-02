import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import { ArticleStatus, ArticleVisibility } from '../model/knowledge.types';
import type { ArticleDto, ArticleVersionDto, ArticleVoteSummaryDto, PagedArticleResult, TagSummaryDto } from '../model/knowledge.types';

function isCount(value: unknown, min: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min;
}

function isDateOrNull(value: unknown) {
  return value === null || typeof value === 'string';
}

function isOptionalVisibility(value: unknown): value is ArticleVisibility | undefined {
  return value === undefined || Object.values(ArticleVisibility).some((v) => typeof v === 'number' && v === value);
}

function isOptionalCount(value: unknown): value is number | undefined {
  return value === undefined || isCount(value, 0);
}

function isOptionalVote(value: unknown): value is boolean | null | undefined {
  return value === undefined || value === null || typeof value === 'boolean';
}

function isArticle(value: unknown): value is ArticleDto {
  return isRecord(value)
    && typeof value.id === 'string' && typeof value.title === 'string' && typeof value.content === 'string'
    && Object.values(ArticleStatus).some((status) => typeof status === 'number' && status === value.status)
    && typeof value.authorId === 'string'
    && isCount(value.version, 1) && isCount(value.revision, 0)
    && Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === 'string')
    && typeof value.createdAt === 'string' && typeof value.updatedAt === 'string'
    && isDateOrNull(value.publishedAt) && isDateOrNull(value.archivedAt)
    && isOptionalVisibility(value.visibility)
    && isOptionalCount(value.helpfulCount)
    && isOptionalCount(value.notHelpfulCount)
    && isOptionalVote(value.myVote);
}

export function readArticle(value: unknown): ArticleDto {
  if (!isArticle(value)) throw new AppError('Phản hồi bài viết không hợp lệ.', 'invalid-response');
  return value;
}

export function readArticleVoteSummary(value: unknown): ArticleVoteSummaryDto {
  if (!isRecord(value)
    || !isCount(value.helpfulCount, 0)
    || !isCount(value.notHelpfulCount, 0)
    || !(value.myVote === null || typeof value.myVote === 'boolean')) {
    throw new AppError('Phản hồi bình chọn bài viết không hợp lệ.', 'invalid-response');
  }
  return { helpfulCount: value.helpfulCount, notHelpfulCount: value.notHelpfulCount, myVote: value.myVote };
}

export function readArticlePage(value: unknown): PagedArticleResult {
  if (!isRecord(value) || !Array.isArray(value.items) || !value.items.every(isArticle)
    || !isCount(value.page, 1) || !isCount(value.pageSize, 1)
    || !isCount(value.totalCount, 0) || !isCount(value.totalPages, 0)) {
    throw new AppError('Phản hồi danh sách bài viết không hợp lệ.', 'invalid-response');
  }
  return { items: value.items, page: value.page, pageSize: value.pageSize, totalCount: value.totalCount, totalPages: value.totalPages };
}

function isArticleVersion(value: unknown): value is ArticleVersionDto {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.articleId === 'string'
    && isCount(value.versionNumber, 1)
    && typeof value.title === 'string'
    && typeof value.content === 'string'
    && typeof value.publishedById === 'string'
    && typeof value.publishedAt === 'string';
}

export function readArticleVersions(value: unknown): ArticleVersionDto[] {
  if (!Array.isArray(value) || !value.every(isArticleVersion)) {
    throw new AppError('Phản hồi lịch sử phiên bản bài viết không hợp lệ.', 'invalid-response');
  }
  return value;
}

function isTagSummary(value: unknown): value is TagSummaryDto {
  return isRecord(value)
    && typeof value.name === 'string'
    && isCount(value.articleCount, 0);
}

export function readKnowledgeTags(value: unknown): TagSummaryDto[] {
  if (!Array.isArray(value) || !value.every(isTagSummary)) {
    throw new AppError('Phản hồi danh sách tag không hợp lệ.', 'invalid-response');
  }
  return value;
}
