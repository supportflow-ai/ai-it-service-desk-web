/** Version and publication date of the cited article, for the lines under a citation. */
export function formatEvidenceDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatGeneratedAt(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function skipSpaces(text: string, from: number): number {
  let index = from;
  while (index < text.length && (text[index] === ' ' || text[index] === '\t')) index += 1;
  return index;
}

function consumeHeadingPrefix(line: string, from: number): number | null {
  let index = from;
  while (index < line.length && line[index] === '#' && index - from < 6) index += 1;
  const hashCount = index - from;
  if (hashCount === 0 || (line[index] !== ' ' && line[index] !== '\t')) return null;
  return skipSpaces(line, index);
}

function stripHeadingMarkersFromLine(line: string): string {
  const startAfterSpaces = skipSpaces(line, 0);
  const afterLeading = consumeHeadingPrefix(line, startAfterSpaces);
  let cursor = afterLeading ?? 0;
  let result = '';

  while (cursor < line.length) {
    const markerIndex = line.indexOf(': #', cursor);
    if (markerIndex === -1) {
      result += line.slice(cursor);
      break;
    }
    const afterInline = consumeHeadingPrefix(line, markerIndex + 2);
    if (afterInline === null) {
      result += line.slice(cursor, markerIndex + 3);
      cursor = markerIndex + 3;
    } else {
      result += line.slice(cursor, markerIndex + 2);
      cursor = afterInline;
    }
  }
  return result;
}

/** Strips Markdown heading markers (`#`..`###### `) at line starts and right after `: ` while keeping plain text. */
export function stripMarkdownHeadings(text: string): string {
  return text.split('\n').map(stripHeadingMarkersFromLine).join('\n');
}
