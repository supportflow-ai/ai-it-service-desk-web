import { formatTicketStatusLabel } from '@/shared/lib/ticketStatusLabels';

interface CsvField {
  raw: string;
  value: string;
}

interface CsvRow {
  fields: CsvField[];
  eol: string;
}

const utf8Decoder = new TextDecoder('utf-8', { ignoreBOM: true });
const FORMULA_PREFIXES = new Set(['=', '+', '-', '@', '\t', '\r']);

function escapeCsvField(value: string): string {
  if (!value) return '';
  const safe = FORMULA_PREFIXES.has(value[0] ?? '') ? `'${value}` : value;
  return /[,"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Single-pass RFC 4180 parser preserving raw fields and line endings; returns null on unclosed quotes. */
function parseCsvRows(body: string): CsvRow[] | null {
  const rows: CsvRow[] = [];
  let index = 0;

  while (index < body.length) {
    const fields: CsvField[] = [];
    let eol = '';

    while (true) {
      const start = index;
      let value = '';

      if (body[index] === '"') {
        index += 1;
        let closed = false;
        while (index < body.length) {
          const ch = body[index];
          if (ch === '"') {
            if (body[index + 1] === '"') {
              value += '"';
              index += 2;
            } else {
              index += 1;
              closed = true;
              break;
            }
          } else {
            value += ch;
            index += 1;
          }
        }
        if (!closed) return null;
        if (index < body.length && body[index] !== ',' && body[index] !== '\r' && body[index] !== '\n') {
          return null;
        }
        fields.push({ raw: body.slice(start, index), value });
      } else {
        while (index < body.length && body[index] !== ',' && body[index] !== '\r' && body[index] !== '\n') {
          index += 1;
        }
        value = body.slice(start, index);
        fields.push({ raw: value, value });
      }

      if (body[index] === ',') {
        index += 1;
        continue;
      }
      if (body[index] === '\r' && body[index + 1] === '\n') {
        eol = '\r\n';
        index += 2;
      } else if (body[index] === '\n' || body[index] === '\r') {
        eol = body[index] ?? '';
        index += 1;
      }
      break;
    }

    rows.push({ fields, eol });
  }

  return rows;
}

/** Localizes only `Status` dimension keys in `Dimension,Key,Count` CSV; leaves unknown or malformed CSV intact. */
export function localizeDistributionCsvText(text: string): string {
  if (!text) return text;
  const hasBom = text.startsWith('\uFEFF');
  const body = hasBom ? text.slice(1) : text;
  const rows = parseCsvRows(body);
  if (!rows || rows.length === 0) return text;

  const header = rows[0]?.fields;
  if (!header || header.length !== 3
    || header[0]?.value !== 'Dimension'
    || header[1]?.value !== 'Key'
    || header[2]?.value !== 'Count') {
    return text;
  }

  let changed = false;
  const output = rows.map((row, rowIndex) => {
    if (rowIndex > 0 && row.fields.length === 3 && row.fields[0]?.value === 'Status') {
      const keyField = row.fields[1];
      if (keyField) {
        const localized = formatTicketStatusLabel(keyField.value);
        if (localized !== keyField.value) {
          changed = true;
          return `${row.fields[0].raw},${escapeCsvField(localized)},${row.fields[2]?.raw ?? ''}${row.eol}`;
        }
      }
    }
    return `${row.fields.map((field) => field.raw).join(',')}${row.eol}`;
  }).join('');

  if (!changed) return text;
  return hasBom ? `\uFEFF${output}` : output;
}

export async function localizeDistributionCsvBlob(blob: Blob): Promise<Blob> {
  if (!(blob instanceof Blob) || blob.size === 0) return blob;
  const text = utf8Decoder.decode(await blob.arrayBuffer());
  const localized = localizeDistributionCsvText(text);
  if (localized === text) return blob;
  return new Blob([localized], { type: blob.type || 'text/csv; charset=utf-8' });
}
