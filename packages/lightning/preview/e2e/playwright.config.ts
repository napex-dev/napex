// The browser tests of the preview's interface: `npm run test:browser`. Each worker runs a preview of its own copy of the fixture project.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  outputDir: '../../../../node_modules/.cache/playwright',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 90_000,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  expect: { timeout: 10_000 },
  use: { browserName: 'chromium', viewport: { width: 1280, height: 800 }, screenshot: 'only-on-failure' },
});
