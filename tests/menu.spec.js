import { test, expect } from '@playwright/test';

const NARROW = { width: 820, height: 820 };   // also what 150% zoom looks like
const WIDE = { width: 1280, height: 900 };

test.describe('collapsed navigation', () => {
  test('above the breakpoint the links are inline and there is no menu button', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone never reaches the wide breakpoint');
    await page.setViewportSize(WIDE);
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect(page.getByTestId('menu-button')).toBeHidden();
  });

  test('below it the links collapse into a menu button', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page.getByTestId('menu-button')).toBeVisible();
  });

  // Only the page links fold away. The theme toggle and Contact stay on the
  // bar at every width, one tap rather than two.
  test('only the brand, the toggle and the hamburger stay on the collapsed bar',
    async ({ page }) => {
      await page.setViewportSize(NARROW);
      await page.goto('/');

      await expect(page.locator('.nav .brand')).toBeVisible();
      await expect(page.getByTestId('theme-toggle')).toBeVisible();
      await expect(page.getByTestId('menu-button')).toBeVisible();
      // Contact used to sit out here as a fourth target; it is in the menu now.
      await expect(page.locator('.nav .contact-btn')).toBeHidden();
    });

  // The résumé was taken off the nav entirely rather than folded into the menu:
  // keeping it there would have meant it existed on a phone and not on a
  // desktop. It is still one click away in the footer, on every page.
  test('the résumé is off the nav but still reachable from the footer', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.nav a[href$=".pdf"]')).toHaveCount(0);

    await page.setViewportSize(NARROW);
    await page.getByTestId('menu-button').click();
    await expect(page.getByTestId('nav-menu').locator('a[href$=".pdf"]')).toHaveCount(0);

    await expect(page.locator('footer a[href$=".pdf"]').first()).toBeVisible();
  });

  test('the controls group at the right of the bar', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');

    const bar = await page.locator('.nav').boundingBox();
    const brand = await page.locator('.nav .brand').boundingBox();
    const btn = await page.getByTestId('menu-button').boundingBox();

    // logo hard left, menu button hard right, within the bar's own padding
    expect(brand.x - bar.x).toBeLessThan(16);
    expect(bar.x + bar.width - (btn.x + btn.width)).toBeLessThan(16);
  });

  // The bug this suite exists to prevent: the inline links used to disappear at
  // narrow widths — including at browser zoom — with nothing to replace them.
  test('every destination stays reachable when the bar collapses', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');
    await page.getByTestId('menu-button').click();

    const menu = page.getByTestId('nav-menu');
    for (const label of ['Work', 'Skills', 'Experience', 'About']) {
      await expect(menu.getByRole('link', { name: label, exact: true })).toBeVisible();
    }
    // Contact folds in below the separator, with LinkedIn
    await expect(menu.getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
  });

  test('zooming to 200% still leaves the pages reachable', async ({ page }) => {
    // 200% zoom on a 1280 screen behaves like a 640px viewport
    await page.setViewportSize({ width: 640, height: 480 });
    await page.goto('/');
    await page.getByTestId('menu-button').click();
    await expect(page.getByTestId('nav-menu').getByRole('link', { name: 'Work', exact: true })).toBeVisible();
  });

  // Zoom shrinks the CSS viewport, so these stand in for 200%, 250% and 400%
  // on a 1900px window. The check is deliberately about geometry rather than
  // "does the menu open": a stylesheet edit once left the inline links visible
  // at 760px and Contact spilled past the rounded end of the bar, which the
  // menu-opens test above sailed straight past.
  for (const [zoom, width] of [['200%', 950], ['250%', 760], ['400%', 475]]) {
    test(`at ${zoom} zoom nothing escapes the bar`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');

      const bar = await page.locator('.nav').boundingBox();
      for (const sel of ['.nav .brand', '.nav .theme-icon', '.nav .contact-btn',
                         '[data-testid="menu-button"]']) {
        const el = page.locator(sel);
        if (!(await el.isVisible())) continue;
        const box = await el.boundingBox();
        expect(box.x, `${sel} starts before the bar`).toBeGreaterThanOrEqual(bar.x - 0.5);
        expect(box.x + box.width, `${sel} spills past the bar`)
          .toBeLessThanOrEqual(bar.x + bar.width + 0.5);
      }

      // the bar must fit its own contents, not scroll them
      expect(await page.locator('.nav').evaluate(n => n.scrollWidth - n.clientWidth)).toBe(0);
      // and the page must not gain a horizontal scrollbar
      expect(await page.evaluate(() =>
        document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('the button reports its state', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');
    const btn = page.getByTestId('menu-button');

    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByTestId('nav-menu')).toBeHidden();

    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByTestId('nav-menu')).toBeVisible();
  });

  test('a link navigates and closes the menu', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');
    await page.getByTestId('menu-button').click();
    await page.getByTestId('nav-menu').getByRole('link', { name: 'Skills', exact: true }).click();

    await expect(page).toHaveURL('/skills');
    await expect(page.getByTestId('nav-menu')).toBeHidden();
  });

  test('Escape closes it and gives focus back to the button', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no physical keyboard');
    await page.setViewportSize(NARROW);
    await page.goto('/');
    const btn = page.getByTestId('menu-button');

    await btn.click();
    await expect(page.getByTestId('nav-menu')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('nav-menu')).toBeHidden();
    await expect(btn).toBeFocused();
  });

  test('clicking outside closes it', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');
    await page.getByTestId('menu-button').click();
    await expect(page.getByTestId('nav-menu')).toBeVisible();

    await page.getByRole('heading', { level: 1 }).click({ position: { x: 5, y: 5 } });
    await expect(page.getByTestId('nav-menu')).toBeHidden();
  });

  test('the open menu is opaque enough to read over page content', async ({ page }) => {
    await page.setViewportSize(NARROW);
    await page.goto('/');
    await page.getByTestId('menu-button').click();

    // It overlaps the hero. A translucent surface let the headline ghost through.
    const alpha = await page.getByTestId('nav-menu').evaluate(el => {
      const bg = getComputedStyle(el).backgroundColor;
      const m = bg.match(/rgba?\(([^)]+)\)/);
      const parts = m[1].split(',').map(s => parseFloat(s));
      return parts.length === 4 ? parts[3] : 1;
    });
    expect(alpha).toBe(1);
  });
});
