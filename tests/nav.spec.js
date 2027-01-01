import { test, expect } from '@playwright/test';

const ROUTES = [
  { path: '/',            heading: /Test automation for systems/i, title: /Nikhil Mishra/ },
  { path: '/work',        heading: /Five engagements, five domains/i,  title: /Work/ },
  { path: '/skills',      heading: /Tools I actually ship with/i,  title: /Skills/ },
  { path: '/experience',  heading: /Where I've worked/i,           title: /Experience/ },
  { path: '/about',       heading: /Nikhil Mishra/i,               title: /About/ },
  { path: '/contact',     heading: /Let's talk about your test/i,  title: /Contact/ },
];

test.describe('routing', () => {
  for (const route of ROUTES) {
    test(`${route.path} renders its heading and title`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page.getByRole('heading', { name: route.heading, level: 1 }).or(
        page.getByRole('heading', { name: route.heading, level: 2 })
      ).first()).toBeVisible();
      await expect(page).toHaveTitle(route.title);
    });
  }

  test('unknown routes land on the 404 page', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByRole('heading', { name: /doesn't exist/i })).toBeVisible();
    await page.getByRole('link', { name: /back to the home page/i }).click();
    await expect(page).toHaveURL('/');
  });

  test('an unknown case study redirects to the work index', async ({ page }) => {
    await page.goto('/work/not-a-real-project');
    await expect(page).toHaveURL('/work');
  });
});

test.describe('navigation', () => {
  test('every main nav link reaches its page', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the main nav collapses below 980px');
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });

    for (const label of ['Work', 'Skills', 'Experience', 'About']) {
      await nav.getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(`/${label.toLowerCase()}`);
    }
  });

  test('the current page is marked in the nav', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the main nav collapses below 980px');
    await page.goto('/work');
    const current = page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]');
    await expect(current).toHaveText('Work');
  });

  test('a work card opens its case study', async ({ page }) => {
    await page.goto('/work');
    await page.getByRole('link', { name: /MidChains/ }).first().click();
    await expect(page).toHaveURL('/work/midchains');
    await expect(page.getByRole('heading', { name: 'Context' })).toBeVisible();
  });

  test('a client-side route change scrolls back to the top', async ({ page }) => {
    await page.goto('/');
    // WebKit renders late; scrolling before the page is tall enough clamps to 0.
    await expect(page.getByRole('heading', { name: /How I work/i })).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    await page.getByRole('link', { name: 'Case study', exact: false }).first().click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);
  });

  test('a full page load does not restore the old scroll position', async ({ page }) => {
    // Firefox, WebKit and mobile Safari restore scroll on reload unless the app
    // sets history.scrollRestoration = 'manual' (see index.html).
    await page.goto('/skills');
    await expect(page.getByRole('heading', { name: /Certifications|Formally verified/i }).first()).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    await page.reload();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);
  });

  test('the skip link is reachable by keyboard', async ({ page, isMobile, browserName }) => {
    test.skip(isMobile, 'no physical keyboard');
    test.skip(
      browserName === 'webkit',
      'WebKit on macOS only moves Tab focus to links when Full Keyboard Access is enabled',
    );
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: /skip to content/i })).toBeFocused();
  });
});
