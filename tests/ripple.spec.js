import { test, expect } from '@playwright/test';

const SURFACE = 'canvas.ripple';

/** Sum a sparse sample of the canvas, so "did anything change" is one number. */
const sample = page => page.locator(SURFACE).evaluate(c => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 400) s += d[i];
  return s;
});

test.describe('water surface', () => {
  test('a click disturbs the water', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(SURFACE)).toBeAttached();

    const still = await sample(page);
    await page.mouse.click(640, 430);
    // Polled, not a fixed wait: the wave takes a few frames to spread far
    // enough to register in a sparse sample, and that is load-dependent.
    await expect.poll(() => sample(page), { timeout: 5_000 }).not.toBe(still);
  });

  test('still water is neutral, not a grey veil over the page', async ({ page }) => {
    await page.goto('/');
    // Mid-grey is the identity for `overlay`, so an undisturbed surface must
    // sit exactly at 128 — anything else tints the whole site.
    const flat = await page.locator(SURFACE).evaluate(c => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4000) seen.add(d[i]);
      return [...seen];
    });
    expect(flat).toEqual([128]);
  });

  test('it goes back to sleep instead of running forever', async ({ page }) => {
    // The whole point of the sleep threshold: an idle tab should not hold a
    // requestAnimationFrame loop open. This once failed because the threshold
    // summed energy across every cell, and 72k cells of float noise never drop
    // below any fixed total.
    await page.goto('/');
    await page.mouse.click(600, 420);

    await expect.poll(async () => {
      const a = await sample(page);
      await page.waitForTimeout(400);
      return (await sample(page)) === a;
    }, { timeout: 30_000, message: 'surface never settled' }).toBe(true);
  });

  test('the splash rolls off instead of blowing out to white', async ({ page }) => {
    // The drop used to saturate: a flat disc of pure white and pure black for
    // the first few frames, which read as a camera flash rather than as
    // something entering water. The shading now runs through a soft knee that
    // is near-linear for ordinary ripples but can never reach the ends of the
    // range, so this asserts the extremes are never touched.
    await page.goto('/');
    await page.mouse.click(640, 420);

    const extremes = await page.locator('canvas.ripple').evaluate(async (c) => {
      const ctx = c.getContext('2d');
      let hi = 0, lo = 255;
      const end = performance.now() + 1200;
      while (performance.now() < end) {
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > hi) hi = d[i];
          if (d[i] < lo) lo = d[i];
        }
        await new Promise(r => requestAnimationFrame(r));
      }
      return { hi, lo };
    });

    expect(extremes.hi).toBeLessThan(255);
    expect(extremes.lo).toBeGreaterThan(0);
    // and it still has real contrast — a knee that flattens everything would
    // pass the two assertions above while showing nothing at all
    expect(extremes.hi - extremes.lo).toBeGreaterThan(60);
  });

  test('reduced motion gets no pond at all', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    // The element is still rendered, but hidden and never driven: no canvas
    // work is scheduled and no pointer listener is attached.
    await expect(page.locator(SURFACE)).toBeHidden();
  });

  test('it never swallows clicks meant for the page', async ({ page }) => {
    // It covers the whole viewport inside a fixed, z-index:-1 backdrop. If it
    // ever caught pointer events, every link on the site would stop working.
    await page.goto('/');
    const hits = await page.locator(SURFACE).evaluate(
      c => getComputedStyle(c).pointerEvents);
    expect(hits).toBe('none');

    await page.getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Work', exact: true }).click();
    await expect(page).toHaveURL(/\/work$/);
  });
});
