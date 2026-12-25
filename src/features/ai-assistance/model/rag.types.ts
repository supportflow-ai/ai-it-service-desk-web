import type { ConfidenceBand } from './ai.types';

/**
 * Presentation models for the RAG evidence panel (TC-229: TC-384, TC-385, TC-386).
 * OpenAPI công bố GET /tickets/{id}/rag-suggestions với kết quả hiện tại NoEvidence.
 * Các kiểu ở đây phục vụ hiển thị. Khi nối luồng workspace, adapter ánh xạ phản hồi HTTP vào các kiểu này.
 *
 * IMPORTANT:
 * - `score` values are raw model scores, NOT calibrated probabilities (Spec §11.3).
 * - The provider's failure text is never part of the view: only fixed, allowlisted messages
 *   reach the screen (TC-277).
 */

export const RagOutcome = {
  /** The model answered from retrieved evidence. */
  Answered: 'Answered',
  /** Backend trả về trạng thái chưa có bằng chứng. */
  NoEvidence: 'NoEvidence',
  /** The AI service could not be reached or failed. */
  Unavailable: 'Unavailable',
  /** The AI service did not answer in time. */
  Timeout: 'Timeout',
} as const;
export type RagOutcome = (typeof RagOutcome)[keyof typeof RagOutcome];

/** One piece of evidence: a passage of a Published knowledge article. */
export interface RagCitation {
  articleId: string;
  title: string;
  /** The heading the passage sits under; null for text before the first heading. */
  section: string | null;
  /** The passage as stored (Markdown). Shown as plain text only. */
  snippet: string;
  score: number | null;
  version: number | null;
  publishedAt: string | null;
}

export interface RagSuggestionView {
  outcome: RagOutcome;
  /** The suggested reply, plain text. Shown only together with at least one citation. */
  answer: string | null;
  citations: RagCitation[];
  /** Name of the model that wrote the answer, when the service reports it. */
  model: string | null;
  confidence: ConfidenceBand | null;
  score: number | null;
  generatedAt: string | null;
}

/** Where a citation opens: a router destination. */
export interface RagSourceLink {
  to: string;
  state?: unknown;
}

/**
 * What the evidence UI needs from the knowledge feature. The App supplies it, because
 * ai-assistance must not depend on knowledge.
 */
export interface RagSourceAdapter {
  /** The article at the cited section, or null when the citation cannot be opened (for example an invalid id). */
  link: (citation: RagCitation) => RagSourceLink | null;
  /** A passage as one tidy line of plain text, cut to `maxLength`. */
  excerpt: (markdown: string, maxLength: number) => string;
}

export type RagClientErrorKind =
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'invalid-ticket-id'
  | 'invalid-response'
  | 'timeout'
  | 'network'
  | 'unavailable';

/** Explicit client-layer state for GET /api/tickets/{id}/rag-suggestions (P6A → P6B contract). */
export type RagClientState =
  | { kind: 'disabled' }
  | { kind: 'loading' }
  | { kind: 'no-evidence'; reason: 'abstained' | 'uncited'; generatedAt: string | null }
  | { kind: 'answer'; view: RagSuggestionView; answer: string; citations: RagCitation[] }
  | { kind: 'unauthorized'; canRetry: false; message: string }
  | { kind: 'forbidden'; canRetry: false; message: string }
  | { kind: 'not-found'; canRetry: false; message: string }
  | {
    kind: 'error';
    errorKind: Exclude<RagClientErrorKind, 'unauthorized' | 'forbidden' | 'not-found'>;
    canRetry: boolean;
    message: string;
  };
