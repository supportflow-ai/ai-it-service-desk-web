import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: 'release-live.spec.ts',
  timeout: 180_000,
  workers: 1,
  retries: 0,
  use: { browserName: 'chromium', serviceWorkers: 'block', trace: 'off' },
});
