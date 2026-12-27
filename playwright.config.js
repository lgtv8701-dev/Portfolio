// @ts-check
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const API_PORT = 8888;
const baseURL = `http://localhost:${PORT}`;
const apiURL = `http://localhost:${API_PORT}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    // The API contract does not change between browsers, so it runs once in a
    // project of its own rather than four times over. The browser projects
    // ignore it; it ignores them.
    {
      name: 'api',
      testMatch: /api\.spec\.js/,
      use: { baseURL: apiURL },
    },
    { name: 'chromium', testIgnore: /api\.spec\.js/, use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  testIgnore: /api\.spec\.js/, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   testIgnore: /api\.spec\.js/, use: { ...devices['Desktop Safari'] } },
    { name: 'mobile',   testIgnore: /api\.spec\.js/, use: { ...devices['iPhone 13'] } },
  ],

  // Tests run against the production build, not the dev server, so what is
  // verified is what actually ships.
  webServer: [
    {
      command: 'npm run build && npm run preview',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      // The same handlers the deployed functions export, with a mailer that
      // records instead of sending. RESEND_API_KEY is deliberately not passed
      // through, so a stray key in the environment cannot put mail on the wire.
      command: `node scripts/api-dev.mjs ${API_PORT}`,
      url: `${apiURL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: { RESEND_API_KEY: '' },
    },
  ],
});
