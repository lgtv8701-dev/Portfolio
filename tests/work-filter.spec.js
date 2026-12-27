import { test, expect } from '@playwright/test';

test.describe('work filters', () => {
  test('All shows every project', async ({ page }) => {
    await page.goto('/work');
    await expect(page.getByTestId('work-grid').getByRole('link')).toHaveCount(5);
  });

  test('a category narrows the grid', async ({ page }) => {
    await page.goto('/work');
    await page.getByRole('button', { name: 'Fintech', exact: true }).click();

    const cards = page.getByTestId('work-grid').getByRole('link');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('MidChains');
  });

  test('the active filter is announced', async ({ page }) => {
    await page.goto('/work');
    const social = page.getByRole('button', { name: 'Social', exact: true });
    await expect(social).toHaveAttribute('aria-pressed', 'false');
    await social.click();
    await expect(social).toHaveAttribute('aria-pressed', 'true');
  });

  test('returning to All restores every project', async ({ page }) => {
    await page.goto('/work');
    await page.getByRole('button', { name: 'AI', exact: true }).click();
    await expect(page.getByTestId('work-grid').getByRole('link')).toHaveCount(1);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.getByTestId('work-grid').getByRole('link')).toHaveCount(5);
  });
});
