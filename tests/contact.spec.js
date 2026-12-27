import { test, expect } from '@playwright/test';

test.describe('contact form', () => {
  test.beforeEach(async ({ page }) => page.goto('/contact'));

  test('an empty submit reports every missing field', async ({ page }) => {
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(page.getByRole('alert').filter({ hasText: /enter your name/i })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /enter your email/i })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /enter a message/i })).toBeVisible();
  });

  test('a malformed email is rejected', async ({ page }) => {
    await page.getByLabel('Name').fill('Priya R');
    await page.getByLabel('Email').fill('priya@invalid');
    await page.getByLabel('Message').fill('Would like to discuss an SDET opening.');
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(page.getByRole('alert').filter({ hasText: /does not look like an email/i })).toBeVisible();
  });

  test('a very short message is rejected', async ({ page }) => {
    await page.getByLabel('Name').fill('Priya R');
    await page.getByLabel('Email').fill('priya@example.com');
    await page.getByLabel('Message').fill('hi');
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(page.getByRole('alert').filter({ hasText: /more detail/i })).toBeVisible();
  });

  test('invalid fields are marked for assistive tech', async ({ page }) => {
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByLabel('Name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  test('the phone number is not in the markup until asked for', async ({ page }) => {
    // Kept out of the initial HTML so scrapers do not lift it.
    expect(await page.content()).not.toContain('47977');

    await page.getByRole('button', { name: /show phone number/i }).click();
    const tel = page.getByRole('link', { name: /47977/ });
    await expect(tel).toBeVisible();
    await expect(tel).toHaveAttribute('href', /^tel:\+?\d+$/);
  });

  test('the email link is a mailto', async ({ page }) => {
    await expect(page.getByRole('link', { name: /nnnikhil8701@gmail\.com/ }))
      .toHaveAttribute('href', 'mailto:nnnikhil8701@gmail.com');
  });
});

test.describe('the contact form end to end', () => {
  // VITE_CONTACT_ENDPOINT defaults to /api/contact, which vite's preview proxy
  // forwards to scripts/api-dev.mjs — the same handlers the deployed functions
  // export. So this drives the real request path, not a stub.
  //
  // The mailto branch this replaced is now the explicit opt-out, reached only
  // by building with VITE_CONTACT_ENDPOINT=''.

  const fill = async (page, msg = 'Hello, I would like to discuss a role.') => {
    await page.fill('#name', 'Test Person');
    await page.fill('#email', `e2e-${Date.now()}@example.com`);
    await page.fill('#message', msg);
  };

  test('a valid message is accepted and the form can be reused', async ({ page }) => {
    await page.goto('/contact');
    await fill(page);
    await page.getByRole('button', { name: /send message/i }).click();

    const status = page.locator('[role="status"]');
    await expect(status).toBeVisible();
    await expect(status).toContainText(/on its way/i);

    // and there is a way back to a blank form without reloading
    await page.getByRole('button', { name: /send another message/i }).click();
    await expect(page.locator('#name')).toHaveValue('');
    await expect(page.locator('#message')).toHaveValue('');
    await expect(page.getByRole('button', { name: /send message/i })).toBeVisible();
  });

  test('the honeypot is in the DOM but hidden from people', async ({ page }) => {
    await page.goto('/contact');
    const hp = page.locator('#website');

    // It has to exist, or the server-side check can never fire.
    await expect(hp).toHaveCount(1);

    // Not toBeHidden(): the field is deliberately NOT display:none, because
    // some bots skip what is not rendered and the trap only works if they find
    // it. Playwright counts an off-screen element as visible, so the real
    // assertion is where it sits.
    const box = await page.locator('.hp').boundingBox();
    expect(box.x + box.width, 'the honeypot should be off the left edge').toBeLessThan(0);

    // and out of reach of anyone navigating by keyboard or screen reader
    expect(await hp.getAttribute('tabindex')).toBe('-1');
    expect(await page.locator('.hp').getAttribute('aria-hidden')).toBe('true');
  });

  test('server-side validation errors land on the right field', async ({ page }) => {
    await page.goto('/contact');
    // Get past the client's own checks, then let the server reject it: the
    // client accepts this address, the server's rules are the contract.
    await page.fill('#name', 'x'.repeat(100));
    await page.fill('#email', 'someone@example.com');
    await page.fill('#message', 'A long enough message to pass the client.');
    await page.getByRole('button', { name: /send message/i }).click();

    const nameError = page.locator('#name-err');
    await expect(nameError).toBeVisible();
    await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'true');
    // the form stays usable rather than dead-ending
    await expect(page.getByRole('button', { name: /send message/i })).toBeEnabled();
  });
});
