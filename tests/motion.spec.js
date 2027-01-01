import { test, expect } from '@playwright/test';

test.describe('reduced motion', () => {
  // The backdrop used to be the subject here, via .blob.b1. The blobs no longer
  // animate at all, so asserting their duration collapses under reduced motion
  // would pass whatever the rule did — it is zero either way. The marquee
  // carries that coverage now, in both directions.

  test('the marquee stops too', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const duration = await page
      .locator('.marq .track')
      .first()
      .evaluate(el => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.01);
  });

  test('the marquee still animates by default', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const duration = await page
      .locator('.marq .track')
      .first()
      .evaluate(el => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeGreaterThan(1);
  });

  test('only the mesh and the colour move behind the glass', async ({ page }) => {
    await page.goto('/');

    // The blobs stay frozen and the water surface is gone; the mesh breathe
    // and the colour turn are the two that were chosen. This pins that exact
    // set, so a new animation back here is a failure rather than a surprise —
    // it has already caught one change, which is the point of pinning it.
    //
    // It checks pseudo-elements too. The previous version of this test walked
    // querySelectorAll('*') only, which meant it went on passing — and went on
    // claiming the backdrop was static — after the sheen was added to
    // .wash::after. A test that cannot see the thing it forbids is worse than
    // no test.
    const moving = await page.locator('.backdrop').evaluate(el => {
      const out = [];
      for (const n of [el, ...el.querySelectorAll('*')]) {
        for (const pseudo of [null, '::before', '::after']) {
          const cs = getComputedStyle(n, pseudo);
          if (cs.animationName && cs.animationName !== 'none') {
            out.push((n.className || 'backdrop') + (pseudo ?? ''));
          }
        }
      }
      return out.sort();
    });

    expect(moving).toEqual(['mesh', 'wash::after']);
  });

  test('both stop when motion is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    // Held rather than removed: the mesh keeps a mid opacity and the tint its
    // starting angle, because both are part of how the backdrop looks.
    const tint = await page.locator('.wash')
      .evaluate(el => getComputedStyle(el, '::after').animationName);
    expect(tint).toBe('none');

    const mesh = await page.locator('.mesh').evaluate(el => ({
      anim: getComputedStyle(el).animationName,
      opacity: Number(getComputedStyle(el).opacity),
    }));
    expect(mesh.anim).toBe('none');
    expect(mesh.opacity).toBeGreaterThan(0.3);
  });
});
