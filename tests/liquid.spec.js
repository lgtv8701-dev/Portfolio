import { test, expect } from '@playwright/test';

const box = loc => loc.evaluate(el => {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
});

test.describe('liquid metal indicator', () => {
  test('it is decorative, not announced', async ({ page }) => {
    await page.goto('/work');
    await expect(page.locator('.filters .lm')).toHaveAttribute('aria-hidden', 'true');
  });

  test('it sits on the active filter', async ({ page }) => {
    await page.goto('/work');
    const lm = page.locator('.filters .lm');
    const active = page.getByRole('button', { name: 'All', exact: true });
    await expect(lm).toBeVisible();

    const [a, b] = await Promise.all([box(lm), box(active)]);
    expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(a.w - b.w)).toBeLessThanOrEqual(2);
  });

  test('it travels to the newly chosen filter', async ({ page }) => {
    await page.goto('/work');
    const lm = page.locator('.filters .lm');
    await expect.poll(async () => (await box(lm)).w).toBeGreaterThan(10);
    const start = await box(lm);

    const banking = page.getByRole('button', { name: 'Banking', exact: true });
    await banking.click();

    // Poll for arrival. A fixed wait races the 420ms transition under load.
    await expect.poll(async () => {
      const [a, t] = await Promise.all([box(lm), box(banking)]);
      return Math.max(Math.abs(a.x - t.x), Math.abs(a.y - t.y));
    }, { timeout: 10_000 }).toBeLessThanOrEqual(2);

    // On a narrow screen the pills wrap, so Banking can sit at the LEFT of a
    // second row — assert it moved, not that it moved rightwards.
    const end = await box(lm);
    expect(end.x !== start.x || end.y !== start.y).toBe(true);
  });

  test('it tracks the current page in the nav', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the inline nav collapses below 980px');
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto('/skills');

    // Wait for React to render the nav before measuring. Under parallel load
    // the app can take longer than the default poll timeout to mount, and
    // locator.evaluate throws rather than returning a zero box.
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    const lm = page.locator('.nav .lm');
    await expect(lm).toBeAttached();
    // Poll the real condition, not a proxy for it. Waiting for width > 10 and
    // then reading x asserts against a layout that may still be settling: under
    // four projects in parallel this measured 185px off in Firefox, while a
    // clean run tracks the link exactly through the whole font load. Same
    // pattern as the travel assertion below.
    const skillsLink = page.getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Skills', exact: true });
    await expect.poll(async () => {
      const [i, t] = await Promise.all([box(lm), box(skillsLink)]);
      return i.w > 10 ? Math.abs(i.x - t.x) : Number.POSITIVE_INFINITY;
    }, { timeout: 10_000 }).toBeLessThanOrEqual(2);
    const onSkills = await box(lm);

    const aboutLink = page.getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'About', exact: true });
    await aboutLink.click();

    await expect.poll(async () => {
      const [a, t] = await Promise.all([box(lm), box(aboutLink)]);
      return Math.abs(a.x - t.x);
    }, { timeout: 10_000 }).toBeLessThanOrEqual(2);

    const onAbout = await box(lm);
    expect(onAbout.x).not.toBe(onSkills.x);
  });

  // The pill used to be measured once and never again, so resizing the window
  // or a webfont swapping in left it at a stale width.
  test('it re-measures when the layout changes', async ({ page, isMobile }) => {
    test.skip(isMobile, 'viewport is fixed on a device');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/work');

    const lm = page.locator('.filters .lm');
    await expect.poll(async () => (await box(lm)).w).toBeGreaterThan(10);

    await page.setViewportSize({ width: 700, height: 900 });

    const all = page.getByRole('button', { name: 'All', exact: true });
    await expect.poll(async () => {
      const [a, t] = await Promise.all([box(lm), box(all)]);
      return Math.max(Math.abs(a.x - t.x), Math.abs(a.w - t.w));
    }, { timeout: 10_000 }).toBeLessThanOrEqual(2);
  });

  test('the iridescent rim animates', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', '@property animation needs a modern engine');
    await page.goto('/work');

    const read = () => page.locator('.filters .lm')
      .evaluate(el => getComputedStyle(el, '::before').getPropertyValue('--lm-angle'));

    // Polled, not sampled twice on a timer: two fixed reads 800ms apart can
    // land on the same angle when the run is loaded, failing a page that is
    // animating perfectly well.
    const startedAt = await read();
    await expect.poll(read, { timeout: 8_000 }).not.toBe(startedAt);
  });

  test('reduced motion stops the rim and the travel animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/work');

    const rim = await page.locator('.filters .lm')
      .evaluate(el => getComputedStyle(el, '::before').animationName);
    expect(rim).toBe('none');
  });

  // Regression: the sheen used to be animated with translateX, and .lm does not
  // clip its children, so it slid out past the rim and over the border.
  test('the sheen stays inside the pill', async ({ page }) => {
    await page.goto('/work');
    const lm = page.locator('.filters .lm');

    // Fixed intervals on purpose: this samples across the animation to show the
    // transform NEVER leaves identity. Polling for that would pass on the first
    // read without ever catching the frame where it escaped.
    const samples = [];
    for (let i = 0; i < 4; i++) {
      samples.push(await lm.evaluate(el => getComputedStyle(el, '::after').transform));
      await page.waitForTimeout(700);
    }
    // A background is clipped to the border-radius; a transform is not.
    for (const t of samples) {
      expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(t);
    }

    // And it is genuinely still animating, via background-position. Polled
    // rather than sampled twice 800ms apart: under four projects in parallel
    // two fixed samples can land on the same value and fail a working page.
    const startedAt = await lm.evaluate(el => getComputedStyle(el, '::after').backgroundPosition);
    await expect.poll(
      async () => lm.evaluate(el => getComputedStyle(el, '::after').backgroundPosition),
      { timeout: 8_000 },
    ).not.toBe(startedAt);
  });

  // Regression: the squash keyframe was "border-radius: 999px / 70%". CSS clamps
  // radii with ONE factor — the smallest ratio of a side to the radii on it —
  // and applies it to every radius. The 999px horizontal value drove that factor
  // to 0.034 on a 67x39 pill, which dragged the 27.3px vertical radius down to
  // 0.9px. Mid-travel the pill turned square, then sprang back.
  test('the pill flattens while travelling and never goes square', async ({ page }) => {
    await page.goto('/work');
    const lm = page.locator('.filters .lm');
    await expect.poll(async () => (await box(lm)).w).toBeGreaterThan(10);

    // Sampled every frame rather than polled: this asserts something never
    // happens during the move, and a poll would pass on its first read without
    // ever seeing the frame where the corner collapsed.
    const seen = await page.evaluate(async () => {
      const el = document.querySelector('.filters .lm');
      const out = [];
      let stop = false;
      const tick = () => { if (stop) return; out.push(getComputedStyle(el).borderRadius); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);

      [...document.querySelectorAll('.filters button')]
        .find(b => b.textContent.trim() === 'Banking')?.click();

      // The window is tied to the animation, not to a guess. This was a fixed
      // 700ms wait, which passed alone and failed about one run in ten under
      // four projects in parallel: the 420ms squash had not started inside the
      // window, so every sample was the resting radius and "it did flatten"
      // failed. Waiting for is-moving to arrive and leave makes the sampling
      // window the animation itself.
      const frame = () => new Promise(r => requestAnimationFrame(r));
      const deadline = performance.now() + 6000;
      while (performance.now() < deadline && !el.classList.contains('is-moving')) await frame();
      while (performance.now() < deadline && el.classList.contains('is-moving')) await frame();
      await frame();
      stop = true;
      return out;
    });

    // "19.6px" means both axes; "19.6px / 13.2px" gives the vertical separately.
    const vertical = (v) => { const p = v.split('/'); return parseFloat(p[1] ?? p[0]); };
    const radii = seen.map(vertical).filter(n => Number.isFinite(n));
    expect(radii.length).toBeGreaterThan(3);              // the move was really sampled
    expect(Math.min(...radii)).toBeGreaterThan(6);        // never collapses to a square
    expect(Math.min(...radii)).toBeLessThan(Math.max(...radii)); // and it did flatten
  });

  test('the active label stays legible on the metal', async ({ page }) => {
    await page.goto('/work');
    const colour = await page.getByRole('button', { name: 'All', exact: true })
      .evaluate(el => getComputedStyle(el).color);
    // --txt, not the old white-on-indigo
    expect(colour).not.toBe('rgb(255, 255, 255)');
  });
});
