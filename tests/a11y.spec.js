import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/work', '/work/meta', '/skills', '/experience', '/about', '/demo', '/contact'];

test.describe('accessibility', () => {
  // An axe scan of these pages takes 1-2s on an idle machine. Under fullyParallel
  // with default workers it is the heaviest thing in the suite — four projects'
  // worth of browsers plus a backdrop of blurred, a heavily blurred backdrop —
  // and it has been measured at 35-46s with the machine at load average 52. The
  // default 30s cut it off there four separate times, every one of them a false
  // alarm that re-ran clean in isolation.
  //
  // This is not papering over a slow page: the scans complete and report no
  // violations, they just need longer than a default meant for a click and an
  // assertion. A suite that cries wolf under load teaches people to ignore it.
  test.setTimeout(90_000);

  for (const path of PAGES) {
    for (const scheme of /** @type {const} */ (['light', 'dark'])) {
      test(`${path} has no serious violations in ${scheme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(path);

        // Let webfonts land and the first paint settle. Scanning mid-paint under
        // parallel load produced colour-contrast reports that did not reproduce.
        await page.evaluate(() => document.fonts?.ready);
        await page.waitForTimeout(250);

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        const serious = violations.filter(v => ['serious', 'critical'].includes(v.impact));
        expect(
          serious,
          serious.map(v => `${v.id}: ${v.help}\n  ${v.nodes.map(n => n.target).join('\n  ')}`).join('\n'),
        ).toEqual([]);
      });
    }
  }

  test('every page has exactly one h1', async ({ page }) => {
    for (const path of ['/', '/work/meta', '/contact']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    }
  });

  test('brand marks carry accessible names where they convey meaning', async ({ page }) => {
    await page.goto('/skills');
    await expect(page.getByRole('img', { name: 'Playwright' }).first()).toBeAttached();
  });
});

test.describe('focus visibility', () => {
  // Regression: .field input:focus set `outline: none` and replaced it with a
  // 3px ring at --acc-soft, about 12% alpha. Because it sat on :focus with
  // higher specificity it also cancelled the global :focus-visible outline, so
  // a keyboard user had essentially no indicator on the contact form.
  test('a keyboard-focused form field has a real outline', async ({ page }) => {
    await page.goto('/contact');

    // Click first, so the page is in mouse modality and the Tab that follows is
    // genuinely keyboard-initiated. A scripted .focus() never sets
    // :focus-visible, so a test built on one passes without proving anything.
    await page.locator('h1').click();

    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const hit = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || !['INPUT', 'TEXTAREA'].includes(el.tagName)) return null;
        const cs = getComputedStyle(el);
        return {
          id: el.id,
          focusVisible: el.matches(':focus-visible'),
          outlineStyle: cs.outlineStyle,
          outlineWidth: parseFloat(cs.outlineWidth),
        };
      });
      if (!hit) continue;

      expect(hit.focusVisible, `${hit.id} should match :focus-visible`).toBe(true);
      expect(hit.outlineStyle, `${hit.id} draws no focus outline`).not.toBe('none');
      expect(hit.outlineWidth, `${hit.id} focus outline has no width`).toBeGreaterThan(0);
      return;
    }
    throw new Error('tabbed 40 times without reaching a form field');
  });

  // The toggle hides its own outline so the ring is not drawn twice; the track
  // inside it has to carry one instead.
  test('the theme toggle shows a focus ring on its track', async ({ page, browserName }) => {
    // Safari does not move Tab focus to buttons unless the user turns on full
    // keyboard access, so in WebKit this never arrives at the toggle. That is
    // the platform's behaviour, not something the page controls — the sibling
    // test above still covers WebKit, because text fields are always tabbable.
    test.skip(browserName === 'webkit', 'WebKit Tab does not visit buttons');

    await page.goto('/');
    // No click first here: the toggle lives in the nav, ahead of the h1 in DOM
    // order, so tabbing from the heading walks away from it. On a fresh load
    // focus starts at the document, and the first Tab is keyboard-initiated
    // anyway, which is what :focus-visible needs.
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      const found = await page.evaluate(() => {
        const el = document.activeElement;
        if (el?.getAttribute('data-testid') !== 'theme-toggle') return null;
        const track = el.querySelector('.tgl-track');
        return {
          button: getComputedStyle(el).outlineStyle,
          track: getComputedStyle(track).outlineStyle,
        };
      });
      if (!found) continue;
      expect(found.button === 'none' || found.track !== 'none',
        'neither the toggle nor its track shows a focus ring').toBe(true);
      expect(found.track).not.toBe('none');
      return;
    }
    throw new Error('tabbed 25 times without reaching the theme toggle');
  });
});
