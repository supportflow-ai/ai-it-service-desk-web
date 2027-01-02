/** ArticleStatus at backend dev 1506a5b, sent as a number. */
export enum ArticleStatus {
  Draft = 0,
  Published = 1,
  Archived = 2,
}

/** ArticleVisibility at backend 28a4e4b: Public is visible to everyone when Published; Internal is staff-only. */
export enum ArticleVisibility {
  Public = 0,
  Internal = 1,
}

/** ArticleVoteSummaryDto returned by PUT/DELETE /knowledge/articles/{id}/vote. */
export interface ArticleVoteSummaryDto {
  helpfulCount: number;
  notHelpfulCount: number;
  myVote: boolean | null;
}

/** ArticleDto at backend 28a4e4b (KnowledgeEndpoints). It carries no author name. */
export interface ArticleDto {
  id: string;
  title: string;
  /** Markdown, stored as typed: the backend does not sanitize it. */
  content: string;
  status: ArticleStatus;
  authorId: string;
  /** Starts at 1 on first publish; increments when republished (V2+). */
  version: number;
  /** Sent back as expectedRevision; an outdated one is refused with 409. */
  revision: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  archivedAt: string | null;
  /** Public (0) or Internal (1). Absent only in older fixtures/payloads. */
  visibility?: ArticleVisibility;
  helpfulCount?: number;
  notHelpfulCount?: number;
  myVote?: boolean | null;
}

/** ArticleVersionDto returned by GET /knowledge/articles/{id}/versions. */
export interface ArticleVersionDto {
  id: string;
  articleId: string;
  versionNumber: number;
  title: string;
  content: string;
  publishedById: string;
  publishedAt: string;
}

export interface TagSummaryDto {
  name: string;
  articleCount: number;
}

export interface PagedArticleResult {
  items: ArticleDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

/** POST /knowledge/articles, PUT /knowledge/articles/{id}/draft and POST /knowledge/articles/{id}/republish take these fields. */
export interface ArticleDraftPayload {
  title: string;
  /** Markdown. */
  content: string;
  tags: string[];
  visibility?: ArticleVisibility;
}

/** GET /knowledge/articles: staff get every status unless one is chosen. */
export interface ArticleListFilters {
  status: ArticleStatus | null;
  visibility: ArticleVisibility | null;
  tag: string;
  query: string;
  page: number;
  pageSize: number;
}

/** GET /knowledge/articles/search as readers use it (TC-342): Published articles only, so no status or visibility filter. */
export type PublishedSearchFilters = Omit<ArticleListFilters, 'status' | 'visibility'>;

/**
 * One semantic search hit (TC-361): a passage of a Published article and how close it is to the
 * question. This is the frontend's shape: the backend has no semantic search contract yet
 * (AISD-S3-07-T03), so the client of TC-360 maps whatever it returns onto it.
 */
export interface SemanticMatch {
  articleId: string;
  title: string;
  /** The heading the passage sits under; null for text before the first heading. */
  section: string | null;
  /** The matching passage, as stored (Markdown). It is only ever shown as plain text. */
  snippet: string;
  /** Ranking score, higher is closer. Not a calibrated probability (Spec §11.3). */
  score: number;
  tags: string[];
  version: number;
  publishedAt: string;
}

/** The passages of one article, its closest first: one card per source article. */
export interface SemanticArticleGroup {
  articleId: string;
  title: string;
  tags: string[];
  version: number;
  publishedAt: string;
  best: SemanticMatch;
  others: SemanticMatch[];
}

