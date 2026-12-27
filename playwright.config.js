// @ts-check
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const API_PORT = 8888;
const baseURL = `http://localhost:${PORT}`;
const apiURL = `http://localhost:${API_PORT}`;

/** Specs that need no browser, so they run once rather than once per engine. */
const NON_BROWSER = /(api|email-template)\.spec\.js/;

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
    // Specs that need no browser: the API contract and the email template are
    // the same in all four, so running them once beats running them four times.
    // Add a file here and to the ignore list below to keep it out of the
    // browser projects.
    {
      name: 'api',
      testMatch: NON_BROWSER,
      use: { baseURL: apiURL },
    },
    { name: 'chromium', testIgnore: NON_BROWSER, use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  testIgnore: NON_BROWSER, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   testIgnore: NON_BROWSER, use: { ...devices['Desktop Safari'] } },
    { name: 'mobile',   testIgnore: NON_BROWSER, use: { ...devices['iPhone 13'] } },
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
      command: `npm run api -- ${API_PORT}`,
      url: `${apiURL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: { RESEND_API_KEY: '' },
    },
  ],
});
