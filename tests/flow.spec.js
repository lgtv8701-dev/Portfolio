import { test, expect } from '@playwright/test';

test.describe('automation explainer', () => {
  test.beforeEach(async ({ page }) => page.goto('/'));

  test('it sits under the hero copy, not beside it', async ({ page }) => {
    await expect(page.locator('.flowx')).toBeVisible();
    const copy = await page.locator('.hero-copy').boundingBox();
    const flow = await page.locator('.flowx').boundingBox();
    expect(flow.y).toBeGreaterThan(copy.y + copy.height - 1);
  });

  test('the run controls sit outside the runner card', async ({ page }) => {
    const run = await page.getByTestId('flow-run').boundingBox();
    const core = await page.locator('.flowx-core').boundingBox();
    // above it, and not overlapping
    expect(run.y + run.height).toBeLessThanOrEqual(core.y + 1);
  });

  test('auto-flow can be paused', async ({ page }) => {
    const btn = page.getByTestId('flow-auto');
    await expect(btn).toHaveAttribute('aria-pressed', 'true');

    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'false');
    await expect(btn).toContainText(/off/i);
    await expect(page.locator('.flowx-stage')).toHaveClass(/no-flow/);
  });

  test('the scene tilts with the cursor', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no cursor on a phone');
    await page.setViewportSize({ width: 1240, height: 1000 });
    await page.goto('/');

    const stage = page.locator('.flowx-stage');
    const b = await stage.boundingBox();
    await page.mouse.move(b.x + b.width * 0.75, b.y + b.height * 0.3);

    await expect.poll(async () => stage.evaluate(
      el => el.style.getPropertyValue('--ry'),
    )).not.toBe('');

    // and each node drifts by its own depth, which is what reads as layered
    const drift = await page.locator('.s-tl').evaluate(el => el.style.translate);
    expect(drift).not.toBe('');
  });

  test('the tilt resets when the cursor leaves', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no cursor on a phone');
    await page.setViewportSize({ width: 1240, height: 1000 });
    await page.goto('/');

    const stage = page.locator('.flowx-stage');
    const b = await stage.boundingBox();
    await page.mouse.move(b.x + b.width * 0.8, b.y + b.height * 0.3);
    await page.mouse.move(b.x + b.width / 2, b.y - 60);

    await expect.poll(async () => stage.evaluate(
      el => el.style.getPropertyValue('--ry'),
    )).toBe('0deg');
  });

  // Reported twice: the two horizontal wires rendered as nothing (a zero-height
  // bbox makes an objectBoundingBox gradient degenerate), and hardcoded viewBox
  // paths could not track a card whose width is min(430px, 56%).
  test('every wire reaches the runner card', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the constellation stacks below 900px');
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto('/');

    const lines = page.locator('.flowx-wires .line');
    await expect(lines).toHaveCount(6);

    const result = await page.evaluate(() => {
      const svg = document.querySelector('.flowx-wires').getBoundingClientRect();
      const core = document.querySelector('.flowx-core').getBoundingClientRect();
      return [...document.querySelectorAll('.flowx-wires .line')].map(p => {
        const end = p.getPointAtLength(p.getTotalLength());
        return {
          length: p.getTotalLength(),
          // distance from the end point to the nearer card edge
          gap: Math.min(
            Math.abs(end.x - (core.left - svg.left)),
            Math.abs(end.x - (core.right - svg.left)),
          ),
        };
      });
    });

    for (const w of result) {
      expect(w.length).toBeGreaterThan(20);   // it is actually drawn
      expect(w.gap).toBeLessThanOrEqual(2);   // and it lands on the card
    }
  });

  test('the wire gradient is not degenerate on horizontal paths', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the constellation stacks below 900px');
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto('/');

    // userSpaceOnUse is what makes a zero-height path paintable
    await expect(page.locator('#wireFlow')).toHaveAttribute('gradientUnits', 'userSpaceOnUse');
  });

  test('the stage float animates a composited property', async ({ page }) => {
    // It used to animate margin-top, which forces layout on every frame for all
    // six nodes. Lighthouse flagged it as a non-composited animation.
    //
    // This looks the keyframes up by name rather than reading animationName off
    // a node, because below 900px the float is deliberately switched off and
    // the element reports no animation at all.
    const frames = await page.evaluate(() => {
      const find = rules => {
        for (const r of rules) {
          if (r.type === CSSRule.KEYFRAMES_RULE && r.name === 'node-float') {
            return [...r.cssRules].map(k => k.style.cssText).join(' ');
          }
          // keyframes can sit inside @media / @layer / @supports
          let nested;
          try { nested = r.cssRules } catch { nested = null }
          if (nested) { const hit = find(nested); if (hit) return hit }
        }
        return null;
      };
      for (const sheet of document.styleSheets) {
        let rules; try { rules = sheet.cssRules } catch { continue }
        const hit = find(rules);
        if (hit) return hit;
      }
      return null;
    });

    expect(frames, 'node-float keyframes should be in the stylesheet').not.toBeNull();
    expect(frames).toContain('transform');
    expect(frames).not.toContain('margin');
  });

  test('all six stages are shown', async ({ page }) => {
    await expect(page.getByTestId('flow-stages').getByRole('button')).toHaveCount(6);
  });

  test('a stage explains itself in plain language', async ({ page }) => {
    // The stages drift until the pointer enters the scene, and Playwright checks
    // for a stable bounding box BEFORE it moves the mouse, so the float has to be
    // off for the click to land. This test is about behaviour, not motion;
    // motion.spec.js covers the animation itself.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const detail = page.getByTestId('flow-detail');
    await expect(detail).toContainText(/Six stages, one command/i);

    await page.getByTestId('stage-api').click();
    await expect(detail).toContainText(/API checks/);
    await expect(detail).toContainText(/talking to a server/i);

    // the whole point: what a person would do instead
    await expect(detail).toContainText(/By hand/i);
    await expect(detail).toContainText(/Automated/i);
  });

  test('a stage reports its open state and closes again', async ({ page }) => {
    // The stages drift until the pointer enters the scene, and Playwright checks
    // for a stable bounding box BEFORE it moves the mouse, so the float has to be
    // off for the click to land. This test is about behaviour, not motion;
    // motion.spec.js covers the animation itself.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const btn = page.getByTestId('stage-mobile');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');

    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByTestId('flow-detail')).toContainText(/real iPhones/i);

    // clicking the open stage closes it again
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'false', { timeout: 10_000 });
    await expect(page.getByTestId('flow-detail')).toContainText(/Six stages/i);
  });

  test('running the suite ticks the specs off and finishes passed', async ({ page }) => {
    await page.getByTestId('flow-run').click();

    await expect(page.getByRole('status')).toContainText(/Running/i);
    await expect(page.getByTestId('spec-0')).toHaveClass(/done/, { timeout: 10_000 });
    await expect(page.getByTestId('spec-3')).toHaveClass(/done/, { timeout: 10_000 });
    await expect(page.getByRole('status')).toContainText(/^Passed$/i, { timeout: 10_000 });
    await expect(page.getByTestId('flow-run')).toContainText(/Run again/i);
  });

  test('the progress bar reports a real value', async ({ page }) => {
    const bar = page.getByRole('progressbar');
    await page.getByTestId('flow-run').click();
    await expect.poll(
      async () => Number(await bar.getAttribute('aria-valuenow')),
      { timeout: 10_000 },
    ).toBe(100);
  });

  test('reset returns it to a ready state', async ({ page }) => {
    await page.getByTestId('flow-run').click();
    await expect(page.getByRole('status')).toContainText(/^Passed$/i, { timeout: 10_000 });

    await page.getByTestId('flow-reset').click();
    await expect(page.getByRole('status')).toContainText(/Ready/i);
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  test('the race shows automation finishing while by-hand barely moves', async ({ page }) => {
    await page.getByTestId('flow-run').click();

    const widths = async () => page.getByTestId('flow-race').evaluate(el => ({
      manual: el.querySelector('i.manual').getBoundingClientRect().width,
      auto: el.querySelector('i.auto').getBoundingClientRect().width,
      track: el.querySelector('.race-bar').getBoundingClientRect().width,
    }));

    await expect.poll(async () => (await widths()).auto, { timeout: 10_000 })
      .toBeGreaterThan(0);

    const w = await widths();
    // the argument, asserted: automated is far ahead of by-hand
    expect(w.auto).toBeGreaterThan(w.manual * 5);
    expect(w.manual).toBeLessThan(w.track * 0.1);
  });

  test('the run is announced to assistive tech', async ({ page }) => {
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '100');
  });

  test('the spec rows do not overflow the card on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/');

    const { row, list } = await page.getByTestId('spec-3').evaluate(el => ({
      row: el.getBoundingClientRect().width,
      list: el.parentElement.getBoundingClientRect().width,
    }));
    expect(row).toBeLessThanOrEqual(list + 1);
  });
});
