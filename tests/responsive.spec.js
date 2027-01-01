import { test, expect } from '@playwright/test';

const PAGES = ['/', '/work', '/skills', '/experience', '/about', '/contact'];
const SIZES = [
  { name: 'mobile',  width: 375,  height: 812 },
  { name: 'tablet',  width: 768,  height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
];

test.describe('layout', () => {
  for (const size of SIZES) {
    for (const path of PAGES) {
      test(`${path} has no horizontal overflow at ${size.name}`, async ({ page }) => {
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.goto(path);
        // The marquee track is far wider than the screen; .run must clip it.
        // A flex item defaults to min-width:auto, which would let it push the page.
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(1);
      });
    }
  }

  test('the main nav collapses on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();

    // Contact folds into the menu too — the bar keeps only the brand, the
    // theme toggle and the hamburger.
    await expect(page.locator('.nav .contact-btn')).toBeHidden();
    await page.getByTestId('menu-button').click();
    await expect(
      page.getByTestId('nav-menu').getByRole('link', { name: 'Contact' }),
    ).toBeVisible();
  });

  test('the hero stacks to one column on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const h1 = page.getByRole('heading', { level: 1 });
    const box = await h1.boundingBox();
    expect(box.width).toBeLessThan(375);
  });
});
