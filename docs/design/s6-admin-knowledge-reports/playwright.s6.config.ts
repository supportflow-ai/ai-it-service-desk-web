import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '../../../e2e',
  testIgnore: ['**/release-live.spec.ts', '**/live/**'],
  outputDir: '../../../node_modules/.cache/pw-s6-results',
  fullyParallel: true,
  workers: 1,
  retries: 0,
  use: { baseURL: 'http://127.0.0.1:4187', trace: 'retain-on-failure', browserName: 'chromium' },
  reporter: [['list']],
  webServer: {
    cwd: '../../..',
    command: `"${process.execPath}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4187 --strictPort`,
    url: 'http://127.0.0.1:4187',
    reuseExistingServer: false,
  },
});
