import { defineConfig } from '@playwright/test';

/**
 * Playwright E2E configuration for MultiGame Universe (Web).
 * Install browsers once before running:
 *   pnpm add -D @playwright/test && pnpm exec playwright install chromium
 * Run against running dev servers (localhost:5173 + localhost:3000):
 *   pnpm exec playwright test
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:5173',
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
