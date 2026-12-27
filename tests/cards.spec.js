import { test, expect } from '@playwright/test';

test.describe('cursor-reactive cards', () => {
  test.skip(({ isMobile }) => isMobile, 'no cursor on a phone');

  test('a card tracks the cursor and tilts', async ({ page }) => {
    await page.goto('/work');
    const card = page.locator('.wcard').first();
    const b = await card.boundingBox();

    await page.mouse.move(b.x + b.width * 0.25, b.y + b.height * 0.25);

    await expect.poll(() => card.evaluate(el => el.style.getPropertyValue('--mx')))
      .not.toBe('');

    const vars = await card.evaluate(el => ({
      mx: el.style.getPropertyValue('--mx'),
      my: el.style.getPropertyValue('--my'),
      rx3: el.style.getPropertyValue('--rx3'),
      ry3: el.style.getPropertyValue('--ry3'),
      transform: getComputedStyle(el).transform,
    }));

    // near the top-left, so the glow sits there and the tilt points that way
    expect(parseFloat(vars.mx)).toBeLessThan(50);
    expect(parseFloat(vars.my)).toBeLessThan(50);
    expect(parseFloat(vars.rx3)).toBeLessThan(0);
    expect(parseFloat(vars.ry3)).toBeGreaterThan(0);
    // a real 3D transform, not the identity matrix
    expect(vars.transform).toContain('matrix3d');
  });

  test('the glow follows across the card', async ({ page }) => {
    await page.goto('/work');
    const card = page.locator('.wcard').first();
    const b = await card.boundingBox();

    await page.mouse.move(b.x + b.width * 0.2, b.y + b.height / 2);
    await expect.poll(() => card.evaluate(el => el.style.getPropertyValue('--mx'))).not.toBe('');
    const left = parseFloat(await card.evaluate(el => el.style.getPropertyValue('--mx')));

    await page.mouse.move(b.x + b.width * 0.8, b.y + b.height / 2);
    await expect.poll(async () =>
      parseFloat(await card.evaluate(el => el.style.getPropertyValue('--mx'))),
    ).toBeGreaterThan(left + 20);
  });

  test('it clears when the cursor moves to another card', async ({ page }) => {
    await page.goto('/work');
    const first = page.locator('.wcard').nth(0);
    const second = page.locator('.wcard').nth(1);

    const a = await first.boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await expect.poll(() => first.evaluate(el => el.style.getPropertyValue('--mx'))).not.toBe('');

    const b = await second.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);

    await expect.poll(() => first.evaluate(el => el.style.getPropertyValue('--mx'))).toBe('');
    await expect.poll(() => second.evaluate(el => el.style.getPropertyValue('--mx'))).not.toBe('');
  });

  test('reduced motion opts out entirely', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/work');

    const card = page.locator('.wcard').first();
    const b = await card.boundingBox();
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.3);
    // A fixed wait on purpose. This asserts that nothing happened, so there is
    // no condition to poll for — expect.poll would succeed on its first read
    // and prove nothing. Give the handler time to misbehave, then check it did not.
    await page.waitForTimeout(300);

    expect(await card.evaluate(el => el.style.getPropertyValue('--mx'))).toBe('');
  });
});
