import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page, Route } from '@playwright/test';

export const RAG_TICKET_A = '10000000-0000-0000-0000-000000000001';
export const RAG_TICKET_B = '10000000-0000-0000-0000-000000000002';
export const RAG_ARTICLE_VALID = '40000000-0000-0000-0000-000000000001';
export const RAG_ARTICLE_REVOKED = '40000000-0000-0000-0000-000000000099';

export const EVIDENCE_DIR = join(process.cwd(), 'docs', 'design', 'p6', 'P6C', 'evidence');
export const SCREENSHOT_DIR = join(process.cwd(), 'docs', 'design', 'p6', 'P6C', 'screenshots');
export const NETWORK_LOG_FILE = join(EVIDENCE_DIR, 'network-log.jsonl');
export const LAYOUT_LOG_FILE = join(EVIDENCE_DIR, 'layout-checks.jsonl');

export const XSS_ANSWER_PAYLOAD = '<img src=x onerror="window.__ragXss=(window.__ragXss||0)+1"> Khởi động lại VPN trước khi thử lại.';
export const XSS_TITLE_PAYLOAD = 'Hướng dẫn VPN <script>window.__ragXss=(window.__ragXss||0)+10</script>';
export const XSS_SNIPPET_PAYLOAD = 'Mở ứng dụng **VPN** <img src=x onerror="window.__ragXss=(window.__ragXss||0)+100"> và chọn máy chủ nội bộ.';

export interface RedactedRequestRecord {
  test: string;
  method: string;
  path: string;
  status: number | 'aborted';
  hadAuthorization: boolean;
  note?: string;
}

export interface LayoutCheckRecord {
  name: string;
  viewport: string;
  theme: 'light' | 'dark';
  scrollWidth: number;
  clientWidth: number;
  overflow: boolean;
  unexpectedErrors: string[];
  screenshot: string;
}

export function ragNoEvidencePayload() {
  return {
    outcome: 'NoEvidence',
    answer: null,
    citations: [],
    model: null,
    confidence: null,
    score: null,
    generatedAt: '2026-12-24T01:00:00Z',
  };
}

export function withValidRagArticle<T extends { id: string; title: string; content: string }>(base: T): T {
  return {
    ...base,
    id: RAG_ARTICLE_VALID,
    title: 'Hướng dẫn khắc phục lỗi VPN',
    content: '## Cấu hình cơ bản\n\nMở ứng dụng VPN, ngắt kết nối hiện tại, sau đó chọn máy chủ Hà Nội.',
  };
}

export function ragAnsweredPayload(options: {
  answer?: string;
  articleId?: string;
  title?: string;
  snippet?: string;
  section?: string | null;
  score?: number;
  model?: string;
} = {}) {
  return {
    outcome: 'Answered',
    answer: options.answer ?? 'Khởi động lại ứng dụng VPN và chọn lại máy chủ nội bộ.',
    citations: [
      {
        articleId: options.articleId ?? RAG_ARTICLE_VALID,
        title: options.title ?? 'Hướng dẫn khắc phục lỗi VPN',
        section: options.section === undefined ? 'Cấu hình cơ bản' : options.section,
        snippet: options.snippet ?? 'Mở ứng dụng VPN, ngắt kết nối hiện tại, sau đó chọn máy chủ Hà Nội.',
        score: options.score ?? 0.87,
        version: 2,
        publishedAt: '2026-11-04T08:00:00Z',
      },
    ],
    model: options.model ?? 'rag-mock-v1',
    confidence: 2,
    score: options.score ?? 0.87,
    generatedAt: '2026-12-24T01:00:00Z',
  };
}

export function appendJsonl(filePath: string, entry: unknown) {
  mkdirSync(dirname(filePath), { recursive: true });
  appendFileSync(filePath, `${JSON.stringify(entry)}\n`, 'utf8');
}

export function redactPath(rawUrl: string): string {
  const url = new URL(rawUrl);
  return `${url.pathname}${url.search}`;
}

/** Tracks redacted RAG network requests for a test without ever persisting tokens or cookies. */
export function createRagRecorder(testName: string) {
  const entries: RedactedRequestRecord[] = [];
  const record = (route: Route, status: number | 'aborted', note?: string) => {
    const request = route.request();
    const entry: RedactedRequestRecord = {
      test: testName,
      method: request.method(),
      path: redactPath(request.url()),
      status,
      hadAuthorization: Boolean(request.headers().authorization),
      ...(note ? { note } : {}),
    };
    entries.push(entry);
    appendJsonl(NETWORK_LOG_FILE, entry);
  };
  return { entries, record };
}

/** Collects unexpected console/page errors, separating deliberate HTTP fault mocks from real app bugs. */
export function attachErrorMonitor(page: Page, expectedStatuses: number[] = []) {
  const unexpectedErrors: string[] = [];
  const isExpectedHttpConsole = (text: string) =>
    text.startsWith('Failed to load resource: the server responded with a status of ')
    && expectedStatuses.some((status) => text.includes(`status of ${status}`));

  page.on('pageerror', (error) => {
    unexpectedErrors.push(`pageerror: ${error.message}`);
  });
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (isExpectedHttpConsole(text)) return;
    unexpectedErrors.push(`console.error: ${text}`);
  });
  return unexpectedErrors;
}

/**
 * Verifies horizontal overflow on pure DOM, optionally stamps a temporary mock badge
 * strictly for simulated screenshots, then captures the RAG region (or full viewport).
 */
export async function captureRagState(options: {
  page: Page;
  name: string;
  viewport: { width: number; height: number };
  theme: 'light' | 'dark';
  unexpectedErrors: string[];
  mockBadgeText?: string;
  fullPage?: boolean;
}) {
  const { page, name, viewport, theme, unexpectedErrors, mockBadgeText, fullPage = true } = options;
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  if (mockBadgeText) {
    await page.evaluate((text) => {
      const existing = document.getElementById('__p6c-mock-badge');
      if (existing) existing.remove();
      const badge = document.createElement('div');
      badge.id = '__p6c-mock-badge';
      badge.textContent = text;
      badge.style.cssText = [
        'margin: 0 0 8px 0',
        'padding: 4px 8px',
        'font-size: 11px',
        'font-weight: 700',
        'letter-spacing: 0.02em',
        'border-radius: 4px',
        'border: 1px dashed #b45309',
        'background: #fef3c7',
        'color: #78350f',
      ].join(';');
      const card = document.querySelector('.tk-ai-rag-card');
      card?.parentElement?.insertBefore(badge, card);
    }, mockBadgeText);
  }

  const fileName = `${name}-${viewport.width}x${viewport.height}-${theme}.png`;
  const filePath = join(SCREENSHOT_DIR, fileName);
  await page.screenshot({ path: filePath, fullPage });

  if (mockBadgeText) {
    await page.evaluate(() => document.getElementById('__p6c-mock-badge')?.remove());
  }

  const record: LayoutCheckRecord = {
    name,
    viewport: `${viewport.width}x${viewport.height}`,
    theme,
    scrollWidth: metrics.scrollWidth,
    clientWidth: metrics.clientWidth,
    overflow: metrics.scrollWidth > metrics.clientWidth,
    unexpectedErrors: [...unexpectedErrors],
    screenshot: `docs/design/p6/P6C/screenshots/${fileName}`,
  };
  appendJsonl(LAYOUT_LOG_FILE, record);
  return record;
}
