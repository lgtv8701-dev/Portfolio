import { test, expect } from '@playwright/test';

const run = page => page.getByTestId('demo-run').click();
const status = page => page.getByTestId('demo-status');
const sut = page => page.getByTestId('sut');

// Every assertion about the app under test is scoped to it. The spec listing
// beside it contains the same strings as source code — getByText('Order
// confirmed') matches the <code> line as well as the heading — so an unscoped
// locator is ambiguous here in exactly the way the page is about.

// The run is driven by timers. Reduced motion collapses every step to ~1ms,
// which makes these fast and, more usefully, removes the timing as a variable.
test.use({ reducedMotion: 'reduce' });

// 7 browser steps, then 5 API steps, then 4 CI jobs.
const CI = 4;

test.describe('pipeline demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/demo');
    await expect(status(page)).toHaveText('Ready');
  });

  test('a clean run walks all three stages and deploys', async ({ page }) => {
    await run(page);
    await expect(status(page)).toHaveText('Passed');

    // Only the stage being run is on screen, so at the end that is the CI
    // listing — all four jobs ticked, nothing failed or skipped anywhere.
    await expect(page.locator('.demo-lines li')).toHaveCount(CI);
    await expect(page.locator('.demo-lines li.is-done')).toHaveCount(CI);
    await expect(page.locator('.demo-lines li.is-bad')).toHaveCount(0);
    await expect(page.locator('.demo-lines li.is-skip')).toHaveCount(0);

    // every stage on the rail ended green
    for (const id of ['ui', 'api', 'cicd']) {
      await expect(page.getByTestId(`stage-${id}`)).toHaveAttribute('data-state', 'passed');
    }
    // and nothing said the deploy was blocked
    await expect(page.getByTestId('deploy-blocked')).toHaveCount(0);
  });

  test('a browser failure stops the pipeline and blocks the deploy', async ({ page }) => {
    // This is the claim the page exists to make: the earlier stages are only
    // worth running because something downstream refuses to ship.
    await page.getByTestId('defect-renamed-label').check();
    await run(page);

    await expect(status(page)).toHaveText('Failed');
    await expect(page.getByTestId('stage-ui')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('stage-api')).toHaveAttribute('data-state', 'skipped');
    await expect(page.getByTestId('stage-cicd')).toHaveAttribute('data-state', 'skipped');
    await expect(page.getByTestId('deploy-blocked')).toBeVisible();
  });

  test('a contract break passes the browser stage and fails the API one',
    async ({ page }) => {
      // The one the UI cannot see: the page still renders, because it reads a
      // different field. Only the contract check notices.
      await page.getByTestId('defect-contract-drift').check();
      await run(page);

      await expect(status(page)).toHaveText('Failed');
      await expect(page.getByTestId('stage-ui')).toHaveAttribute('data-state', 'passed');
      await expect(page.getByTestId('stage-api')).toHaveAttribute('data-state', 'failed');
      await expect(page.getByTestId('stage-cicd')).toHaveAttribute('data-state', 'skipped');
      await expect(page.getByTestId('demo-error')).toContainText(/required property 'total' is missing/);
      await expect(page.getByTestId('deploy-blocked')).toBeVisible();
    });

  // Each defect has to stop the run at the line that would actually notice it.
  // Stopping at the right line is the whole claim the page makes.
  const cases = [
    { id: 'disabled-button', line: 3, error: /not enabled/i, screen: 'login' },
    { id: 'slow-api', line: 4, error: /still showing the loading state/i, screen: 'loading' },
    { id: 'renamed-label', line: 5, error: /0 elements match/i, screen: 'dashboard' },
  ];

  for (const c of cases) {
    test(`"${c.id}" fails at line ${c.line + 1}, where it would`, async ({ page }) => {
      await page.getByTestId(`defect-${c.id}`).check();
      await run(page);

      await expect(status(page)).toHaveText('Failed');
      await expect(page.getByTestId(`line-${c.line}`)).toHaveClass(/is-bad/);
      // nothing after the failure should have run
      await expect(page.locator('.demo-lines li.is-done')).toHaveCount(c.line);
      await expect(page.getByTestId('demo-error')).toContainText(c.error);
      await expect(sut(page)).toHaveAttribute('data-screen', c.screen);
    });
  }

  test('the defect is visible in the app, not only in the error', async ({ page }) => {
    // The page is meant to show cause and effect. If the broken state were only
    // described in the log, the visitor would have to take the failure on trust.
    await page.getByTestId('defect-renamed-label').check();
    await run(page);
    await expect(sut(page).getByRole('button', { name: 'Submit order' })).toBeVisible();
    await expect(sut(page).getByRole('button', { name: 'Place order' })).toHaveCount(0);
  });

  test('a disabled button is genuinely disabled, not just styled that way',
    async ({ page }) => {
      await page.getByTestId('defect-disabled-button').check();
      await run(page);
      await expect(sut(page).getByRole('button', { name: 'Sign in' })).toBeDisabled();
    });

  test('reset clears the run, and the next run starts clean', async ({ page }) => {
    await page.getByTestId('defect-slow-api').check();
    await run(page);
    await expect(status(page)).toHaveText('Failed');

    await page.getByTestId('demo-reset').click();
    await expect(status(page)).toHaveText('Ready');
    await expect(page.getByTestId('demo-error')).toHaveCount(0);
    await expect(sut(page)).toHaveAttribute('data-screen', 'login');

    // Regression guard: the run used to mutate one shared state object, so a
    // second run after a failure could inherit half the first one.
    await page.getByTestId('defect-none').check();
    await run(page);
    await expect(status(page)).toHaveText('Passed');
  });

  test('changing the defect mid-thought does not leave a stale result',
    async ({ page }) => {
      await page.getByTestId('defect-renamed-label').check();
      await run(page);
      await expect(status(page)).toHaveText('Failed');

      await page.getByTestId('defect-none').check();
      await expect(status(page)).toHaveText('Ready');
      await expect(page.getByTestId('demo-error')).toHaveCount(0);
    });
});
