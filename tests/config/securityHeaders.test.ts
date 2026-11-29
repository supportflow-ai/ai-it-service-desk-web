import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// These files are served as-is, so nothing else would notice a header silently disappearing.
const root = process.cwd();
const nginx = readFileSync(join(root, 'nginx.conf'), 'utf8');
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')) as {
  headers?: { source: string; headers: { key: string; value: string }[] }[];
};

const required = ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Permissions-Policy'];
const cspName = 'Content-Security-Policy-Report-Only';
const cspDirectives = ["default-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "'unsafe-inline'"];

describe('security headers', () => {
  it('sets each header in nginx for every response, error pages included', () => {
    for (const name of required) {
      expect(nginx).toMatch(new RegExp(`add_header ${name} ".+" always;`));
    }
    expect(nginx).toContain(`add_header ${cspName} "`);
  });

  it('parses vercel.json and sets the same headers, plus HSTS', () => {
    expect(vercel.headers?.[0]?.source).toBe('/(.*)');
    const keys = Object.entries(vercel.headers?.[0]?.headers ?? []);
    const valueOf = (name: string) => keys.find(([, header]) => header.key === name)?.[1].value;
    for (const name of [...required, 'Strict-Transport-Security', cspName]) {
      expect(valueOf(name), `${name} must be set`).toBeTruthy();
    }
  });

  it('ships the CSP report-only, allowing only what the app needs', () => {
    // Enforcing before the API and storage origins are in connect-src would break uploads and API calls.
    for (const content of [nginx, vercel.headers?.[0]?.headers.find((header) => header.key === cspName)?.value ?? '']) {
      for (const directive of cspDirectives) expect(content).toContain(directive);
      expect(content).toContain('https://fonts.googleapis.com');
      expect(content).toContain('https://fonts.gstatic.com');
      expect(content).not.toContain('Content-Security-Policy:');
    }
  });
});
