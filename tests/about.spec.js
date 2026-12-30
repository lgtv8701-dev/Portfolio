import { test, expect } from '@playwright/test';

test.describe('about portrait', () => {
  test('it loads, rather than sitting there broken', async ({ page }) => {
    await page.goto('/about');
    const img = page.locator('.about-photo img');
    await expect(img).toBeVisible();

    // A wrong import path, a missing asset or a format the browser refuses all
    // render as an empty box that still passes toBeVisible(). naturalWidth is
    // the only thing that says the bytes actually decoded.
    await expect.poll(async () => img.evaluate(el => el.naturalWidth))
      .toBeGreaterThan(0);
  });

  test('it is a circle at the size the monogram used to be', async ({ page }) => {
    await page.goto('/about');
    const wrap = page.locator('.about-photo');

    const shape = await wrap.evaluate(el => {
      const r = el.getBoundingClientRect();
      return {
        w: Math.round(r.width),
        h: Math.round(r.height),
        radius: getComputedStyle(el).borderRadius,
        fit: getComputedStyle(el.querySelector('img')).objectFit,
      };
    });

    expect(shape.w).toBe(132);
    expect(shape.h).toBe(132);
    expect(shape.radius).toBe('50%');
    // without cover, a non-square source would letterbox inside the circle
    expect(shape.fit).toBe('cover');
  });

  test('it reserves its space, so it cannot shift the page as it decodes',
    async ({ page }) => {
      await page.goto('/about');
      const img = page.locator('.about-photo img');
      // This page was tuned to CLS 0. An <img> with no intrinsic size attributes
      // occupies nothing until it decodes, then pushes everything below it down.
      await expect(img).toHaveAttribute('width', '132');
      await expect(img).toHaveAttribute('height', '132');
    });

  test('it is decorative, not read out twice', async ({ page }) => {
    await page.goto('/about');
    // The h1 directly above already announces the name, so a description here
    // would only repeat it. Empty alt, present — not a missing alt.
    const alt = await page.locator('.about-photo img').getAttribute('alt');
    expect(alt).toBe('');
  });
});
