import { test, expect } from '@playwright/test';

const theme = page => page.locator('html').getAttribute('data-theme');

/** The toggle sits on the bar at every width. */
const flipTheme = page => page.getByTestId('theme-toggle').click();

test.describe('appearance', () => {
  test('defaults to the OS preference', async ({ browser }) => {
    const dark = await browser.newContext({ colorScheme: 'dark' });
    const darkPage = await dark.newPage();
    await darkPage.goto('/');
    expect(await theme(darkPage)).toBe('dark');
    await dark.close();

    const light = await browser.newContext({ colorScheme: 'light' });
    const lightPage = await light.newPage();
    await lightPage.goto('/');
    expect(await theme(lightPage)).toBe('light');
    await light.close();
  });

  test('the toggle flips the theme', async ({ page }) => {
    await page.goto('/');
    const before = await theme(page);
    await flipTheme(page);
    await expect.poll(() => theme(page)).not.toBe(before);
  });

  test('the choice survives a reload', async ({ page }) => {
    await page.goto('/');
    await flipTheme(page);
    const chosen = await theme(page);

    await page.reload();
    expect(await theme(page)).toBe(chosen);
  });

  test('the choice survives a route change', async ({ page }) => {
    await page.goto('/');
    await flipTheme(page);
    const chosen = await theme(page);

    await page.goto('/skills');
    expect(await theme(page)).toBe(chosen);
  });

  test('there is no flash of the wrong theme on load', async ({ browser }) => {
    // index.html sets data-theme in a blocking script, before React mounts.
    const ctx = await browser.newContext({ colorScheme: 'dark' });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'commit' });
    expect(await theme(page)).toBe('dark');
    await ctx.close();
  });

  test('the toggle says what it will do', async ({ page }) => {
    await page.goto('/');
    const current = await theme(page);
    const wanted = current === 'dark' ? 'light' : 'dark';
    expect(await page.getByTestId('theme-toggle').getAttribute('aria-label')).toContain(wanted);
  });

  test('it is reachable without opening the menu on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await page.goto('/');
    await expect(page.getByTestId('theme-toggle')).toBeVisible();
  });
});
