import { test, expect } from '@playwright/test';

test.describe('reduced motion', () => {
  test('the backdrop stops animating when motion is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const duration = await page
      .locator('.blob.b1')
      .evaluate(el => getComputedStyle(el).animationDuration);

    // index.css collapses animations to ~0 rather than removing them,
    // so the elements keep their final state.
    expect(parseFloat(duration)).toBeLessThan(0.01);
  });

  test('the marquee stops too', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const duration = await page
      .locator('.marq .track')
      .first()
      .evaluate(el => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.01);
  });

  test('the backdrop still animates by default', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const duration = await page
      .locator('.blob.b1')
      .evaluate(el => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeGreaterThan(1);
  });
});
