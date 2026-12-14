import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import { analyzeArchitecture, dependencies, readProductionSources } from '../../tools/architecture.mjs';

describe('architecture', () => {
  it('keeps the real production graph within its boundaries and acyclic', () => {
    expect(analyzeArchitecture(readProductionSources())).toEqual([]);
  });
  it.each([
    ['src/features/support-teams/hooks/bad.ts', "import { useUsers } from '@/features/users/hooks/useUserDirectory';", 'Deep feature'],
    ['src/features/users/pages/bad.ts', "import { TeamManagementPage } from '@/features/support-teams';", 'outside allowlist'],
    ['src/features/support-teams/pages/bad.ts', "import { TicketListPage } from '@/features/tickets';", 'outside allowlist'],
    ['src/features/ai-assistance/hooks/bad.ts', "import('@/features/tickets/model/ticket.types');", 'Deep feature'],
    ['src/shared/lib/bad.ts', "import { useAuth } from '@/features/auth';", 'Shared imports'],
    ['src/features/auth/model/bad.ts', "import config from '@/app/config';", 'Feature imports'],
    ['src/app/bad.ts', "import type { User } from '@/features/auth/model/auth.types';", 'Deep feature'],
    ['src/features/tickets/model/bad.ts', "export { sessionStore } from '../../auth/lib/sessionStore';", 'Deep feature'],
    ['src/shared/lib/bad.ts', "export const page = () => import('@/features/tickets');", 'Shared imports'],
    ['src/features/auth/pages/bad.ts', "import { authApi } from '../api/authApi';", 'UI imports'],
    ['src/features/auth/model/bad.ts', "import { useState } from 'react';", 'UI dependency'],
    ['src/features/auth/model/bad.ts', 'const token = localStorage.getItem("token");', 'Browser I/O'],
    ['src/shared/lib/bad.ts', "import { user } from '../../../tests/fixtures';", 'Production imports'],
    ['src/features/auth/lib/bad.ts', "import { TicketCategory } from '@/features/tickets';", 'outside allowlist'],
    ['src/features/tickets/hooks/bad.ts', "import { useAuth } from '../index';", 'own public index'],
    ['src/features/auth/pages/bad.ts', 'fetch("/api/auth/me");', 'HTTP outside'],
    ['src/features/knowledge/lib/bad.ts', "import { TicketCategory } from '@/features/tickets';", 'outside allowlist'],
    ['src/features/knowledge/pages/bad.ts', "import { knowledgeApi } from '../api/knowledgeApi';", 'UI imports'],
    ['src/features/unregistered/model/bad.ts', 'export const value = 1;', 'explicit dependency policy'],
    ['src/features/tickets/index.ts', "export * from './model/ticket.types';", 'only named re-exports'],
    ['src/features/tickets/index.ts', "console.log('side effect');", 'only named re-exports'],
    ['src/features/tickets/model/bad.tsx', 'export const value = 1;', 'JSX file in non-UI layer'],
    ['src/features/tickets/lib/bad.tsx', 'export const value = 1;', 'JSX file in non-UI layer'],
  ])('rejects %s: %s', (file, source, message) => {
    expect(analyzeArchitecture(new Map([[file, source]])).join('\n')).toContain(message);
  });
  it('counts direct sources only, excluding tests, declarations and index.ts', () => {
    const sources = new Map<string, string>(Array.from({ length: 8 }, (_, i) => ['src/app/page' + i + '.tsx', ''] as const));
    for (const file of ['index.ts', 'page.test.tsx', 'types.d.ts', 'nested/page.ts']) sources.set('src/app/' + file, '');
    expect(analyzeArchitecture(sources)).toEqual([]);
    sources.set('src/app/another.ts', '');
    expect(analyzeArchitecture(sources)).toEqual(['src/app: 9 source files (maximum 8)']);
  });
  it('warns only above 300 production lines without failing CI', () => {
    const warnings: string[] = [];
    const sources = new Map([
      ['src/app/short.ts', '// line\r\n'.repeat(300)],
      ['src/app/long.tsx', '// line\n'.repeat(301)],
      ['src/app/long.test.ts', '// test\n'.repeat(301)],
    ]);
    expect(analyzeArchitecture(sources, process.cwd(), warnings)).toEqual([]);
    expect(warnings).toEqual(['src/app/long.tsx: 301 lines (recommended maximum 300)']);
  });
  it('parses type import expressions and computed dynamic imports', () => {
    expect(dependencies("type User = import('@/features/auth').User; import(target);", 'example.ts').imports)
      .toEqual(['@/features/auth', '<computed-import>']);
  });
  it('detects cycles through imports and re-exports', () => {
    const sources = new Map([
      ['src/shared/lib/a.ts', "export { b } from './b'; export const a = 1;"],
      ['src/shared/lib/b.ts', "import { a } from './a'; export const b = a;"],
    ]);
    expect(analyzeArchitecture(sources).join('\n')).toContain('Dependency cycle');
  });
  it('allows local internals and approved public feature imports', () => {
    expect(analyzeArchitecture(new Map([
      ['src/features/tickets/model/example.ts', "import type { User } from '@/features/auth';"],
      ['src/features/tickets/hooks/example.ts', "import { useSupportTeams } from '@/features/support-teams'; import { useDepartments } from '@/features/users';"],
      ['src/features/support-teams/hooks/example.ts', "import { useStaffDirectory } from '@/features/users'; import { useAuth } from '@/features/auth';"],
      ['src/features/users/hooks/example.ts', "import { useAuth } from '@/features/auth';"],
      ['src/app/example.ts', "export { TicketListPage } from '@/features/tickets';"],
      ['src/features/knowledge/model/example.ts', "import type { User } from '@/features/auth';"],
    ]))).toEqual([]);
  });
  it('ESLint boundaries rejects an alias deep import and a relative upward import', async () => {
    const eslint = new ESLint();
    for (const [filePath, source] of [
      ['src/app/bootstrap.ts', "import { sessionStore } from '@/features/auth/lib/sessionStore';"],
      ['src/shared/api/apiClient.ts', "import config from '../../app/config';"],
    ]) {
      const results = await eslint.lintText(source ?? '', { filePath });
      expect(results.flatMap((result) => result.messages).some((message) => message.ruleId === 'boundaries/dependencies')).toBe(true);
    }
  });
  it('ESLint enforces pure feature index and pure model imports', async () => {
    const eslint = new ESLint();
    const wildcard = await eslint.lintText("export * from './model/ticket.types';\n", { filePath: 'src/features/tickets/index.ts' });
    expect(wildcard.flatMap((r) => r.messages).some((m) => m.ruleId === 'no-restricted-syntax')).toBe(true);
    const modelUi = await eslint.lintText("import { useState } from 'react';\nexport const x = useState;\n", { filePath: 'src/features/tickets/model/bad.ts' });
    expect(modelUi.flatMap((r) => r.messages).some((m) => m.ruleId === 'no-restricted-imports')).toBe(true);
  });
});
